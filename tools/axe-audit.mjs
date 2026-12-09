#!/usr/bin/env node
// ui-moods · the accessibility audit.
//
//   node tools/axe-audit.mjs                 # every page the repository serves
//   node tools/axe-audit.mjs --only site     # one family: site | moods | apps
//   node tools/axe-audit.mjs --themes 3      # how many moods the site chrome is checked in
//
// Why this exists: the repository already asks six questions about its markup
// with its own probe, and the answers were right. What the probe could not
// see is that a page's *content* has to be readable and that its controls have
// to have names — so a colour chip inherited a colour that was 1.37:1 against
// the brand fill, and thirty-four faint words on every specimen sat under the
// bar because the specimen faded them with `opacity`.
//
// axe-core asks several hundred questions. This is the instrument that runs
// them, so that "the pages are accessible" is a measurement rather than an
// opinion.
//
// What it checks: the WCAG 2.0/2.1 A and AA rules. What it does not check:
// the rules that need a human judgement (axe reports those as "incomplete"),
// and the contrast of the themes themselves — that is tools/audit-contrast.mjs,
// which measures the role pairs across all thirty-two moods.
//
// The exit code is the verdict: 0 when nothing is violated, 1 when something
// is, 2 when the run itself could not happen.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* --------------------------------------------------------------- the options */

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const themeCount = args.includes("--themes")
  ? Number(args[args.indexOf("--themes") + 1])
  : 32;

/* ------------------------------------------------------------ the allowlist */

const allowlistPath = join(root, "schemas", "a11y-allowlist.json");
const allowlist = existsSync(allowlistPath)
  ? JSON.parse(readFileSync(allowlistPath, "utf8"))
  : { entries: [] };

/**
 * Is this node an accepted finding?
 *
 * An accepted finding is one the audit knows about and has a reason for. The
 * reason lives in the allowlist next to the contract, so it can be read and
 * argued with rather than buried in the instrument. A node the allowlist does
 * not name is a defect, and the audit says so.
 */
function accepted(rule, target) {
  for (const entry of allowlist.entries) {
    if (entry.rule !== rule) continue;
    for (const sel of entry.selectors ?? []) {
      if (target.includes(sel)) return entry;
    }
  }
  return null;
}

/* ---------------------------------------------------------------- the pages */

/** The site's own pages: the overview and one page per component. */
function sitePages() {
  const out = [{ path: "/site/index.html", label: "site/index" }];
  const dir = join(root, "site", "component");
  if (existsSync(dir)) {
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".html")) continue;
      out.push({ path: `/site/component/${file}`, label: `site/${file.replace(/\.html$/, "")}` });
    }
  }
  return out;
}

/** One page per mood: the specimen, in the mood it belongs to. */
function moodPages() {
  const out = [];
  const dir = join(root, "moods");
  if (!existsSync(dir)) return out;
  for (const id of readdirSync(dir).sort()) {
    const p = join(dir, id, "specimen.html");
    if (existsSync(p)) out.push({ path: `/moods/${id}/specimen.html`, label: `moods/${id}` });
  }
  return out;
}

/** Every app screen. */
function appPages() {
  const out = [];
  const dir = join(root, "apps");
  if (!existsSync(dir)) return out;
  for (const app of readdirSync(dir).sort()) {
    const screens = join(dir, app, "screens");
    if (!existsSync(screens)) continue;
    for (const file of readdirSync(screens).sort()) {
      if (!file.endsWith(".html")) continue;
      out.push({ path: `/apps/${app}/screens/${file}`, label: `apps/${app}/${file.replace(/\.html$/, "")}` });
    }
  }
  return out;
}

/**
 * The preview shell: the registry home and the mood gallery. They are the
 * chrome around the library, not the library, but a reader meets them first,
 * so they are audited like any other page — in both colour schemes, because
 * the shell answers the system's dark mode.
 */
