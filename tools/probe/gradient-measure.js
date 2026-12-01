// ui-moods · the colour behind a word, when the colour is a gradient.
//
//   gradientLayers(image)              → the gradient functions in a background
//   parseGradient(layer)               → what one gradient function says
//   gradientColour(layer, box, point)  → the colour it paints at that point
//
// A gradient is not a colour, so a probe that wants to measure a word has to
// ask a harder question: what colour is painted *here*? The answer is a
// function of where "here" is — a heading that sits on the dark end of a hero
// gradient and the same heading on the light end do not have the same
// background.
//
// The arithmetic is done here rather than handed to a canvas, and the reason
// is worth writing down, because it was found the hard way: **a canvas does
// not paint a gradient the way a stylesheet paints one.** A stylesheet
// interpolates a gradient in premultiplied alpha — the colour is carried
// along with the alpha, so a gradient that fades out keeps its hue — while the
// browser's canvas interpolates the same stops in straight alpha. For opaque
// gradients the two pictures agree to within one unit; for the
// semi-transparent ones — which is exactly what the moods are made of — they
// differ by up to sixty. The first version of this module painted the
// gradient into a canvas and read the pixel back, and it was wrong.
//
// So the gradient is evaluated the way the specification says. Every gradient
// is measured along one parameter, from 0 at its centre to 1 at its edge: the
// distance along the line for a linear gradient, the distance from the centre
// for a radial one. The stops sit on that parameter, and the colours between
// them are interpolated in premultiplied alpha.
//
// What is measured is the gradient in the *padding box* of the element that
// carries it, from its top-left corner, at its natural size: that is what the
// CSS defaults say, and that is what the specimen pages use. A gradient that
// is given another size or position is not measured; see docs/known-gaps.md.

/**
 * A colour, as the browser writes it.
 *
 * The three spellings that matter are here:
 *
 *   `#rrggbb`          a hex the stylesheet wrote
 *   `rgb(r, g, b, a)`  a legacy colour the browser kept
 *   `color(srgb r g b / a)`
 *                       the modern spelling, and the one the browser writes
 *                       whenever a colour is *computed* rather than copied —
 *                       `color-mix()` lands here, and so does any colour with
 *                       a fractional channel.
 *
 * That last one was a hole in the measurement: a stylesheet that mixed its
 * accent with transparency produced a colour the probe could not read, so the
 * words standing on that gradient were not measured — they were skipped, and
 * a skip reads exactly like a pass. The components of `color(srgb ...)` are
 * in the 0..1 range, so they are scaled back to the 0..255 the rest of the
 * module works in.
 *
 * @param {string} value a computed colour
 * @returns {{ r: number, g: number, b: number, a: number } | null}
 */
export function parseColour(value) {
  const s = String(value).trim();
  if (!s) return null;
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }
  const modern = s.match(/^color\(\s*(srgb|srgb-linear)\s+([^)]+)\)$/i);
  if (modern) {
    const linear = modern[1].toLowerCase() === "srgb-linear";
    const parts = modern[2].split(/[\s,\/]+/).filter(Boolean);
    const channel = (raw) => {
      const n = Number(String(raw).replace(/%$/, ""));
      const v = String(raw).endsWith("%") ? n / 100 : n;
      return linear ? linearToSrgb(v) * 255 : v * 255;
    };
    const alpha = parts.length > 3 ? Number(String(parts[3]).replace(/%$/, "")) : 1;
    return {
      r: channel(parts[0]),
      g: channel(parts[1]),
      b: channel(parts[2]),
      a: Number.isFinite(alpha) ? alpha : 1,
    };
  }
  const h = s.match(/^#([0-9a-f]{3,8})$/i);
  if (h) {
    const digits = h[1].length <= 4 ? h[1].split("").map((c) => c + c).join("") : h[1];
    return {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
      a: digits.length >= 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1,
    };
  }
  return null;
}

