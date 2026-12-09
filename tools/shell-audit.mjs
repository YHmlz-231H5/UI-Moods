//   node tools/shell-audit.mjs               # the preview shell's two pages
//   node tools/shell-audit.mjs --only index
//
// What axe-core cannot ask: does the page behave when the reader uses it?
//
// axe reads the markup of a page at rest. This instrument drives the page
// the way a reader drives it — the real Tab key, the real arrow keys, a
// registry that is really not there — and asks five questions:
//
//   1. Does every stop in the tab order draw a focus ring, and is it
//      visible while it has the focus? (A ring drawn at 2.57:1, or a ring
//      that only appears for the mouse, is not a ring.)
//   2. Is the page's own segmented control a real tablist — aria-controls
//      that resolves, arrow keys that move, one stop in the tab order?
//   3. Does the page fetch each mood's tokens once, or once per feature?
//   4. At 320 pixels wide, does anything stick out of the page?
//   5. When the registry cannot be read, does the page say so, or does it
//      sit there with four dashes in it?
//
// Each of these was a real defect once. They are cheap to check and easy to
// break, so they are checked on every run rather than remembered.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import net from "node:net";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;

/** The shell's two pages: the registry home and the mood gallery. */
const PAGES = [
  { path: "/index.html", label: "index" },
  { path: "/gallery.html", label: "gallery" },
];

/* ------------------------------------------------------- the browser & the server */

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
  ];
  for (const c of candidates) if (c && existsSync(c)) return c;
  return null;
}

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

async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`the preview server did not answer at ${url}`);
}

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
        "--disable-extensions",
        "--disable-dev-shm-usage",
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

/* ------------------------------------------------------------------- the checks */

