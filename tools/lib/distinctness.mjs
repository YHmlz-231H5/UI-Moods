// UI Moods · the distinctness metric.
//
// Two moods are told apart by a reader, not by a formula. This module turns
// two pictures into one number that answers the question a reader actually
// asks: could you tell these apart?
//
// What it measures
// ----------------
//
// Every specimen is reduced to a 16×16 grid of its colour, and each cell is
// converted to CIE Lab. Two moods are then compared cell by cell:
//
//   ΔE76  the colour difference of one cell, perceptually weighted
//   mean  the average difference over the whole grid — the overall tone
//   p90   the difference of the ninetieth percentile — the page as a whole
//   p98   the difference of the ninety-eighth percentile — the decisive
//         region: the accent bar, the chart, the band of colour that a
//         reader's eye goes to first
//   hash  a 64-bit dHash of the picture's lightness — the structure
//
// The score is `mean + 0.6 × p90 + 0.4 × p98 + structure`.
//
// Why not the previous one
// ------------------------
//
// The first version compared hue, saturation and lightness as three separate
// numbers and weighted hue at 0.06. That is wrong in two directions at once.
//
// A neutral page has no hue, so a white page and a pink page were 96 points
// apart on saturation — the maximum — while a reader sees a difference that
// is a shade of pink. And two pages of the same lightness but different hue
// were scored almost the same, because the only term that could tell them
// apart was the one weighted at 0.06. The metric rewarded being *saturated*
// rather than being *distinguishable*, and the first split it produced made
// the registry more colourful and no easier to tell apart.
//
// The percentile is there for the same reason. The mean over the grid is
// dominated by the ground, which is most of the page; a small accent bar
// barely moves it. But a reader does not average a page — the accent is
// exactly what they notice. The ninetieth percentile says "the most
// different part of these two pages differs this much", which is the
// question.
//
// The structural term is there because a picture is not only its colour: a
// rounded card and a square one are told apart at a glance even when both
// are painted the same grey.

import { inflateSync } from "node:zlib";

/** How many cells the grid has, per side. */
const GRID = 16;
/** How much of the score the worst tenth of the page is worth. */
const PERCENTILE_WEIGHT = 0.6;
/** How much of the score the decisive region is worth. */
const DECISIVE_WEIGHT = 0.4;
/** How much of the score the structural difference is worth. */
const STRUCTURE_WEIGHT = 30;

/** Decode a PNG into raw pixels. */
export function decodePng(buf) {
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

/** One sRGB colour to CIE Lab (D65). */
export function rgbToLab(r, g, b) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(X);
  const fy = f(Y);
  const fz = f(Z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/**
 * The fingerprint of a picture: a 16×16 grid of Lab colours, plus a 64-bit
 * dHash of the grid's lightness.
 */
export function fingerprint(png) {
  const { width, height, channels, data } = png;
  const cells = GRID * GRID;
  const sumR = new Float64Array(cells);
  const sumG = new Float64Array(cells);
  const sumB = new Float64Array(cells);
  const cnt = new Float64Array(cells);
  for (let y = 0; y < height; y++) {
    const gy = Math.min(GRID - 1, Math.floor((y / height) * GRID));
    for (let x = 0; x < width; x++) {
      const gx = Math.min(GRID - 1, Math.floor((x / width) * GRID));
      const i = (y * width + x) * channels;
      const k = gy * GRID + gx;
      sumR[k] += data[i];
      sumG[k] += data[i + 1];
      sumB[k] += data[i + 2];
      cnt[k]++;
    }
  }
  const lab = new Float64Array(cells * 3);
  const lightness = new Float64Array(cells);
  for (let k = 0; k < cells; k++) {
    const n = cnt[k] || 1;
    const c = rgbToLab(sumR[k] / n, sumG[k] / n, sumB[k] / n);
    lab[k * 3] = c.L;
    lab[k * 3 + 1] = c.a;
    lab[k * 3 + 2] = c.b;
    lightness[k] = c.L;
  }
  let hash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      hash = (hash << 1n) | (lightness[y * GRID + x] > lightness[y * GRID + x + 1] ? 1n : 0n);
    }
  }
  return { lab, lightness, hash };
}

/** How many of the 64 lightness comparisons two pictures disagree on. */
export function hamming(a, b) {
  let x = a ^ b;
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
}

/**
 * The distance between two fingerprints.
 *
 * The ninety-eighth percentile is the term that makes the score answer the
 * question a reader asks. The mean is dominated by the ground, which is most
 * of the page; a small accent bar barely moves it. But a reader does not
 * average a page — the accent is exactly what they notice. In a 16×16 grid
 * the accent is a handful of cells, so the top two per cent of the cells is
 * where the decisive difference lives.
 *
 * @returns {{score:number, mean:number, p90:number, p98:number, structure:number}}
 */
export function distance(a, b) {
  const cells = GRID * GRID;
  const diffs = new Float64Array(cells);
  for (let k = 0; k < cells; k++) {
    const dL = a.lab[k * 3] - b.lab[k * 3];
    const da = a.lab[k * 3 + 1] - b.lab[k * 3 + 1];
    const db = a.lab[k * 3 + 2] - b.lab[k * 3 + 2];
    diffs[k] = Math.sqrt(dL * dL + da * da + db * db);
  }
  const sorted = Array.from(diffs).sort((x, y) => x - y);
  const mean = sorted.reduce((s, v) => s + v, 0) / cells;
  const p90 = sorted[Math.floor((cells - 1) * 0.9)];
  const p98 = sorted[Math.floor((cells - 1) * 0.98)];
  const structure = (hamming(a.hash, b.hash) / 64) * STRUCTURE_WEIGHT;
  return {
    mean,
    p90,
    p98,
    structure,
    score: mean + PERCENTILE_WEIGHT * p90 + DECISIVE_WEIGHT * p98 + structure,
  };
}

export const DISTINCTNESS_GRID = GRID;