/**
 * A linear-light channel to the sRGB-encoded one.
 *
 * `color(srgb-linear ...)` holds its components in linear light, where a
 * quarter is a quarter of the light; the rest of this module works in the
 * encoded values a screen shows.
 *
 * @param {number} v a linear-light channel, 0..1
 * @returns {number} the encoded channel, 0..1
 */
function linearToSrgb(v) {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

/**
 * Split a background-image into its layers, top first.
 *
 * The commas inside a gradient's parentheses are not layer separators, so the
 * split has to count the parentheses rather than count commas.
 *
 * @param {string} image the computed `background-image`
 * @returns {string[]}
 */
export function gradientLayers(image) {
  if (!image || image === "none") return [];
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < image.length; i++) {
    const ch = image[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      out.push(image.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = image.slice(start).trim();
  if (last) out.push(last);
  return out;
}

/**
 * The colours a gradient can be written in.
 *
 * The modern spelling is matched too, so that the *colour* can be read — but a
 * gradient that uses it is not evaluated, and the reason is measured rather
 * than remembered: the browser interpolates a gradient whose stops are written
 * in the modern spelling in **Oklab**, and interpolates one whose stops are
 * all legacy in sRGB. Fitting both models against the browser's own pixels:
 * a legacy gradient matches the sRGB model to within one unit, and a modern
 * one misses it by forty-eight; the Oklab model matches the modern one to
 * within two. The alpha handling of a modern gradient is not yet reproduced
 * to the same tolerance, so a gradient written in the modern spelling is
 * reported as **not measurable** rather than measured wrongly — a word that
 * cannot be read is said so, and a word that was read wrongly would not be.
 */
const COLOUR = /^(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-fA-F]{3,8})/;

/** The modern spelling: `color(srgb r g b / a)`. */
const MODERN = /^color\(/i;

/** A stop's positions: one, or a range of two. */
const POSITION = /^(-?[\d.]+)(px|%)?\s*(?:(-?[\d.]+)(px|%)?)?/;

/**
 * Split a gradient's arguments at the commas that separate them, ignoring the
 * commas inside a colour's parentheses.
 */
function splitArguments(body) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(body.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = body.slice(start).trim();
  if (last) parts.push(last);
  return parts;
}

/**
 * A position: a number and the unit it was written in.
 *
 * A bare zero is a length; anything else without a unit is a percentage.
 */
function position(value, unit) {
  const text = String(value).trim();
  const m = /^(-?[\d.]+)(px|%)?$/.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  const u = unit ?? m[2] ?? (n === 0 ? "px" : "%");
  return { value: n, unit: u };
}

/**
 * One colour stop: the colour, and where it sits.
 */
function parseStop(part) {
  const text = part.trim();
  const m = COLOUR.exec(text);
  if (!m) return null;
  const colour = parseColour(m[1]);
  if (!colour) return null;
  const modern = MODERN.test(m[1]);
  let rest = text.slice(m[0].length).trim();
  const positions = [];
  while (rest.length) {
    const pm = POSITION.exec(rest);
    if (!pm) break;
    positions.push(position(pm[1], pm[2]));
    if (pm[3] !== undefined) positions.push(position(pm[3], pm[4]));
    rest = rest.slice(pm[0].length).trim();
  }
  return { colour, positions, modern };
}

/**
 * The angle of a linear gradient, in radians, measured clockwise from "to
 * top" the way CSS measures it.
 */
function parseAngle(text) {
  const deg = text.match(/^(-?[\d.]+)deg$/);
  if (deg) return (Number(deg[1]) * Math.PI) / 180;
  const turn = text.match(/^(-?[\d.]+)turn$/);
  if (turn) return Number(turn[1]) * Math.PI * 2;
  const rad = text.match(/^(-?[\d.]+)rad$/);
  if (rad) return Number(rad[1]);
  const named = {
    "to top": 0,
    "to right": Math.PI / 2,
    "to bottom": Math.PI,
    "to left": (3 * Math.PI) / 2,
    "to top right": Math.PI / 4,
    "to right top": Math.PI / 4,
    "to bottom right": (3 * Math.PI) / 4,
    "to right bottom": (3 * Math.PI) / 4,
    "to bottom left": (5 * Math.PI) / 4,
    "to left bottom": (5 * Math.PI) / 4,
    "to top left": (7 * Math.PI) / 4,
    "to left top": (7 * Math.PI) / 4,
  };
  return named[text.replace(/\s+/g, " ")] ?? null;
}

/**
 * Where a radial gradient puts its centre.
 *
 * The clause may name the edges ("right 20%"), and a length is measured from
 * the edge it is written next to.
 */
function parseCentre(text, box) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  let cx = 0.5;
  let cy = 0.5;
  let xFrom = "left";
  let yFrom = "top";
  const numbers = [];
  for (const token of tokens) {
    if (token === "left") xFrom = "left";
    else if (token === "right") xFrom = "right";
    else if (token === "top") yFrom = "top";
    else if (token === "bottom") yFrom = "bottom";
    else if (token === "center") {
      /* the middle is already the default */
    } else numbers.push(token);
  }
  const x = numbers[0] ? position(numbers[0]) : null;
  const y = numbers[1] ? position(numbers[1]) : null;
  if (x) {
    const v = x.unit === "%" ? x.value / 100 : x.value / box.width;
    cx = xFrom === "right" ? 1 - v : v;
  }
  if (y) {
    const v = y.unit === "%" ? y.value / 100 : y.value / box.height;
    cy = yFrom === "bottom" ? 1 - v : v;
  }
  return { cx, cy };
}

/**
 * What one gradient function says.
 *
 * The same gradient is painted behind thousands of words, so it is parsed
 * once: the probe would otherwise read the same string again for every word
 * and every point it stands on.
 */
const parsedGradients = new Map();

/**
 * @param {string} layer one gradient function
 * @returns {object | null} null when this is not a gradient this module can read
 */
export function parseGradient(layer) {
  if (parsedGradients.has(layer)) return parsedGradients.get(layer);
  const parsed = parseGradientOnce(layer);
  parsedGradients.set(layer, parsed);
  return parsed;
}

function parseGradientOnce(layer) {
  const m = layer.match(/^(repeating-)?(linear|radial|conic)-gradient\(([\s\S]*)\)$/);
  if (!m) return null;
  const repeating = !!m[1];
  const kind = m[2];
  const parts = splitArguments(m[3]);

  const head = [];
  while (parts.length && !COLOUR.test(parts[0])) head.push(parts.shift());
  const stops = [];
  for (const part of parts) {
    const stop = parseStop(part);
    if (stop) stops.push(stop);
  }
  if (!stops.length) return null;
  // A gradient written in the modern colour spelling is interpolated by the
  // browser in Oklab, which this module does not reproduce; it is refused
  // rather than measured wrongly. See the note on COLOUR above.
  if (stops.some((s) => s.modern)) return null;

  const headText = head.join(" ");

  if (kind === "linear") {
    const angle = parseAngle(headText) ?? Math.PI / 2; // "to right" is the default
    return { kind, repeating, angle, stops };
  }

  if (kind === "radial") {
    // The shape is an ellipse unless the gradient says "circle"; the size is
    // "farthest-corner" unless the gradient says otherwise.
    const shape = /\bcircle\b/.test(headText) ? "circle" : "ellipse";
    const size =
      /\b(closest-side|closest-corner|farthest-side|farthest-corner)\b/.exec(headText)?.[1] ??
      "farthest-corner";
    const at = /\bat\s+(.+)$/.exec(headText);
    return { kind, repeating, shape, size, centre: at ? at[1] : null, stops };
  }

  // A conic gradient has no counterpart here.
  return null;
}

/**
 * The gradient's geometry, in the box it is painted in.
 *
 * Every gradient is measured along one parameter, from 0 at its centre to 1
 * at its edge.
 *
 * @returns {{ parameter: (point: { x: number, y: number }) => number, scale: (point: { x: number, y: number }) => number } | null}
 */
function geometry(parsed, box) {
  if (parsed.kind === "linear") {
    const dx = Math.sin(parsed.angle);
    const dy = -Math.cos(parsed.angle);
    const length = Math.abs(box.width * dx) + Math.abs(box.height * dy);
    if (length === 0) return null;
    const sx = box.width / 2 - (dx * length) / 2;
    const sy = box.height / 2 - (dy * length) / 2;
    return {
      parameter: (p) => ((p.x - sx) * dx + (p.y - sy) * dy) / length,
      scale: () => length,
    };
  }

  const centre = parsed.centre ? parseCentre(parsed.centre, box) : { cx: 0.5, cy: 0.5 };
  const px = box.width * centre.cx;
  const py = box.height * centre.cy;
  const corners = [
    [0, 0],
    [box.width, 0],
    [0, box.height],
    [box.width, box.height],
  ];
  const sides = [px, box.width - px, py, box.height - py];

  if (parsed.shape === "circle") {
    let radius = 0;
    if (parsed.size === "closest-side") {
      radius = Math.min(...sides);
    } else if (parsed.size === "farthest-side") {
      radius = Math.max(...sides);
    } else if (parsed.size === "closest-corner") {
      radius = Math.min(...corners.map(([x, y]) => Math.hypot(x - px, y - py)));
    } else {
      radius = Math.max(...corners.map(([x, y]) => Math.hypot(x - px, y - py)));
    }
    if (radius <= 0) return null;
    return {
      parameter: (p) => Math.hypot(p.x - px, p.y - py) / radius,
      scale: () => radius,
    };
  }

  // An ellipse. The browser builds it from the farthest corner: the radii are
  // √2 times the corner's own offsets, which puts that corner at forty-five
  // degrees in the ellipse's space. (The circle is the same idea with one
  // radius: the corner sits at the end of the radius, a full turn's half
  // further out than the ellipse's corner does.) This was measured, not
  // remembered — see the notes in docs/known-gaps.md.
  if (parsed.size !== "farthest-corner") return null;
  let farthest = corners[0];
  let best = -1;
  for (const corner of corners) {
    const d = Math.hypot(corner[0] - px, corner[1] - py);
    if (d > best) {
      best = d;
      farthest = corner;
    }
  }
  const rx = Math.SQRT2 * Math.abs(farthest[0] - px);
  const ry = Math.SQRT2 * Math.abs(farthest[1] - py);
  if (rx <= 0 || ry <= 0) return null;
  return {
    // The parameter is how far along the ray the point is: on an ellipse the
    // ray is longer in one direction than another, and a stop at 60% is 60%
    // of whichever ray it falls on.
    parameter: (p) => Math.hypot((p.x - px) / rx, (p.y - py) / ry),
    scale: (p) => {
      const dx = p.x - px;
      const dy = p.y - py;
      const len = Math.hypot(dx, dy);
      if (len === 0) return rx;
      return 1 / Math.hypot(dx / len / rx, dy / len / ry);
    },
  };
}

/**
 * The stops, with their positions resolved onto the gradient's parameter.
 *
 * The rules are the ones the specification gives: a stop without a position
 * takes one, the first takes the start of the gradient and the last takes its
 * end, and any that are left are spread evenly between the ones that have a
 * position.
 */
function resolveStops(parsed, scale) {
  const at = parsed.stops.map((stop) => {
    const first = stop.positions[0]
      ? stop.positions[0].unit === "%"
        ? stop.positions[0].value / 100
        : stop.positions[0].value / scale
      : null;
    const second = stop.positions[1]
      ? stop.positions[1].unit === "%"
        ? stop.positions[1].value / 100
        : stop.positions[1].value / scale
      : null;
    return { first, second, colour: stop.colour };
  });
  if (!at.length) return [];

  // A range may not run backwards.
  if (at.length > 1) {
    const last = at[at.length - 1];
    const lastAt = last.second ?? last.first;
    if (at[0].first !== null && lastAt !== null && at[0].first > lastAt) at.reverse();
  }

  // Positions must not run backwards.
  for (let i = 1; i < at.length; i++) {
    if (at[i].first === null) continue;
    const previous = at[i - 1].second ?? at[i - 1].first;
    if (previous !== null && at[i].first < previous) at[i].first = previous;
    if (at[i].second !== null && at[i].second < at[i].first) at[i].second = at[i].first;
  }

  // The first stop starts the gradient and the last one ends it.
  if (at[0].first === null) at[0].first = 0;
  if (at[at.length - 1].first === null) at[at.length - 1].first = 1;

  // What is left is spread evenly.
  let i = 0;
  while (i < at.length) {
    if (at[i].first !== null) {
      i++;
      continue;
    }
    let j = i;
    while (j < at.length && at[j].first === null) j++;
    const previous = at[i - 1];
    const left = previous ? (previous.second ?? previous.first) : 0;
    const right = j < at.length ? at[j].first : 1;
    const count = j - i;
    for (let k = 0; k < count; k++) {
      at[i + k].first = left + ((right - left) * (k + 1)) / (count + 1);
    }
    i = j;
  }

  // Each stop becomes one point, or two when it is a range.
  const points = [];
  for (const stop of at) {
    points.push({ at: stop.first, colour: stop.colour });
    if (stop.second !== null) points.push({ at: stop.second, colour: stop.colour });
  }
  return points;
}

/**
 * The colour between two stops, carried in premultiplied alpha.
 *
 * This is the rule the stylesheets use, and the rule the canvas does not: the
 * colour channels travel with the alpha, so a gradient that fades to nothing
 * fades to the colour it was fading towards rather than to black.
 */
function interpolate(a, b, u) {
  const pa = a.colour.a;
  const pb = b.colour.a;
  const alpha = pa + (pb - pa) * u;
  if (alpha <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const r = (a.colour.r * pa + (b.colour.r * pb - a.colour.r * pa) * u) / alpha;
  const g = (a.colour.g * pa + (b.colour.g * pb - a.colour.g * pa) * u) / alpha;
  const blue = (a.colour.b * pa + (b.colour.b * pb - a.colour.b * pa) * u) / alpha;
  return { r, g, b: blue, a: alpha };
}

/**
 * The colour a gradient paints at a point.
 *
 * @param {string} layer one gradient function
 * @param {{ width: number, height: number }} box the padding box it is painted in
 * @param {{ x: number, y: number }} point where to look, in the box's own coordinates
 * @returns {{ r: number, g: number, b: number, a: number } | null}
 */
export function gradientColour(layer, box, point) {
  const parsed = parseGradient(layer);
  if (!parsed) return null;
  const geo = geometry(parsed, box);
  if (!geo) return null;
  const points = resolveStops(parsed, geo.scale(point));
  if (points.length < 2) return null;

  let t = geo.parameter(point);
  if (!Number.isFinite(t)) return null;

  if (parsed.repeating) {
    const period = points[points.length - 1].at - points[0].at;
    if (period > 0) {
      t = points[0].at + ((((t - points[0].at) % period) + period) % period);
    }
  }

  if (t <= points[0].at) return points[0].colour;
  const last = points[points.length - 1];
  if (t >= last.at) return last.colour;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (t < a.at || t > b.at) continue;
    const span = b.at - a.at;
    const u = span === 0 ? 0 : (t - a.at) / span;
    return interpolate(a, b, u);
  }
  return last.colour;
}
