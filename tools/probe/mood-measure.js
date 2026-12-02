// ui-moods · the mood-layer measurement, as a module.
//
// The mood layer — the thirty-two specimens and the fourteen app packs — is
// painted with `--mood-*` variables rather than with the component layer's
// roles, so it needs its own measurement. The component probe holds the
// library to the role contract; until this module existed, nothing was
// holding the mood layer to anything, and the documentation used to say an
// app pack "inherits its mood's contrast guarantees" and stop there.
//
// Two pages use this module:
//
//   apps.html    the fourteen app packs, screen by screen
//   moods.html   the thirty-two specimens, one per mood
//
// and the point of sharing it is the point of the contrast module's two
// pages: one measurement, two callers. A specimen and an app screen are
// built from the same templates, so they are measured by the same code — a
// defect that showed up in one and not the other would be a difference in
// the measuring, not in the page.
//
// The scope is text. The component probe also measures a short list of
// graphics — a spinner, a star, a progress bar — because those carry their
// meaning on their own. The mood layer has no equivalent list, and inventing
// one by rule ("every element with a background and no text") would flag every
// card on the page. A graphic that carries meaning in the mood layer is still
// unchecked; see docs/known-gaps.md.
//
// A gradient behind a word used to be a hole in the measurement: the probe
// could not name the colour it was standing on, so it skipped the word and
// counted it as unmeasurable. On the thirty-two specimens that was two hundred
// and twenty-nine words — a hero's title, a card's caption, a stat's label —
// whose readability nobody had ever measured. The gradient is now read at the
// places the word is, so the word is measured against the colour it is
// actually standing on.

import { gradientColour, gradientLayers, parseColour } from "./gradient-measure.js";
import { perceive } from "./paint-model.js";

export async function measureMoodPages(pages) {
  const rows = [];
  let measurements = 0;
  let unmeasurable = 0;
  let clipped = 0;
  let loaded = 0;

  for (const entry of pages) {
    const frame = await load(entry.html);
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    loaded++;

    for (const el of doc.querySelectorAll("*")) {
      const text = ownText(el);
      if (!text) continue;
      const style = win.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      // A word that a box has cut off is not on the page: there is nothing to
      // read and nothing to measure.
      if (!visibleInk(doc, el)) {
        clipped++;
        continue;
      }
      const fg = parse(style.color);
      if (!fg || fg.a === 0) continue;
      const size = parseFloat(style.fontSize);
      const weight = parseInt(style.fontWeight, 10) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const need = isDisabled(el) ? 2 : large ? 3 : 4.5;

      // The background is read at the places the word is: a gradient is not a
      // colour, and the colour behind a word on the dark end of a gradient is
      // not the colour behind the same word on the light end.
      const spots = backgroundSpots(doc, el);
      if (!spots.length) {
        // Nothing could be read behind it — a gradient the browser paints in a
        // way this probe cannot evaluate. Saying so is better than guessing.
        unmeasurable++;
        continue;
      }

      // What the reader sees: the word's own colour and the colour it stands
      // on, composited the way the browser composites them. An element with
      // opacity is a group, and the word inside it is dimmed together with
      // the surface under it — so a word that is faded by hand is read at the
      // strength it is actually painted.
      const canvas = canvasColor(doc);
      measurements++;
      let worst = null;
      for (const spot of spots) {
        const { ink, surface } = perceive(spot.layers, fg, canvas);
        const r = ratio(ink, surface);
        if (!worst || r < worst.r) {
          worst = { r, ink, bg: surface, stack: spot.stack, owners: spot.owners };
        }
      }
      if (worst.r < need) {
        rows.push({
          group: entry.group,
          page: entry.page,
          element: el.tagName.toLowerCase() + "." + (el.className || "").toString().replace(/\s+/g, ".").slice(0, 60),
          fg: hex(worst.ink),
          bg: hex(worst.bg),
          ratio: Number(worst.r.toFixed(2)),
          need,
          token: tokensFor(doc, worst.ink),
          stack: worst.stack ?? "",
          owners: worst.owners ?? "",
          text: text.slice(0, 30),
        });
      }
    }
    frame.remove();
  }

  return { measurements, failures: rows.length, unmeasurable, clipped, pages: loaded, rows };
}