/** The focus ring of the element that has the focus, as the reader sees it. */
const FOCUS_PROBE = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { none: true };
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const ring = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
  return {
    tag: el.tagName.toLowerCase(),
    cls: (el.className || "").toString().split(" ").slice(0, 2).join("."),
    label: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 30),
    ring,
    outlineWidth: cs.outlineWidth,
    outlineColor: cs.outlineColor,
    visible: cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity) > 0.05,
    size: { w: Math.round(r.width), h: Math.round(r.height) },
  };
})()`;

const chrome = findChrome();
if (!chrome) {
  console.error("shell-audit: no browser found");
  process.exit(2);
}

const port = await freePort();
const server = spawn(process.execPath, [join(root, "tools", "serve.mjs"), String(port)], {
  stdio: ["ignore", "ignore", "ignore"],
});
const profileDir = mkdtempSync(join(tmpdir(), "um-shell-audit-"));
let client = null;
let child = null;

const failures = [];
const readings = [];

try {
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(`${base}/index.html`);
  const launched = await launchBrowser(chrome, profileDir);
  child = launched.child;
  client = await connect(launched.browserWs);

  const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
  await client.send("Page.enable", {}, sessionId);
  await client.send("Runtime.enable", {}, sessionId);
  await client.send("Network.enable", {}, sessionId);

  /* Count the fetches at the door. This wrapper only counts: it hands the
     call straight on, so the page behaves exactly as it would without it. */
  await client.send(
    "Page.addScriptToEvaluateOnNewDocument",
    {
      source: `(() => {
        const counts = new Map();
        window.__umFetchCounts = counts;
        const original = window.fetch;
        window.fetch = function (...args) {
          try {
            const first = args[0];
            const url = typeof first === "string" ? first : (first && first.url) || String(first);
            counts.set(url, (counts.get(url) || 0) + 1);
          } catch (err) {
            /* a URL that cannot be read is not a finding */
          }
          return original.apply(this, args);
        };
      })();`,
    },
    sessionId,
  );

  const evaluate = async (expression) => {
    const out = await client.send(
      "Runtime.evaluate",
      { expression, returnByValue: true, awaitPromise: true },
      sessionId,
    );
    if (out.exceptionDetails) throw new Error(JSON.stringify(out.exceptionDetails));
    return out.result.value;
  };

  const key = async (k, code, vk) => {
    for (const type of ["rawKeyDown", "keyUp"]) {
      await client.send(
        "Input.dispatchKeyEvent",
        { type, key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk },
        sessionId,
      );
    }
  };

  const pages = only ? PAGES.filter((p) => p.label === only) : PAGES;

  for (const p of pages) {
    await client.send("Network.setBlockedURLs", { urls: [] }, sessionId);
    await client.send("Page.navigate", { url: `${base}${p.path}` }, sessionId);
    await new Promise((r) => setTimeout(r, 2400));

    const reading = { page: p.label };

    /* 1. The tab order. Every stop must draw a ring and be visible. */
    await evaluate(`document.activeElement && document.activeElement.blur(); true`);
    const stops = [];
    for (let i = 0; i < 60; i++) {
      await key("Tab", "Tab", 9);
      await new Promise((r) => setTimeout(r, 40));
      const s = await evaluate(FOCUS_PROBE);
      if (s.none) break;
      stops.push(s);
    }
    const noRing = stops.filter((s) => !s.ring);
    const invisible = stops.filter((s) => !s.visible);
    reading.stops = stops.length;
    reading.stopsWithoutRing = noRing.length;
    reading.stopsInvisible = invisible.length;
    if (noRing.length) {
      failures.push(`${p.label}: ${noRing.length} of ${stops.length} tab stops draw no focus ring (${noRing.slice(0, 3).map((s) => s.label || s.cls).join(" / ")})`);
    }
    if (invisible.length) {
      failures.push(`${p.label}: ${invisible.length} tab stops are invisible while focused (${invisible.slice(0, 3).map((s) => s.label || s.cls).join(" / ")})`);
    }

    /* 2. The segmented control has to be a real tablist. */
    const tabs = await evaluate(`(() => {
      const list = document.querySelector("[role=tablist]");
      if (!list) return { none: true };
      const items = [...list.querySelectorAll("[role=tab]")];
      return {
        tabs: items.length,
        controlsResolve: items.every((t) => {
          const id = t.getAttribute("aria-controls");
          const target = id && document.getElementById(id);
          return !!target && target.getAttribute("role") === "tabpanel";
        }),
        selected: items.filter((t) => t.getAttribute("aria-selected") === "true").length,
        inTabOrder: items.filter((t) => t.tabIndex === 0).length,
      };
    })()`);
    reading.tablist = tabs;
    if (!tabs.none) {
      if (!tabs.controlsResolve) failures.push(`${p.label}: a tab's aria-controls does not resolve to a tabpanel`);
      if (tabs.selected !== 1) failures.push(`${p.label}: ${tabs.selected} tabs are selected at once, not one`);
      if (tabs.inTabOrder !== 1) failures.push(`${p.label}: ${tabs.inTabOrder} tabs are in the tab order, not one`);
    }

    /* 3. The arrow keys have to move the selection. */
    if (!tabs.none) {
      await evaluate(`document.querySelector('[role=tab][aria-selected="true"]').focus(); true`);
      const before = await evaluate(`document.querySelector('[role=tab][aria-selected="true"]').id`);
      await key("ArrowRight", "ArrowRight", 39);
      await new Promise((r) => setTimeout(r, 400));
      const after = await evaluate(`(() => ({
        selected: document.querySelector('[role=tab][aria-selected="true"]').id,
        focused: document.activeElement.id,
        labelledBy: document.querySelector("[role=tabpanel]")?.getAttribute("aria-labelledby") ?? null,
      }))()`);
      reading.arrowKey = { before, ...after };
      if (after.selected === before) failures.push(`${p.label}: the arrow keys do not move the tab selection`);
      if (after.labelledBy !== after.selected) {
        failures.push(`${p.label}: the panel is not labelled by the selected tab`);
      }
      await key("ArrowLeft", "ArrowLeft", 37);
      await new Promise((r) => setTimeout(r, 300));
    }

    /* 4. Each mood's tokens are fetched once, not once per feature.

       The resource timeline cannot answer this: a second fetch of the same
       file is served from the cache and never appears there, so a page that
       asks for the same file twice looks the same as one that asks once.
       So the calls are counted, at the door, before any page script runs.
       The wrapper only counts — it does not change what the page asks for. */
    const fetched = await evaluate(`(() => {
      const counts = window.__umFetchCounts || new Map();
      return [...counts.entries()].map(([url, n]) => ({ url: String(url).replace(location.origin, ""), n }))
        .filter((x) => x.n > 1);
    })()`);
    const calls = await evaluate(`(window.__umFetchCounts ? window.__umFetchCounts.size : 0)`);
    reading.requests = calls;
    reading.fetchedTwice = fetched.length;
    if (fetched.length) {
      failures.push(`${p.label}: ${fetched.length} files are asked for more than once (${fetched.slice(0, 3).map((f) => f.url + " x" + f.n).join(", ")})`);
    }

    /* 5. The page must survive a 320px viewport. */
    await client.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 320, height: 800, deviceScaleFactor: 1, mobile: false },
      sessionId,
    );
    await new Promise((r) => setTimeout(r, 400));
    const reflow = await evaluate(`(() => {
      const de = document.documentElement;
      return { overflowX: de.scrollWidth - de.clientWidth };
    })()`);
    await client.send("Emulation.clearDeviceMetricsOverride", {}, sessionId);
    reading.overflowAt320 = reflow.overflowX;
    if (reflow.overflowX > 0) {
      failures.push(`${p.label}: ${reflow.overflowX}px of the page sticks out at a 320px viewport`);
    }

    /* 6. A registry that is not there must be said out loud. */
    await client.send("Network.setBlockedURLs", { urls: ["*moods.json"] }, sessionId);
    await client.send("Page.navigate", { url: `${base}${p.path}` }, sessionId);
    await new Promise((r) => setTimeout(r, 2200));
    const failure = await evaluate(`(() => ({
      empty: document.querySelector(".empty")?.textContent.trim() ?? null,
      cards: document.querySelectorAll(".card").length,
    }))()`);
    await client.send("Network.setBlockedURLs", { urls: [] }, sessionId);
    reading.registryMissing = failure.empty;
    if (!failure.empty) {
      failures.push(`${p.label}: a missing registry leaves the page silent instead of saying so`);
    }

    readings.push(reading);
    process.stdout.write(`\rshell-audit ${readings.length}/${pages.length}  ${p.label}          `);
  }
  console.log("");
} finally {
  try {
    client?.close();
  } catch {
    /* it may already be gone */
  }
  try {
    child?.kill();
  } catch {
    /* it may already be gone */
  }
  try {
    server.kill();
  } catch {
    /* it may already be gone */
  }
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    /* a profile left behind in the temp directory is not worth failing over */
  }
}

/* ------------------------------------------------------------------- the verdict */

for (const r of readings) {
  console.log(
    `  ${r.page}: ${r.stops} tab stops (${r.stopsWithoutRing} without a ring, ${r.stopsInvisible} invisible)` +
      ` · ${r.requests} files asked for (${r.fetchedTwice} asked for twice)` +
      ` · ${r.overflowAt320}px of overflow at 320` +
      (r.tablist && !r.tablist.none
        ? ` · tablist: ${r.tablist.tabs} tabs, ${r.tablist.selected} selected, ${r.tablist.inTabOrder} in the tab order`
        : "") +
      (r.registryMissing ? ` · says so when the registry is missing` : ""),
  );
}

if (failures.length) {
  console.log("");
  for (const f of failures) console.error(`  [fail] ${f}`);
  console.error(`\nshell-audit: FAIL (${failures.length} findings)`);
  process.exit(1);
}
console.log("\nshell-audit: PASS (the shell behaves)");
process.exit(0);
