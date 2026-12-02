#!/usr/bin/env node
// ui-moods · the paint model, checked against the browser's own pixels.
//
//   node tools/paint-model-audit.mjs
//
// The contrast probe reads a word's colour and the colour it stands on, and
// divides their luminances. When an element carries an `opacity`, the browser
// does something the two numbers do not describe: it paints the element and
// everything under it into a buffer, and paints that buffer onto the page at
// that opacity. The word inside the buffer is dimmed together with the
// surface under it.
//
// `tools/probe/paint-model.js` is the model of that. A model that is written
// and never checked is a guess with a decimal point in it, so this instrument
// puts the two side by side: the page paints a set of cases — flat, one group,
// two groups, a group inside a group, translucent fills, translucent ink —
// the probe's own chain builder and paint model say what each of them should
// look like, and the camera says what they do look like.
//
// The prediction comes from the probe's own code, running in the browser, on
// the same page the camera photographs. So what is checked is the probe, not
// a second implementation of it.
//
// The exit code is the verdict: 0 when every case matches, 1 when a case does
// not, 2 when the run itself could not happen.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng } from "./lib/png.mjs";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  pixelAt,
  sendWithRetry,
  startServer,
  waitForServer,
} from "./lib/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** How far a predicted channel may be from the painted one. */
const TOLERANCE = 2;

/** The size of the window the cases are painted in. */
const VIEWPORT = { width: 1400, height: 420 };

/** The furthest a pixel may sit from where the page said it would be. */
const OFF = 0;

const chrome = findChrome(process.env.CHROME_PATH);
if (!chrome) {
  console.error("paint-model-audit: no Chrome or Edge found. Set CHROME_PATH to a browser.");
  process.exit(2);
}

const port = await freePort();
const server = startServer(port);
const profileDir = mkdtempSync(join(tmpdir(), "um-paint-model-"));
let client = null;
let browser = null;

const cleanup = () => {
  try {
    client?.close();
  } catch {
    // it may already be gone
  }
  try {
    browser?.child.kill();
  } catch {
    // it may already be gone
  }
  try {
    server.kill();
  } catch {
    // it may already be gone
  }
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    // a profile left behind in the temp directory is not worth failing over
  }
};

try {
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(`${base}/index.html`);

  const launched = await launchBrowser(chrome, "about:blank", profileDir);
  browser = launched;
  client = await connect(launched.browserWs);

  const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
  await client.send("Page.enable", {}, sessionId);
  await client.send("Runtime.enable", {}, sessionId);
  await client.send(
    "Emulation.setDeviceMetricsOverride",
    { ...VIEWPORT, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );
  await sendWithRetry(client, "Page.navigate", { url: `${base}/probe/paint-model.html` }, sessionId);

  // The page builds its cases when the module has loaded, so the instrument
  // waits for the cases rather than for the network.
  let predictions = null;
  for (let i = 0; i < 80; i++) {
    const ready = await client.send(
      "Runtime.evaluate",
      { expression: "typeof window.__paintModel === 'object'", returnByValue: true },
      sessionId,
    );
    if (ready.result?.value) {
      const evaluated = await client.send(
        "Runtime.evaluate",
        { expression: "JSON.stringify(window.__paintModel.predict())", returnByValue: true },
        sessionId,
      );
      predictions = JSON.parse(evaluated.result.value);
      break;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!predictions) throw new Error("the page never built its cases");

  // The camera. The viewport is the picture: no scrolling, so the page's own
  // coordinates are the picture's coordinates.
  const shot = await client.send("Page.captureScreenshot", { format: "png" }, sessionId);
  const png = decodePng(Buffer.from(shot.data, "base64"));

  let failed = 0;
  let worst = 0;
  console.log(`paint-model-audit · ${predictions.length} cases · the browser's own pixels`);
  for (const p of predictions) {
    const parts = [];
    let bad = false;
    for (const which of ["ink", "surface"]) {
      const want = p[which].predicted;
      const at = p[which].at;
      const got = pixelAt(png, at.x, at.y);
      const delta = Math.max(
        Math.abs(got.r - want.r),
        Math.abs(got.g - want.g),
        Math.abs(got.b - want.b),
      );
      worst = Math.max(worst, delta);
      const ok = delta <= TOLERANCE;
      if (!ok) bad = true;
      parts.push(
        `${which} ${hex(got)} vs ${hex(want)} Δ${delta}${ok ? "" : " ✗"}`,
      );
    }
    if (bad) failed++;
    console.log(`  ${bad ? "FAIL" : "ok  "} ${p.name.padEnd(34)} ${parts.join("  ")}`);
  }

  console.log(`  worst channel difference: ${worst} (tolerance ${TOLERANCE})`);
  if (failed) {
    console.log(`  ${failed} of ${predictions.length} cases do not match the browser`);
  } else {
    console.log(`  the model and the browser agree on every case`);
  }
  cleanup();
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.error(`paint-model-audit: ${e?.message ?? e}`);
  if (e?.stack) console.error(e.stack);
  cleanup();
  process.exit(2);
}

function hex(c) {
  return (
    "#" +
    [c.r, c.g, c.b]
      .map((v) => Math.round(v).toString(16).padStart(2, "0"))
      .join("")
  );
}