/** Load a document into an iframe and wait for it to settle. */
async function load(html) {
  const frames = document.getElementById("frames") ?? document.body;
  const frame = document.createElement("iframe");
  frames.append(frame);
  await new Promise((resolve) => {
    frame.onload = resolve;
    frame.srcdoc = html;
  });
  // The word's ink is measured with the font's own metrics, so the font has
  // to be the one the page is painted with.
  if (frame.contentDocument?.fonts?.ready) await frame.contentDocument.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  return frame;
}

// --- colour maths (the same maths the component probe uses) --------------------

export const parse = parseColour;

export function over(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

function luminance({ r, g, b }) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function ratio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export const hex = (c) =>
  "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** The canvas colour of a document: the body's background propagates to it. */
function canvasColor(doc) {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const html = parse(doc.defaultView.getComputedStyle(doc.documentElement).backgroundColor);
  if (html && html.a > 0) return over(html, white);
  const body = parse(doc.defaultView.getComputedStyle(doc.body).backgroundColor);
  if (body && body.a > 0) return over(body, white);
  return white;
}

/**
 * The paint of an element, remembered.
 *
 * The walk up the tree asks the browser for the computed style of every
 * ancestor, and the same ancestors are asked again for every word on the
 * page — a specimen has thousands of words standing on a few hundred boxes.
 * The styles do not change while the page is measured, so they are kept.
 */
const paintCache = new WeakMap();

/**
 * What an element paints, and where.
 *
 * The gradient is painted in the padding box, which is the border box without
 * the border.
 */
function paintOf(doc, node) {
  let p = paintCache.get(node);
  if (p) return p;
  const style = doc.defaultView.getComputedStyle(node);
  const own = parse(style.backgroundColor);
  const box = node.getBoundingClientRect();
  const bl = parseFloat(style.borderLeftWidth) || 0;
  const br = parseFloat(style.borderRightWidth) || 0;
  const bt = parseFloat(style.borderTopWidth) || 0;
  const bb = parseFloat(style.borderBottomWidth) || 0;
  const o = parseFloat(style.opacity);
  p = {
    colour: own && own.a > 0 ? own : null,
    raw: own && own.a > 0 ? style.backgroundColor : null,
    gradient: style.backgroundImage && style.backgroundImage !== "none" ? style.backgroundImage : null,
    // An element with opacity below 1 is a group: the browser paints it and
    // everything under it into a buffer and paints that buffer on the page at
    // this opacity. The word inside the group is dimmed with it.
    opacity: Number.isNaN(o) ? 1 : o,
    box: {
      x: box.x + bl,
      y: box.y + bt,
      width: box.width - bl - br,
      height: box.height - bt - bb,
      left: box.left + bl,
      top: box.top + bt,
      right: box.right - br,
      bottom: box.bottom - bb,
    },
    rect: { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height },
    // A box that hides its overflow cuts its content off at its edge. A box
    // that scrolls does not: the content is out of sight until the reader
    // scrolls to it, and it is still standing on the same background.
    clips:
      style.overflowX === "hidden" ||
      style.overflowX === "clip" ||
      style.overflowY === "hidden" ||
      style.overflowY === "clip",
    // A box that scrolls can bring its content back into view.
    scrolls:
      style.overflowX === "auto" ||
      style.overflowX === "scroll" ||
      style.overflowY === "auto" ||
      style.overflowY === "scroll",
    owner: node.tagName.toLowerCase() + "." + (node.className || "").toString().replace(/\s+/g, "."),
  };
  paintCache.set(node, p);
  return p;
}

/**
 * The elements painted behind an element, innermost first.
 *
 * Each entry is one element's own paint: the background colour it fills with
 * and the gradient it paints over that colour, if it has one. A gradient is
 * not a colour — it is a picture whose colour depends on where you look — so
 * it is kept apart and evaluated later, at the point being measured.
 *
 * The chain is not cut short at an opaque fill. A fill hides what is under it
 * only where the fill is: an element whose background does not reach the point
 * being measured hides nothing there, and what is under it still shows.
 */
function behind(doc, el) {
  const out = [];
  let node = el;
  let scrollFrom = -1;
  while (node && node.nodeType === 1 && node !== doc.body && node !== doc.documentElement) {
    const p = paintOf(doc, node);
    out.push({
      colour: p.colour,
      raw: p.raw,
      gradient: p.gradient,
      opacity: p.opacity,
      box: p.box,
      rect: p.rect,
      owner: p.owner,
    });
    // The first box that scrolls: everything above it moves with the word
    // when the reader scrolls, so the word will be inside those boxes when
    // it is on the screen.
    if (scrollFrom === -1 && p.scrolls) scrollFrom = out.length - 1;
    node = node.parentElement;
  }
  return { elements: out, scrollFrom };
}

/**
 * The word's own ink: the pixels the letters are made of, not the line box
 * they sit in.
 *
 * A line box is taller than the letters in it — the extra is leading — and a
 * word whose line box hangs over the edge of the box that carries it is still
 * standing on that box: the browser paints the background over whole pixels,
 * and the letters are in the box. Only the empty space around them is not.
 * Measuring the line box instead made the probe report a word as standing on
 * the page when it was standing on a coloured block.
 *
 * The measurements come from the browser's own font metrics, read through a
 * canvas: the same text, in the same font, measured the same way.
 */
function inkRect(doc, el) {
  const rects = [];
  for (const node of el.childNodes) {
    if (node.nodeType !== 3 || !node.textContent.trim()) continue;
    const range = doc.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width <= 0 || r.height <= 0) continue;
      rects.push(r);
    }
  }
  if (!rects.length) {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }

  const metrics = glyphMetrics(doc, el);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const r of rects) {
    let inkTop = r.top;
    let inkBottom = r.bottom;
    if (metrics) {
      // The baseline sits in the line box: half the leading above the font's
      // own ascent, then the ascent itself.
      const half = (r.height - (metrics.ascent + metrics.descent)) / 2;
      const baseline = r.top + half + metrics.ascent;
      inkTop = baseline - metrics.inkAscent;
      inkBottom = baseline + metrics.inkDescent;
    }
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
    top = Math.min(top, inkTop);
    bottom = Math.max(bottom, inkBottom);
  }
  return { left, top, right, bottom };
}

