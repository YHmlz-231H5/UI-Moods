#!/usr/bin/env node
// UI Moods · how distinguishable are the thirty-two moods, really?
//
//   node tools/audit-distinctness.mjs
//
// The question this asks is the one the other probes do not: not "is this
// page readable" and not "does this mood paint its own typeface", but "if
// you saw two of these side by side, could you tell them apart".
//
// The measurement lives in tools/lib/distinctness.mjs — one definition, so
// that a number quoted anywhere in this repository means the same thing.
//
// The instrument proves itself before it measures anything: a picture against
// itself must score zero, a green mood against a pink one must not score
// zero, and a neon mood against a brutal one must score high.
//
// The gate
// --------
//
// The floor is the number this registry has to stay above. It was 3.62
// before the closest pairs were split — fashion and swiss differed in a red
// accent and nothing else — and it is higher now. A change that pushes the
// lowest pair below the floor has made two moods the same mood again.
//
// The run takes about three minutes: it is not wired into `validate`, which
// has to stay quick. Run it when a mood's colours, radii or type change.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

/**
 * The floor the lowest pair has to stay above.
 *
 * It was 3.62 on the first instrument, which scored hue, saturation and
 * lightness as three separate numbers. The perceptual instrument that
 * replaced it measured the same tree at 8.94 — the lowest pair was
 * monochrome ~ nordic, two grey papers one accent hue apart. Seven rounds
 * of splits took that pair to 17.29, and the floor is set at 15: low
 * enough to leave room for an ordinary tweak, high enough that a change
 * that quietly turns two moods back into one mood fails the gate.
 */
const FLOOR = 15;

const browser = findChrome();
if (!browser) {
  console.log("audit-distinctness: SKIPPED (no browser found)");
  process.exit(0);
}

const index = JSON.parse(readFileSync(join(root, "moods.json"), "utf8"));
const ids = index.moods.map((m) => m.id);

const port = await freePort();
const server = startServer(port);
const base = `http://127.0.0.1:${port}`;
await waitForServer(`${base}/moods.json`);

const profileDir = mkdtempSync(join(tmpdir(), "um-distinct-"));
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

// The pictures are scratch: they are what the fingerprint is read from, and
// they are two megabytes of PNG that nothing in the repository needs.
const shotsDir = mkdtempSync(join(tmpdir(), "um-distinct-shots-"));
const reportDir = join(root, "reports", "distinctness");
if (!existsSync(reportDir)) mkdirSync(reportDir, { recursive: true });

const fp = {};
for (const id of ids) {
  await send("Page.navigate", { url: `${base}/moods/${id}/specimen.html` });
  await new Promise((r) => setTimeout(r, 900));
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  const buf = Buffer.from(data, "base64");
  writeFileSync(join(shotsDir, `${id}.png`), buf);
  fp[id] = fingerprint(decodePng(buf));
  process.stderr.write(".");
}
process.stderr.write("\n");

// --- the instrument proves itself ------------------------------------------

const self = distance(fp.eco, fp.eco);
const greenPink = distance(fp.eco, fp.sakura);
const neonBrutal = distance(fp.neon, fp.brutal);

console.log("== 仪器自证 ==");
console.log(`  同一张图与自己: ${self.score.toFixed(4)}  (必须为 0)`);
console.log(`  eco ~ sakura:   ${greenPink.score.toFixed(2)}  (绿 vs 粉，应当不为 0)`);
console.log(`  neon ~ brutal:  ${neonBrutal.score.toFixed(2)}  (霓虹 vs 粗野，应当很高)`);

const proofErrors = [];
if (self.score > 0.0001) proofErrors.push(`同一张图与自己算出了 ${self.score.toFixed(4)}`);
if (greenPink.score < 5) proofErrors.push(`绿与粉只算出 ${greenPink.score.toFixed(2)}，量不出来`);
if (neonBrutal.score < 50) proofErrors.push(`霓虹与粗野只算出 ${neonBrutal.score.toFixed(2)}`);

// --- the measurement -------------------------------------------------------

const pairs = [];
for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    pairs.push({ a: ids[i], b: ids[j], ...distance(fp[ids[i]], fp[ids[j]]) });
  }
}
pairs.sort((p, q) => q.score - p.score);
const scores = pairs.map((p) => p.score).sort((x, y) => x - y);
const q = (arr, p) => arr[Math.floor((arr.length - 1) * p)];

console.log(`\n== ${pairs.length} 对两两可分辨度 ==`);
console.log(
  `  最高 ${scores[scores.length - 1].toFixed(2)}   中位 ${q(scores, 0.5).toFixed(2)}   ` +
    `最低 ${scores[0].toFixed(2)}   10% 分位 ${q(scores, 0.1).toFixed(2)}`,
);
console.log("\n== 最难分辨的 10 对 ==");
for (const p of pairs.slice(-10).reverse()) {
  console.log(
    `  ${p.a.padEnd(12)} ~ ${p.b.padEnd(12)} 总分 ${p.score.toFixed(2).padStart(7)}  ` +
      `平均 ${p.mean.toFixed(1).padStart(5)}  P90 ${p.p90.toFixed(1).padStart(5)}  ` +
      `P98 ${p.p98.toFixed(1).padStart(5)}  结构 ${p.structure.toFixed(1).padStart(5)}`,
  );
}

writeFileSync(
  join(reportDir, "distinct-pairs.json"),
  JSON.stringify(pairs, null, 2),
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

const worst = scores[0];
console.log("");
if (proofErrors.length) {
  console.log(`audit-distinctness: FAIL (仪器自证未通过)`);
  for (const e of proofErrors) console.log(`  - ${e}`);
  process.exit(1);
}
if (worst < FLOOR) {
  console.log(
    `audit-distinctness: FAIL (最像的一对只有 ${worst.toFixed(2)}，低于 ${FLOOR})`,
  );
  console.log(`  - ${pairs[pairs.length - 1].a} ~ ${pairs[pairs.length - 1].b}`);
  process.exit(1);
}
console.log(
  `audit-distinctness: PASS (${pairs.length} 对，最像的一对 ${worst.toFixed(2)}，地板 ${FLOOR})`,
);
process.exit(0);
