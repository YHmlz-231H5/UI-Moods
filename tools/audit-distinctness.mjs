#!/usr/bin/env node
// UI Moods · how distinguishable are the thirty-two moods, really?
//
//   node tools/audit-distinctness.mjs
//
// The question this asks is the one the other probes do not: not "is this
// page readable" and not "does this mood paint its own typeface", but "if
// you saw two of these side by side, could you tell them apart".
//
// The measurement
// ---------------
//
// Every specimen is captured and reduced to a 16×16 grid of its colour —
// lightness, chroma and hue per cell — plus a 64-bit dHash of its lightness.
// Two moods are then scored by the weighted sum of the differences:
//
//   ΔL  lightness distance      weight 1.00
//   ΔC  chroma distance        weight 1.00
//   ΔH  hue distance (degrees) weight 0.06
//   ΔRGB                       weight 0.30
//
// The first version of this metric compared luminance only, and it called a
// green mood and a pink mood identical. Hue and chroma are in it for a
// reason.
//
// The instrument proves itself before it measures anything: a picture against
// itself must score zero, a green mood against a pink one must not score
// zero, and a neon mood against a brutal one must score high.
//
// The gate
// --------
//
// The floor is the number this registry has to stay above. It was 2.68
// before the three closest pairs were split — fashion and swiss differed in
// a red accent and nothing else — and it is 8 now. A change that pushes the
// lowest pair below the floor has made two moods the same mood again.
//
// The run takes about three minutes: it is not wired into `validate`, which
// has to stay quick. Run it when a mood's colours, radii or type change.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  startServer,
  waitForServer,
} from "./lib/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The floor the lowest pair has to stay above. */
const FLOOR = 8;

const browser = findChrome();
if (!browser) {
  console.log("audit-distinctness: SKIPPED (no browser found)");
  process.exit(0);
}

// --- the picture -----------------------------------------------------------

function decodePng(buf) {
  let off = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const line = raw.subarray(pos, pos + stride);
    pos += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

/** A 16×16 grid of the picture's colour, plus a 64-bit dHash of its lightness. */
function fingerprint(png) {
  const { width, height, channels, data } = png;
  const G = 16;
  const rl = new Float64Array(G * G);
  const rs = new Float64Array(G * G);
  const rh = new Float64Array(G * G);
  const cnt = new Float64Array(G * G);
  const gr = new Float64Array(G * G);
  const gg = new Float64Array(G * G);
  const gb = new Float64Array(G * G);
  for (let y = 0; y < height; y++) {
    const gy = Math.min(G - 1, Math.floor((y / height) * G));
    for (let x = 0; x < width; x++) {
      const gx = Math.min(G - 1, Math.floor((x / width) * G));
      const i = (y * width + x) * channels;
      const R = data[i];
      const Gc = data[i + 1];
      const B = data[i + 2];
      const hsl = rgbToHsl(R, Gc, B);
      const k = gy * G + gx;
      rl[k] += hsl.l;
      rs[k] += hsl.s;
      rh[k] += hsl.h;
      cnt[k]++;
      gr[k] += R;
      gg[k] += Gc;
      gb[k] += B;
    }
  }
  for (let i = 0; i < rl.length; i++) {
    const n = cnt[i] || 1;
    rl[i] /= n;
    rs[i] /= n;
    rh[i] /= n;
    gr[i] /= n;
    gg[i] /= n;
    gb[i] /= n;
  }
  let hash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      hash = (hash << 1n) | (rl[y * G + x] > rl[y * G + x + 1] ? 1n : 0n);
    }
  }
  return { rl, rs, rh, gr, gg, gb, hash };
}

function hueDist(a, b) {
  let d = Math.abs(a - b);
  if (d > 180) d = 360 - d;
  return d;
}

/** How many of the 64 lightness comparisons two pictures disagree on. */
function hamming(a, b) {
  let x = a ^ b;
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
}

/**
 * The colour-aware distance.
 *
 * The hash is part of the score because a picture is not only its colour. A
 * rounded card and a square one are told apart at a glance even when both
 * are painted in the same grey, and the first version of this metric scored
 * them as identical because it looked at colour alone. The hash carries the
 * structure — the arrangement of light and dark, which is where the shape
 * lives.
 *
 * The weight is calibrated so that a structural difference of one full hash
 * bit is worth about half a point of chroma: enough to separate two moods
 * that differ in shape and not in colour, not enough to let a difference in
 * layout override a difference in colour.
 */
const STRUCTURE_WEIGHT = 30;

/** The colour-aware distance. */
function distance(a, b) {
  let dl = 0;
  let dc = 0;
  let dh = 0;
  let drgb = 0;
  for (let i = 0; i < a.rl.length; i++) {
    dl += Math.abs(a.rl[i] - b.rl[i]);
    dc += Math.abs(a.rs[i] - b.rs[i]);
    dh += hueDist(a.rh[i], b.rh[i]);
    drgb += (Math.abs(a.gr[i] - b.gr[i]) + Math.abs(a.gg[i] - b.gg[i]) + Math.abs(a.gb[i] - b.gb[i])) / 3;
  }
  const n = a.rl.length;
  dl /= n;
  dc /= n;
  dh /= n;
  drgb /= n;
  const structure = (hamming(a.hash, b.hash) / 64) * STRUCTURE_WEIGHT;
  return {
    dL: dl,
    dC: dc,
    dH: dh,
    dRGB: drgb,
    structure,
    score: dl * 1.0 + dc * 1.0 + dh * 0.06 + drgb * 0.3 + structure,
  };
}

// --- the run ---------------------------------------------------------------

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
      `ΔL ${p.dL.toFixed(1).padStart(5)}  ΔC ${p.dC.toFixed(1).padStart(5)}  ` +
      `ΔH ${p.dH.toFixed(1).padStart(6)}  ΔRGB ${p.dRGB.toFixed(1).padStart(5)}  ` +
      `结构 ${p.structure.toFixed(1).padStart(5)}`,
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