/** The canvas each document's font metrics are read through. */
const metricsContexts = new WeakMap();

/**
 * The font metrics of a word: how far the letters reach above and below the
 * baseline, and how far the baseline sits from the top of the line box.
 */
function glyphMetrics(doc, el) {
  let ctx = metricsContexts.get(doc);
  if (ctx === undefined) {
    // The canvas belongs to the document it measures: a canvas whose document
    // has gone away measures nothing at all.
    ctx = doc.createElement("canvas").getContext("2d");
    metricsContexts.set(doc, ctx);
  }
  if (!ctx) return null;
  const style = doc.defaultView.getComputedStyle(el);
  let text = "";
  for (const node of el.childNodes) if (node.nodeType === 3) text += node.textContent;
  if (!text.trim()) return null;
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if (!ctx.font) return null;
  const m = ctx.measureText(text);
  if (!m || !Number.isFinite(m.fontBoundingBoxAscent)) return null;
  const inkAscent = m.actualBoundingBoxAscent;
  const inkDescent = m.actualBoundingBoxDescent;
  // A word with no measurable ink has no ink to measure; the line box is the
  // better guess than nothing.
  if (!(inkAscent + inkDescent > 0)) return null;
  return {
    ascent: m.fontBoundingBoxAscent,
    descent: m.fontBoundingBoxDescent,
    inkAscent,
    inkDescent,
  };
}

