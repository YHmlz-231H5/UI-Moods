// ui-moods · the empty-parts audit.
//
// The library's own rule is in the card's stylesheet: *"An empty part takes no
// space."* A cover with no picture in it, a description with no words in it, a
// row of actions with nothing in it — each one is written out or not written
// out, and the one that is written out with nothing in it must not leave a gap
// behind.
//
// The Vue layer writes every part out, because the host may fill any of them.
// That makes the rule the stylesheet's to keep, and the stylesheet can only
// keep it if the part is *empty* — and a part holding an empty string or an
// empty element is not empty to `:empty`. So the rule is measured here rather
// than assumed: every wrapper is rendered with nothing in it, the browser is
// asked what each part actually occupies, and a part that stands there with
// nothing to say is reported.
//
// The parts that are *meant* to stand empty are named in
// `schemas/empty-parts-allowlist.json`, each with a reason.

import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  sendWithRetry,
  waitForServer,
} from "./browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Render every wrapper with nothing in it. */
async function renderEveryWrapper() {
  const dir = join(root, "vue", "components");
  const files = readdirSync(dir).filter((f) => f.endsWith(".js") && f !== "index.js").sort();
  const rendered = [];
  const failed = [];

  for (const file of files) {
    const id = file.replace(/\.js$/, "");
    let mod;
    try {
      mod = await import(`file:///${join(dir, file).replace(/\\/g, "/")}`);
    } catch (e) {
      failed.push({ id, why: `import failed — ${e.message}` });
      continue;
    }
    const comp = Object.values(mod).find((v) => v && (v.render || v.setup || v.__name));
    if (!comp) {
      failed.push({ id, why: "no component exported" });
      continue;
    }
    try {
      const html = await renderToString(createSSRApp({ render: () => h(comp) }));
      rendered.push({ id, html });
    } catch (e) {
      failed.push({ id, why: e.message });
    }
  }
  return { rendered, failed };
}

/** The page the parts are measured on. */
function buildPage(rendered) {
  const css = readFileSync(join(root, "components", "um-components.css"), "utf8");
  const theme = readFileSync(join(root, "themes", "aurora.css"), "utf8");
  const body = rendered
    .map((r) => `<section class="sweep" data-id="${r.id}">${r.html}</section>`)
    .join("\n");
  return `<!doctype html>
<html lang="en" data-um-theme="aurora">
<head>
<meta charset="utf-8" />
<title>empty parts</title>
<style>${css}</style>
<style>${theme}</style>
<style>
  body { margin: 0; padding: 12px; background: var(--um-bg-page); }
  .sweep { display: block; }
</style>
</head>
<body>${body}</body>
</html>`;
}

/** What the browser says each empty part occupies. */
const MEASURE = `(() => {
  const rows = [];
  for (const section of document.querySelectorAll(".sweep")) {
    const id = section.dataset.id;
    for (const el of section.querySelectorAll("*")) {
      const cls = (el.getAttribute("class") || "").trim();
      if (!cls) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
      const hasEl = [...el.childNodes].some((n) => n.nodeType === 1);
      if (hasText || hasEl) continue;
      const r = el.getBoundingClientRect();
      if (r.height <= 0.5) continue;
      rows.push({ id, cls, h: Math.round(r.height * 10) / 10, w: Math.round(r.width * 10) / 10 });
    }
  }
  return JSON.stringify(rows);
})()`;

/**
 * Measure every empty part.
 *
 * @returns {Promise<{ rendered: number, failed: Array<{id: string, why: string}>,
 *   findings: Array<{id: string, cls: string, h: number, w: number}>,
 *   allowed: number }>}
 */
export async function checkEmptyParts() {
  const allowlist = JSON.parse(
    readFileSync(join(root, "schemas", "empty-parts-allowlist.json"), "utf8"),
  );
  const allowed = new Set(Object.values(allowlist.groups).flatMap((g) => g.parts));

  const { rendered, failed } = await renderEveryWrapper();
  const page = buildPage(rendered);

  const server = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(page);
  });
  const port = await freePort();
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  await waitForServer(`http://127.0.0.1:${port}/index.html`);

  const chrome = findChrome(process.env.CHROME_PATH);
  const profileDir = mkdtempSync(join(tmpdir(), "um-empty-"));
  let client = null;
  let browser = null;
  let findings = [];

  try {
    const launched = await launchBrowser(chrome, "about:blank", profileDir);
    browser = launched;
    client = await connect(launched.browserWs);
    const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
    await client.send("Page.enable", {}, sessionId);
    await client.send("Runtime.enable", {}, sessionId);
    await client.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 1400, deviceScaleFactor: 1, mobile: false }, sessionId);
    await sendWithRetry(client, "Page.navigate", { url: `http://127.0.0.1:${port}/index.html` }, sessionId);
    await new Promise((r) => setTimeout(r, 1200));

    const res = await client.send("Runtime.evaluate", { expression: MEASURE, returnByValue: true }, sessionId);
    const rows = JSON.parse(res.result.value);
    findings = rows.filter((r) => !allowed.has(r.cls));
  } finally {
    try { client?.close(); } catch {}
    try { browser?.child.kill(); } catch {}
    server.close();
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }

  return { rendered: rendered.length, failed, findings, allowed: allowed.size };
}
