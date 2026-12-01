#!/usr/bin/env node
// ui-moods · the app packs, photographed.
//
//   node tools/app-pixels.mjs shot <dir>      # photograph every app screen
//   node tools/app-pixels.mjs diff <a> <b>    # compare two sets of pictures
//
// Why this exists: the app packs are being rebuilt on the component layer, and
// a rebuild that is meant to change nothing on screen has to be able to say
// so. The contrast probe answers "can this be read"; it cannot answer "is
// this the same picture as before". This one can: same browser, same
// viewport, same device scale, then every pixel compared.
//
// The comparison is per pixel, and a difference is reported with where it is
// and how far it moved — a one-pixel line and a whole panel that changed
// colour are not the same kind of news.
//
// The exit code is the verdict: 0 when the two sets are the same, 1 when they
// are not, 2 when the run itself went wrong.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";
import { comparePng, decodePng } from "./lib/png.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// The phone frame the app screens are drawn in, and the reader's window.
const VIEWPORT = { width: 420, height: 900 };

/* --------------------------------------------------------------- the pages */

/** Every app screen on disk, in a stable order. */
function screens() {
  const appsDir = join(root, "apps");
  const out = [];
  for (const app of readdirSync(appsDir).sort()) {
    const dir = join(appsDir, app, "screens");
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".html")) continue;
      out.push({ app, file, path: `/apps/${app}/screens/${file}` });
    }
  }
  return out;
}

/* ------------------------------------------------------- the browser & the server */

/** The browser to drive, if it is installed. */
function findChrome() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
    join(process.env.PROGRAMFILES ?? "", "Microsoft", "Edge", "Application", "msedge.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) if (c && existsSync(c)) return c;
  return null;
}

/** A port nothing is listening on. */
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

/** Wait until the preview server answers. */
async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`the preview server did not answer at ${url}`);
}

/**
 * Start the browser and wait for it to announce its DevTools endpoint.
 *
 * The browser picks its own debugging port and writes it down, which is the
 * only way to run several of these at once without them fighting over one.
 */
function launchBrowser(chrome, profileDir) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        "--disable-extensions",
        "--disable-dev-shm-usage",
        "--run-all-compositor-stages-before-draw",
        "--remote-debugging-port=0",
        `--user-data-dir=${profileDir}`,
        "about:blank",
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let stderr = "";
    let settled = false;
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m && !settled) {
        settled = true;
        resolve({ child, browserWs: m[1] });
      }
    });
    child.on("exit", () => {
      if (!settled) reject(new Error("the browser exited before it was listening"));
    });
    setTimeout(() => {
      if (!settled) reject(new Error("the browser never announced its endpoint"));
    }, 20000);
  });
}

/** A DevTools session on the browser's own endpoint. */
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      const w = pending.get(msg.id);
      if (!w) return;
      pending.delete(msg.id);
      msg.error ? w.reject(new Error(msg.error.message)) : w.resolve(msg.result);
    });
    ws.addEventListener("open", () =>
      resolve({
        send: (method, params = {}, sessionId) =>
          new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { resolve: res, reject: rej });
            const payload = { id, method, params };
            if (sessionId) payload.sessionId = sessionId;
            ws.send(JSON.stringify(payload));
          }),
        close: () => ws.close(),
      }),
    );
    ws.addEventListener("error", reject);
  });
}

/* --------------------------------------------------------------- the shot */

/** Photograph every app screen into a directory. */
async function shot(dir) {
  mkdirSync(dir, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("app-pixels: no browser found");
    process.exit(2);
  }
  const port = await freePort();
  const server = spawn(process.execPath, [join(root, "tools", "serve.mjs"), String(port)], {
    stdio: ["ignore", "ignore", "ignore"],
  });
  const profileDir = mkdtempSync(join(tmpdir(), "um-pixels-"));
  let browser = null;
  let child = null;
  try {
    const base = `http://127.0.0.1:${port}`;
    await waitForServer(`${base}/index.html`);
    const launched = await launchBrowser(chrome, profileDir);
    child = launched.child;
    const client = await connect(launched.browserWs);
    browser = client;

    const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
    await client.send("Page.enable", {}, sessionId);
    await client.send("Runtime.enable", {}, sessionId);
    await client.send(
      "Emulation.setDeviceMetricsOverride",
      { ...VIEWPORT, deviceScaleFactor: 1, mobile: false },
      sessionId,
    );

    const list = screens();
    let n = 0;
    for (const s of list) {
      await client.send("Page.navigate", { url: `${base}${s.path}` }, sessionId);
      await new Promise((r) => setTimeout(r, 260));
      const metrics = await client.send("Page.getLayoutMetrics", {}, sessionId);
      const size = metrics.cssContentSize ?? metrics.contentSize;
      const width = Math.max(1, Math.ceil(size.width));
      const height = Math.max(1, Math.ceil(size.height));
      const shot = await client.send(
        "Page.captureScreenshot",
        {
          format: "png",
          captureBeyondViewport: true,
          clip: { x: 0, y: 0, width, height, scale: 1 },
        },
        sessionId,
      );
      const name = `${s.app}--${s.file.replace(/\.html$/, "")}.png`;
      writeFileSync(join(dir, name), Buffer.from(shot.data, "base64"));
      n++;
      process.stdout.write(`\rshot ${n}/${list.length}  ${name}          `);
    }
    console.log(`\napp-pixels: ${n} screens photographed → ${dir}`);
  } finally {
    try {
      browser?.close();
    } catch {
      // it may already be gone
    }
    try {
      child?.kill();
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
  }
}

/* --------------------------------------------------------------- the diff */

/** Compare two sets of pictures. */
function diff(dirA, dirB) {
  const names = readdirSync(dirA).filter((f) => f.endsWith(".png")).sort();
  const rows = [];
  for (const name of names) {
    const other = join(dirB, name);
    if (!existsSync(other)) {
      rows.push({ name, note: "missing in the second set" });
      continue;
    }
    rows.push({
      name,
      ...comparePng(
        decodePng(readFileSync(join(dirA, name))),
        decodePng(readFileSync(other)),
      ),
    });
  }
  for (const name of readdirSync(dirB)
    .filter((f) => f.endsWith(".png") && !existsSync(join(dirA, f)))
    .sort()) {
    rows.push({ name, note: "missing in the first set" });
  }

  let changedFiles = 0;
  let changedPixels = 0;
  for (const r of rows) {
    if (r.note) {
      changedFiles++;
      console.log(`${r.name}: ${r.note}`);
      continue;
    }
    if (r.changed > 0) {
      changedFiles++;
      changedPixels += r.changed;
      const box = r.box ? `@ ${r.box.x},${r.box.y} ${r.box.w}x${r.box.h}` : "";
      console.log(
        `${r.name}: ${r.changed}/${r.total} pixels differ, max Δ${r.max} ${box}` +
          (r.size ? ` (size ${r.size})` : ""),
      );
    }
  }
  console.log(`\napp-pixels: ${rows.length} screens · ${changedFiles} differ · ${changedPixels} pixels differ`);
  return changedFiles === 0;
}

/* ----------------------------------------------------------------- the entry */

const [mode, ...args] = process.argv.slice(2);
if (mode === "shot") {
  await shot(args[0] ?? "app-pixels");
} else if (mode === "diff") {
  process.exitCode = diff(args[0], args[1]) ? 0 : 1;
} else {
  console.log("usage: node tools/app-pixels.mjs shot <dir> | diff <dirA> <dirB>");
  process.exitCode = 2;
}