/** The overlap of two rectangles. */
function intersect(a, b) {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

/**
 * The part of the word that is on the page.
 *
 * A box that clips cuts its content off at its own edge, so a word that runs
 * past a clipper is only partly there, and a word that runs past it entirely
 * is not there at all — it cannot be read, so it is not measured.
 *
 * @returns {{ left: number, top: number, right: number, bottom: number } | null}
 */
export function visibleInk(doc, el) {
  const ink = inkRect(doc, el);
  let visible = ink;
  // A word that a scroll box has pushed out of sight is not lost: the reader
  // can scroll to it, and it is still standing on the same background. A
  // word that a box hides and that nothing scrolls is gone.
  let scrollable = false;
  let node = el;
  while (node && node.nodeType === 1 && node !== doc.body && node !== doc.documentElement) {
    const p = paintOf(doc, node);
    if (p.clips) {
      if (!scrollable) visible = intersect(visible, p.rect);
    } else if (p.scrolls) {
      scrollable = true;
    }
    node = node.parentElement;
  }
  if (visible.right <= visible.left || visible.bottom <= visible.top) return null;
  return visible;
}

/**
 * The places a word is.
 *
 * The corners of the word's ink and the middle of it: the word has to read
 * against every colour it can be standing on, and the worst of them is the
 * one that decides.
 */
export function inkPoints(doc, el) {
  const visible = visibleInk(doc, el);
  if (!visible) return [];
  // The extremes of the ink, taken as the pixels they fall in: a word that
  // ends exactly on the edge of the box that clips it has no pixel there,
  // and asking about that column would be asking about the page behind the
  // clip rather than about the word.
  const left = Math.floor(visible.left);
  const top = Math.floor(visible.top);
  const right = Math.ceil(visible.right) - 1;
  const bottom = Math.ceil(visible.bottom) - 1;
  if (right < left || bottom < top) return [];
  const midX = (left + right) / 2 + 0.5;
  const midY = (top + bottom) / 2 + 0.5;
  return [
    { x: left + 0.5, y: top + 0.5 },
    { x: right + 0.5, y: top + 0.5 },
    { x: left + 0.5, y: bottom + 0.5 },
    { x: right + 0.5, y: bottom + 0.5 },
    { x: midX, y: midY },
  ];
}

/**
 * The layers of paint behind a point, and the colours they hold there.
 *
 * The layers are read from the outermost to the innermost, because that is
 * the order they are painted in: what is furthest away is at the bottom.
 *
 * A gradient layer is evaluated where the point stands: the colour under a
 * word on a gradient is the colour at that word's place, not the gradient's
 * first colour.
 *
 * The stack is not flattened here. An element with opacity is a group, and a
 * group has to be scaled as a whole before the page behind it shows through
 * — so the layers are handed on as they are and the paint model decides what
 * the reader sees.
 *
 * @returns {{ layers: Array<{fills: object[], opacity: number}>, stack: string, owners: string } | null}
 *   null when a layer cannot be evaluated where it stands.
 */
function chainAt(elements, point, scrollFrom = -1) {
  const layers = new Array(elements.length);
  const stack = [];
  const owners = [];
  for (let i = elements.length - 1; i >= 0; i--) {
    const e = elements[i];
    const fills = [];
    // A background is painted inside the box that carries it: the colour
    // fills the border box, the gradient fills the padding box. A word that
    // runs outside its box is not standing on that box's paint.
    //
    // Above a box that scrolls, the word is not where it is drawn: the reader
    // scrolls, and then it is. Those boxes apply whatever the word's present
    // position is.
    const here = i >= scrollFrom;
    if (e.colour && (here || inside(point, e.rect))) {
      fills.push(e.colour);
      stack.push(e.raw);
      owners.push(e.owner);
    }
    if (e.gradient && (here || inside(point, e.box))) {
      // The layers of one background-image are painted top first.
      const gradient = gradientLayers(e.gradient);
      for (let j = gradient.length - 1; j >= 0; j--) {
        const local = { x: point.x - e.box.x, y: point.y - e.box.y };
        const c = gradientColour(gradient[j], e.box, local);
        if (!c) return null;
        if (c.a > 0) {
          fills.push(c);
          stack.push(gradient[j].slice(0, 90));
          owners.push(e.owner);
        }
      }
    }
    layers[i] = { fills, opacity: e.opacity };
  }
  return { layers, stack: stack.join(" over "), owners: owners.join(" > ") };
}

/**
 * Is a point on a background?
 *
 * The browser paints a background over whole pixels: the edges of the box are
 * snapped to the pixel grid, so a box that starts a fraction of a pixel above
 * the line still paints the pixel the word stands in. This matters more than
 * it sounds: a word's line box is often a fraction of a pixel taller than the
 * box that carries it — a sixteen-pixel box with a one-pixel border has
 * fourteen pixels of content, and a sixteen-pixel line inside it — and the
 * browser paints that box over the word all the same.
 */
function inside(point, rect) {
  const x = Math.floor(point.x);
  const y = Math.floor(point.y);
  return (
    x >= Math.floor(rect.left) &&
    x < Math.ceil(rect.right) &&
    y >= Math.floor(rect.top) &&
    y < Math.ceil(rect.bottom)
  );
}

/**
 * The paint behind a word, read at the places the word is.
 *
 * A gradient is not a colour, so it is read at the points the word occupies:
 * the word has to read against every colour it can be standing on, and the
 * worst of them is the one that decides.
 *
 * @returns {{ layers: Array<{fills: object[], opacity: number}>, stack: string, owners: string }[]}
 *   empty when a gradient cannot be evaluated where it stands.
 */
export function backgroundSpots(doc, el) {
  const { elements, scrollFrom } = behind(doc, el);
  const points = inkPoints(doc, el);
  if (!points.length) return [];
  // The background is read at the places the word is. A word on a flat colour
  // gets the same colour at each of them; a word on a gradient gets the
  // gradient's colour where it stands, which is the whole point.
  const out = [];
  for (const point of points) {
    const c = chainAt(elements, point, scrollFrom);
    if (!c) return [];
    out.push(c);
  }
  return out;
}

function ownText(el) {
  let out = "";
  for (const node of el.childNodes) if (node.nodeType === 3) out += node.textContent;
  return out.trim();
}

/**
 * Which custom properties hold this colour?
 *
 * The mood layer paints with `--mood-*` variables, so a failing colour can be
 * traced back to the tokens that produced it. A colour can be held by more
 * than one token, and the stylesheet is what says which one was used — the
 * computed style cannot. So every candidate is listed: the list is the truth
 * the measurement can support, and picking one of them would be a guess.
 */
export function tokensFor(doc, colour) {
  const style = doc.defaultView.getComputedStyle(doc.documentElement);
  const found = [];
  for (let i = 0; i < style.length; i++) {
    const name = style[i];
    if (!name.startsWith("--mood-")) continue;
    const value = parse(style.getPropertyValue(name));
    if (!value || value.a === 0) continue;
    const flat = over(value, { r: 255, g: 255, b: 255, a: 1 });
    if (flat.r === colour.r && flat.g === colour.g && flat.b === colour.b) found.push(name);
  }
  return found.length ? found.join(" | ") : "(not a token)";
}

/**
 * A disabled control is exempt from the contrast rules; the layer still paints
 * it, and holds it to a bar of its own.
 *
 * What counts is the *state*, not the picture: a class that dims a day is not
 * a disabled day until the markup says so.
 *
 * The walk stops three levels up. A disabled control is exempt, but the
 * exemption belongs to the control and the label sitting next to it — not to
 * the page that happens to contain one. A walk that reached the page container
 * would drop the bar for every word on the page as soon as a single control
 * was disabled.
 */
function isDisabled(el) {
  let node = el;
  for (let depth = 0; node && node.nodeType === 1 && depth < 4; depth++) {
    if (node.disabled) return true;
    if (node.getAttribute && node.getAttribute("aria-disabled") === "true") return true;
    if (node.querySelector && node.querySelector(":disabled")) return true;
    node = node.parentElement;
  }
  return false;
}

/** The report a probe page writes into its table. */
export function renderReport(rows, columns) {
  const tbody = document.querySelector("#report tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");
    tr.className = "fail";
    for (const key of columns) {
      const td = document.createElement("td");
      td.textContent = String(row[key]);
      tr.append(td);
    }
    tbody.append(tr);
  }
}

/** The summary line a probe page writes above its table. */
export function summarise(result, extra = []) {
  const byToken = new Map();
  for (const r of result.rows) {
    const entry = byToken.get(r.token) ?? { count: 0, worst: Infinity };
    entry.count++;
    entry.worst = Math.min(entry.worst, r.ratio);
    byToken.set(r.token, entry);
  }
  return (
    extra.map((line) => `${line}\n`).join("") +
    `pages: ${result.pages}\n` +
    `measurements: ${result.measurements}\n` +
    `unmeasurable (a gradient behind): ${result.unmeasurable}\n` +
    `clipped away (not on the page): ${result.clipped}\n` +
    `failures: ${result.failures}\n` +
    (byToken.size
      ? "\nby token:\n" +
        [...byToken.entries()]
          .sort((a, b) => b[1].count - a[1].count)
          .map(([name, e]) => `  ${name}: ${e.count} failures, worst ${e.worst.toFixed(2)}`)
          .join("\n")
      : "")
  );
}
