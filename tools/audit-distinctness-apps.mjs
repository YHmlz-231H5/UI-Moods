#!/usr/bin/env node
// UI Moods · are the app screens distinguishable from one another?
//
//   node tools/audit-distinctness.mjs --scope apps
//
// A specimen is a poster. A product is a screen. The registry can look
// beautifully different on its posters and still ship fourteen app packs
// that a user cannot tell apart, because the screens are built from the
// component layer and the moods' colours meet them in a different place.
//
// This measures the screens the way the specimen measurement measures the
// specimens: the same module (`tools/lib/distinctness.mjs`), the same
// fingerprint, the same score. What differs is the floor, because a screen
// is a different picture from a poster: the app floor is 25.
//
// A mood's screens are several. Two moods are as far apart as their least
// distinguishable pair of screens, so the number that matters is the worst
// pair of screens between two moods — that is what the gate checks.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  startServer,
  waitForServer,
} from "./lib/browser.mjs";
import { decodePng, distance, fingerprint } from "./lib/distinctness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The floor for two moods' screens. */
const FLOOR = 25;

/** The selector that frames a phone screen inside its page. */
const FRAME = ".app-frame";

const browser = findChrome();
if (!browser) {
  console.log("audit-distinctness --scope apps: SKIPPED (no browser found)");
  process.exit(0);
}

const catalogue = JSON.parse(readFileSync(join(root, "apps.json"), "utf8"));
const apps = Array.isArray(catalogue) ? catalogue : catalogue.apps;
const port = await freePort();
const server = startServer(port);
const base = `http://127.0.0.1:${port}`;
await waitForServer(`${base}/apps.json`);

const profileDir = mkdtempSync(join(tmpdir(), "um-distinct-apps-"));
const { child, browserWs } = await launchBrowser(browser, "about:blank", profileDir);
const client = await connect(browserWs);
const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
const send = (method, params = {}) => client.send(method, params, sessionId);

await send("Page.enable", {});
await send("Runtime.enable", {});
await send("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

/** Every screen of every app, with the mood it belongs to. */
const screens = [];
for (const app of apps) {
  const dir = join(root, "apps", app.id, "screens");
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
    screens.push({
      app: app.id,
      mood: app.mood,
      name: file.replace(/\.html$/, ""),
      url: `${base}/apps/${app.id}/screens/${file}`,
    });
  }
}

const shotsDir = mkdtempSync(join(tmpdir(), "um-distinct-apps-shots-"));
const reportDir = join(root, "reports", "distinctness");
if (!existsSync(reportDir)) mkdirSync(reportDir, { recursive: true });

const fp = {};
for (const screen of screens) {
  await send("Page.navigate", { url: screen.url });
  await new Promise((r) => setTimeout(r, 900));

  // The picture is the phone, not the page around it.
  const { result } = await send("Runtime.evaluate", {
    expression: `(() => {
      const el = document.querySelector(${JSON.stringify(FRAME)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
    })()`,
    returnByValue: true,
  });
  const rect = result.value;
  if (!rect || rect.width < 2 || rect.height < 2) {
    console.log(`\n  ! ${screen.app}/${screen.name}: 找不到 ${FRAME}，跳过`);
    continue;
  }
  const { data } = await send("Page.captureScreenshot", {
    format: "png",
    clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 },
    captureBeyondViewport: true,
  });
  const buf = Buffer.from(data, "base64");
  writeFileSync(join(shotsDir, `${screen.app}-${screen.name}.png`), buf);
  fp[`${screen.app}/${screen.name}`] = { ...screen, print: fingerprint(decodePng(buf)) };
  process.stderr.write(".");
}
process.stderr.write("\n");

// --- the instrument proves itself -------------------------------------------

const keys = Object.keys(fp);
if (keys.length < 2) {
  console.log("audit-distinctness --scope apps: FAIL (没有量到任何屏幕)");
  process.exit(1);
}
const first = fp[keys[0]];
const self = distance(first.print, first.print);
console.log("== 仪器自证 ==");
console.log(`  同一张屏与自己: ${self.score.toFixed(4)}  (必须为 0)`);
const proofErrors = [];
if (self.score > 0.0001) proofErrors.push(`同一张屏与自己算出了 ${self.score.toFixed(4)}`);

// --- the measurement --------------------------------------------------------

const byMood = new Map();
for (const key of keys) {
  const mood = fp[key].mood;
  if (!byMood.has(mood)) byMood.set(mood, []);
  byMood.get(mood).push(key);
}
const moods = [...byMood.keys()].sort();

const moodPairs = [];
for (let i = 0; i < moods.length; i++) {
  for (let j = i + 1; j < moods.length; j++) {
    let worst = null;
    for (const a of byMood.get(moods[i])) {
      for (const b of byMood.get(moods[j])) {
        const d = distance(fp[a].print, fp[b].print);
        if (!worst || d.score < worst.score) worst = { ...d, a, b };
      }
    }
    if (worst) moodPairs.push({ a: moods[i], b: moods[j], ...worst });
  }
}
moodPairs.sort((p, q) => q.score - p.score);
const scores = moodPairs.map((p) => p.score).sort((x, y) => x - y);
const q = (arr, p) => arr[Math.floor((arr.length - 1) * p)];

console.log(`\n== ${moods.length} 套 mood 的 ${keys.length} 屏两两可分辨度 ==`);
console.log(
  `  最高 ${scores[scores.length - 1].toFixed(2)}   中位 ${q(scores, 0.5).toFixed(2)}   ` +
    `最低 ${scores[0].toFixed(2)}   10% 分位 ${q(scores, 0.1).toFixed(2)}`,
);
console.log("\n== 最难分辨的 10 对 mood（取各自最像的一对屏）==");
for (const p of moodPairs.slice(-10).reverse()) {
  console.log(
    `  ${p.a.padEnd(12)} ~ ${p.b.padEnd(12)} 总分 ${p.score.toFixed(2).padStart(7)}  ` +
      `平均 ${p.mean.toFixed(1).padStart(5)}  P90 ${p.p90.toFixed(1).padStart(5)}  ` +
      `P98 ${p.p98.toFixed(1).padStart(5)}  结构 ${p.structure.toFixed(1).padStart(5)}  ` +
      `（${p.a} / ${p.b}）`,
  );
}

writeFileSync(
  join(reportDir, "app-mood-pairs.json"),
  JSON.stringify(moodPairs, null, 2),
  "utf8",
);

client.close();
child.kill();
server.kill();
try {
  rmSync(profileDir, { recursive: true, force: true });
} catch {}
try {
  rmSync(shotsDir, { recursive: true, force: true });
} catch {}

console.log("");
if (proofErrors.length) {
  console.log("audit-distinctness --scope apps: FAIL (仪器自证未通过)");
  for (const e of proofErrors) console.log(`  - ${e}`);
  process.exit(1);
}
if (scores[0] < FLOOR) {
  console.log(
    `audit-distinctness --scope apps: FAIL (最像的一对只有 ${scores[0].toFixed(2)}，低于 ${FLOOR})`,
  );
  process.exit(1);
}
console.log(
  `audit-distinctness --scope apps: PASS (${moods.length} 套 mood，最像的一对 ${scores[0].toFixed(2)}，地板 ${FLOOR})`,
);