function shellPages() {
  const out = [];
  for (const [path, label] of [["/index.html", "shell/index"], ["/gallery.html", "shell/gallery"]]) {
    const file = join(root, "tools", path.replace(/^\//, ""));
    if (existsSync(file)) out.push({ path, label });
  }
  return out;
}

/**
 * The list of pages to visit, and the theme each is visited in.
 *
 * The specimen already stands for every mood — there is one specimen per mood
 * and each one carries its own. The site chrome is the exception: every site
 * page is the same page in every mood, and its colours come from roles rather
 * than from markup. So the site is checked once per mood on one page, and
 * once in the default mood on all of them.
 */
function plan() {
  const moods = readdirSync(join(root, "moods")).sort();
  const out = [];
  if (!only || only === "site") {
    out.push(...sitePages().map((p) => ({ ...p, theme: null })));
    const probe = sitePages().find((p) => p.path.endsWith("/button.html")) ?? sitePages()[0];
    for (const id of moods.slice(0, Math.max(1, themeCount))) {
      out.push({ ...probe, path: probe.path, label: `${probe.label} @ ${id}`, theme: id });
    }
  }
  if (!only || only === "moods") out.push(...moodPages().map((p) => ({ ...p, theme: null })));
  if (!only || only === "apps") out.push(...appPages().map((p) => ({ ...p, theme: null })));
  if (!only || only === "shell") {
    for (const p of shellPages()) {
      out.push({ ...p, theme: null, scheme: "light" });
      out.push({ ...p, theme: null, scheme: "dark" });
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

/** Start the browser and wait for it to announce its DevTools endpoint. */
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

/* ------------------------------------------------------------------ the run */

const AXE = join(root, "node_modules", "axe-core", "axe.min.js");
if (!existsSync(AXE)) {
  console.error("axe-audit: axe-core is not installed — run `npm install` first");
  process.exit(2);
}

const chrome = findChrome();
if (!chrome) {
  console.error("axe-audit: no browser found");
  process.exit(2);
}

const port = await freePort();
const server = spawn(process.execPath, [join(root, "tools", "serve.mjs"), String(port)], {
  stdio: ["ignore", "ignore", "ignore"],
});
const profileDir = mkdtempSync(join(tmpdir(), "um-axe-"));
let client = null;
let child = null;

const violations = [];
const acceptedTally = new Map();
let pagesRun = 0;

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
  await client.send(
    "Emulation.setDeviceMetricsOverride",
    { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );
  await client.send(
    "Page.addScriptToEvaluateOnNewDocument",
    { source: readFileSync(AXE, "utf8") },
    sessionId,
  );

  const list = plan();
  for (const p of list) {
    // The colour scheme is the browser's, not the page's: the shell answers
    // `prefers-color-scheme`, so the audit has to ask for each scheme in turn.
    // The other pages keep the browser's own default, as they always did.
    await client.send(
      "Emulation.setEmulatedMedia",
      {
        features: p.scheme
          ? [{ name: "prefers-color-scheme", value: p.scheme }]
          : [],
      },
      sessionId,
    );
    await client.send("Page.navigate", { url: `${base}${p.path}` }, sessionId);
    await new Promise((r) => setTimeout(r, 320));
    // The shell draws its pictures from thirty-two token files; give them a
    // moment, or the audit would look at an empty page.
    if (p.scheme) await new Promise((r) => setTimeout(r, 900));
    if (p.theme) {
      await client.send(
        "Runtime.evaluate",
        { expression: `document.documentElement.setAttribute("data-um-theme", ${JSON.stringify(p.theme)})` },
        sessionId,
      );
      await new Promise((r) => setTimeout(r, 120));
    }
    const out = await client.send(
      "Runtime.evaluate",
      {
        expression: `(async () => {
          const r = await axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
          });
          return {
            violations: r.violations.map(v => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              count: v.nodes.length,
              nodes: v.nodes.slice(0, 500).map(n => ({
                target: n.target.join(" "),
                ratio: n.any?.[0]?.data?.contrastRatio ?? "",
              })),
            })),
            incomplete: r.incomplete.length,
            passes: r.passes.length,
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      },
      sessionId,
    );
    const value = out.result?.value;
    pagesRun++;
    if (!value) continue;
    for (const v of value.violations) {
      // A finding the allowlist names is not a defect; a finding it does not
      // name is. The two are counted apart, so the audit's verdict is about
      // the second one and the first one is reported rather than hidden.
      const kept = [];
      for (const n of v.nodes) {
        const entry = accepted(v.id, n.target);
        if (entry) {
          acceptedTally.set(entry, (acceptedTally.get(entry) ?? 0) + 1);
        } else {
          kept.push(n);
        }
      }
      if (kept.length) {
        violations.push({
          page: p.label,
          path: p.path,
          id: v.id,
          impact: v.impact,
          help: v.help,
          count: kept.length,
          nodes: kept,
        });
      }
    }
    process.stdout.write(`\raxe ${pagesRun}/${list.length}  ${p.label}          `);
  }
  console.log(`\naxe-audit: ${pagesRun} pages scanned`);
} finally {
  try {
    client?.close();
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

/* --------------------------------------------------------------- the verdict */

if (acceptedTally.size) {
  console.log("");
  console.log("accepted findings (schemas/a11y-allowlist.json):");
  for (const [entry, count] of [...acceptedTally].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${count} nodes  ${entry.rule} on ${entry.selectors.join(", ")}`);
  }
}

// An entry that matched nothing is a stale entry: the thing it accepted has
// been fixed, and the allowlist is now describing a problem that is not
// there. That is a bug in the file, not a passing audit, so it is said.
for (const entry of allowlist.entries) {
  if (!acceptedTally.has(entry)) {
    console.log(`  stale allowlist entry: ${entry.rule} on ${entry.selectors.join(", ")} — it accepted nothing`);
  }
}

const byRule = new Map();
for (const v of violations) {
  if (!byRule.has(v.id)) {
    byRule.set(v.id, { rule: v, pages: new Set(), nodes: 0, targets: new Map() });
  }
  const e = byRule.get(v.id);
  e.pages.add(v.page);
  e.nodes += v.count;
  for (const n of v.nodes) {
    e.targets.set(n.target, (e.targets.get(n.target) ?? 0) + 1);
  }
}

if (!violations.length) {
  const acceptedNodes = [...acceptedTally.values()].reduce((a, b) => a + b, 0);
  console.log(
    `\naxe-audit: PASS (${pagesRun} pages, no WCAG A/AA violations` +
      (acceptedNodes ? ` beyond ${acceptedNodes} accepted findings` : "") +
      ")",
  );
  process.exit(0);
}

console.log("");
for (const e of [...byRule.values()].sort((a, b) => b.nodes - a.nodes)) {
  console.log(
    `  [${e.rule.impact}] ${e.rule.id} — ${e.rule.help} (${e.nodes} nodes over ${e.pages.size} pages)`,
  );
  for (const [target, count] of [...e.targets].sort((a, b) => b[1] - a[1]).slice(0, 6)) {
    const ratio = e.rule.nodes.find((n) => n.target === target)?.ratio;
    console.log(`      ${count}x  ${target}${ratio ? `  ratio ${ratio}` : ""}`);
  }
  const pages = [...e.pages];
  if (pages.length <= 4) console.log(`      pages: ${pages.join(", ")}`);
  else console.log(`      pages: ${pages.slice(0, 4).join(", ")} … and ${pages.length - 4} more`);
}
console.log(`\naxe-audit: FAIL (${violations.length} rules violated, ${pagesRun} pages scanned)`);
process.exit(1);
