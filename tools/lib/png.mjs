// UI Moods · a PNG decoder, for what the browser's screenshot gives.
//
// The repository has no image dependency, and a decoder for what Chrome emits
// — 8-bit, non-interlaced, RGB or RGBA — is short enough to keep here.
//
//   decodePng(buffer) → { width, height, channels, data }
//   comparePng(a, b) → { size, changed, max, total, box }
//
// The comparison is per pixel, because a screen is a picture: "the reader
// sees the same thing" is a claim about pixels, not about markup.

import { inflateSync } from "node:zlib";

/**
 * Decode a PNG into raw rows.
 *
 * @param {Buffer} buf the file
 * @returns {{width:number,height:number,channels:number,data:Buffer}}
 */
export function decodePng(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + length;
  }
  if (bitDepth !== 8) throw new Error(`png: bit depth ${bitDepth}`);
  if (interlace) throw new Error("png: interlaced");
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 0 ? 1 : 0;
  if (!channels) throw new Error(`png: colour type ${colorType}`);

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(height * stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    const line = raw.subarray(rp, rp + stride);
    rp += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= channels ? prev[x - channels] : 0;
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
      } else if (filter !== 0) {
        throw new Error(`png: filter ${filter}`);
      }
      cur[x] = v & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

/**
 * Compare two pictures pixel by pixel.
 *
 * A picture of a different size is not a picture that differs: it is a
 * different picture, and it is reported as such.
 */
export function comparePng(a, b) {
  if (a.width !== b.width || a.height !== b.height) {
    return {
      size: `${a.width}x${a.height} vs ${b.width}x${b.height}`,
      changed: -1,
      max: 255,
      total: 0,
      box: null,
    };
  }
  let changed = 0;
  let max = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const n = a.width * a.height;
  for (let i = 0; i < n; i++) {
    const o = i * a.channels;
    const d = Math.max(
      Math.abs(a.data[o] - b.data[o]),
      Math.abs(a.data[o + 1] - b.data[o + 1]),
      Math.abs(a.data[o + 2] - b.data[o + 2]),
    );
    if (d === 0) continue;
    changed++;
    if (d > max) max = d;
    const x = i % a.width;
    const y = (i / a.width) | 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return {
    size: null,
    changed,
    max,
    total: n,
    box: changed ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null,
  };
}
