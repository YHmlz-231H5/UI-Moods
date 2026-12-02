// ui-moods · the contrast measurement, as a module.
//
// The measurement is not re-implemented per page. Two pages use it:
//
//   contrast.html   the whole stylesheet, linked as one file
//   package.html   the same stylesheet, linked the way a host would link it —
//                  css/base.css plus one file per component
//
// and the point of the second page is exactly that they are the same
// measurement: if the split stylesheet painted something differently from the
// whole one, the two pages would report different numbers, and the difference
// would be a bug in the distribution rather than in the library.
//
// The stylesheet is loaded here rather than in the page, so that both pages
// are the same page — and so that the split mode can wait for eighty-three
// files to arrive before it measures anything.

import { attenuate, perceive, TRANSPARENT } from "./paint-model.js";

export async function measureContrast({ mode = "whole" } = {}) {
  await loadStyles(mode);

  const catalogue = await fetch("/components/index.json").then((r) => r.json());
  const themeIndex = await fetch("/themes/index.json").then((r) => r.json());

  // Every component's live examples, lifted out of its documentation page.
  const chunks = [];
  for (const c of catalogue.components) {
    const html = await fetch(`/site/component/${c.id}.html`).then((r) => r.text());
    const doc = new DOMParser().parseFromString(html, "text/html");
    const section = document.createElement("section");
    section.dataset.component = c.id;
    for (const demo of doc.querySelectorAll(".example__demo")) {
      const box = document.createElement("div");
      box.className = "probe__demo";
      box.append(...demo.cloneNode(true).childNodes);
      section.append(box);
    }
    chunks.push(section);
  }

  const stage = document.getElementById("stage");
  const rows = [];
  let measurements = 0;

  for (const theme of themeIndex.themes) {
    document.documentElement.setAttribute("data-um-theme", theme.id);
    // The attribute write is synchronous for the cascade, but the browser may
    // still be holding the old computed values; a forced layout settles it.
    void document.body.offsetHeight;

    // The placeholder role is contracted at 2.5:1, not 4.5:1 — a placeholder is
    // a hint, and WCAG treats it as exempt when the field carries a visible
    // label. The probe has to know that, or it reports the contract as a
    // failure.
    const rootStyle = getComputedStyle(document.documentElement);
    const placeholderColor = (rootStyle.getPropertyValue("--um-text-placeholder") || "").trim();
    const placeholderRgb = placeholderColor ? parse(placeholderColor) : null;

    for (const section of chunks) {
      stage.replaceChildren(section);
      const id = section.dataset.component;

      // --- text ------------------------------------------------------------
      for (const el of section.querySelectorAll("*")) {
        const text = ownText(el);
        if (!text) continue;
        if (isHidden(el)) continue;
        const style = getComputedStyle(el);
        const fg = parse(style.color);
        if (!fg) continue;
        // A label hidden with a transparent colour is not text: the spinner that
        // replaced it is. Measuring it would report an invisible word as an
        // unreadable one.
        if (fg.a === 0) continue;
        // What the reader sees: the word's own colour and the colour it
        // stands on, composited the way the browser composites them — which
        // means an element with opacity is a group, and the word inside it
        // is dimmed together with the surface under it.
        const { ink, surface } = perceive(paintChain(el), fg, canvasColor());
        const bg = surface;
        const composite = ink;
        const size = parseFloat(style.fontSize);
        const weight = parseInt(style.fontWeight, 10) || 400;
        const large = size >= 24 || (size >= 18.66 && weight >= 700);
        const disabled = isDisabled(el);
        const isPlaceholder =
          placeholderRgb &&
          fg.r === placeholderRgb.r &&
          fg.g === placeholderRgb.g &&
          fg.b === placeholderRgb.b;
        const need = disabled ? 2 : isPlaceholder ? 2.5 : large ? 3 : 4.5;
        const r = ratio(composite, bg);
        measurements++;
        if (r < need) {
          rows.push({
            theme: theme.id,
            component: id,
            element: el.tagName.toLowerCase() + "." + (el.className || "").toString().split(/\s+/).filter(Boolean).join("."),
            fg: hex(composite),
            bg: hex(bg),
            ratio: Number(r.toFixed(2)),
            need,
            text: text.slice(0, 40),
          });
        }
      }

      // --- shapes ----------------------------------------------------------
      for (const sel of GRAPHICS) {
        for (const el of section.querySelectorAll(sel)) {
          if (isHidden(el)) continue;
          const style = getComputedStyle(el);
          // The shape is read against the surface behind it, and its own
          // opacity makes it a group: the fill is painted at that opacity, so
          // the colour the reader sees is not the colour that was written.
          const chain = paintChain(el.parentElement ?? el);
          const o = parseFloat(style.opacity);
          const dim = Number.isNaN(o) ? 1 : o;
          const seen = (c) => perceive(chain, attenuate(c, dim), canvasColor());
          const bg = seen(TRANSPARENT).surface;
          // A shape reads if either its fill reads or its outline does. The
          // spinner is drawn with borders and the star with a fill, and a probe
          // that only looked at one of them would miss half the library.
          const candidates = [];
          for (const c of shapeColours(el, style)) candidates.push(seen(c).ink);
          for (const side of ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor"]) {
            const c = parse(style[side]);
            if (c && c.a > 0) candidates.push(seen(c).ink);
          }
          if (!candidates.length) continue;
          let best = candidates[0];
          for (const c of candidates) if (ratio(c, bg) > ratio(best, bg)) best = c;
          const r = ratio(best, bg);
          // A shape in a disabled control is exempt from the contrast rules for
          // the same reason a word in one is: the control is not active, and a
          // reader is not asked to read it. The library still paints it, and
          // holds it to a bar of its own.
          const need = isDisabled(el) ? 2 : 3;
          measurements++;
          if (r < need) {
            rows.push({
              theme: theme.id,
              component: id,
              element: sel,
              fg: hex(best),
              bg: hex(bg),
              ratio: Number(r.toFixed(2)),
              need,
              text: "(graphic)",
            });
          }
        }
      }
    }
  }

  stage.replaceChildren();

  return { measurements, failures: rows.length, rows };
}

// --- the stylesheet -----------------------------------------------------------

/**
 * Link a stylesheet and wait for it.
 *
 * A measurement taken before the stylesheets arrive would measure an unstyled
 * page, and an unstyled page has no colours to fail — so the probe would pass
 * for the wrong reason. The wait is the whole point.
 */
function link(href) {
  return new Promise((resolve, reject) => {
    const el = document.createElement("link");
    el.rel = "stylesheet";
    el.href = href;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`could not load ${href}`));
    document.head.append(el);
  });
}

export async function loadStyles(mode) {
  if (mode === "split") {
    // The way a host links it: the shared layer once, then one file per
    // component.
    await link("/css/base.css");
    const catalogue = await fetch("/components/index.json").then((r) => r.json());
    await Promise.all(catalogue.components.map((c) => link(`/css/${c.id}.css`)));
  } else {
    await link("/components/um-components.css");
  }
  // The moods are the same either way: one sheet, switched by an attribute.
  await link("/themes/all.css");
}

// --- colour maths --------------------------------------------------------------

export function parse(value) {
  const s = String(value).trim();
  if (!s) return null;
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }
  // A role's own value can be written as a hex colour, and a probe that only
  // understood `rgb()` would read every such role as missing. That is not a
  // cosmetic gap: the placeholder role is written as a hex in most moods, and
  // a probe that cannot read it holds a placeholder to the bar for body text
  // instead of the bar for a placeholder.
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

// --- the surface a thing actually sits on ---------------------------------------

/**
 * Do two boxes share any area?
 *
 * Touching edges do not count: a panel that starts exactly where its parent
 * ends is not standing on it.
 */
function rectIntersects(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/**
 * The canvas colour: what is painted where nothing else is.
 *
 * The body's own background propagates to the canvas, so it is the floor of
 * every stack — including the stack of a panel that has flown off to the side
 * of the page and left the body's box behind. A probe that walked up to the
 * body and found nothing there would fall back to white, and a white floor
 * measures every dark mood against a light surface.
 */
export function canvasColor() {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const html = parse(getComputedStyle(document.documentElement).backgroundColor);
  if (html && html.a > 0) return over(html, white);
  const body = parse(getComputedStyle(document.body).backgroundColor);
  if (body && body.a > 0) return over(body, white);
  return white;
}

/**
 * The stack of boxes between an element and the page, innermost first.
 *
 * Each entry is one element's own paint: the fill it draws, and the opacity
 * that makes it a group. The stack is what the browser composes, and the
 * order of the entries is the order they are read — the innermost first,
 * because that is the order the walk finds them in.
 *
 * The walk also asks whether the ancestor's box is actually behind the thing
 * being measured. A panel that flies out of its parent with
 * `position: absolute` lands outside that parent's box, so the parent's fill
 * is not behind it — and counting it would invent a stack the reader never
 * sees.
 */
export function paintChain(el) {
  const chain = [];
  let node = el;
  let rect = el.getBoundingClientRect();
  let first = true;
  while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement) {
    const style = getComputedStyle(node);
    const own = surfaceColour(style);
    const box = node.getBoundingClientRect();
    // A clipping ancestor — a scroll box — holds its content inside its own
    // box: the content is painted over that background whether or not the
    // content's own rectangle reaches that far, because scrolling moves the
    // content and not the background. Past the clip, the content's position
    // stops mattering and the clip's own box takes over.
    const clips = style.overflowX !== "visible" || style.overflowY !== "visible";
    const behind = clips || box.width === 0 || box.height === 0 || rectIntersects(rect, box);
    const o = parseFloat(style.opacity);
    const opacity = Number.isNaN(o) ? 1 : o;
    chain.push({ fills: own && own.a > 0 && behind ? [own] : [], opacity });
    // An ancestor's opaque fill with no opacity of its own ends the walk:
    // nothing under it can change what the reader sees. The element's own
    // fill does not end it — the element may still be inside a group, and a
    // group dims everything it holds, the element's own fill included.
    if (!first && own && own.a >= 1 && opacity >= 1 && behind) break;
    first = false;
    if (clips) rect = box;
    node = node.parentElement;
  }
  return chain;
}

/**
 * The effective background of an element: every background colour between it
 * and the page, composited the way the browser composites them.
 *
 * A translucent fill over a translucent container is a colour that neither
 * token names on its own, so the walk is the only way to know what the reader
 * sees — and an element with opacity is a group, so what the reader sees
 * under it is the group's buffer painted onto the page rather than the fill
 * at full strength.
 */
export function effectiveBackground(el) {
  return perceive(paintChain(el), TRANSPARENT, canvasColor()).surface;
}

// --- what to measure ---------------------------------------------------------

/**
 * The shapes whose colour carries the meaning on their own.
 *
 * Only shapes with no label of their own belong here. A badge, a step icon
 * and a pagination link carry their meaning in the text inside them, and that
 * text is measured as text; measuring their fill a second time, against the
 * page, would ask a question nobody asked.
 */
const GRAPHICS = [
  ".um-timeline__node",
  ".um-rate__active",
  ".um-rate__icon",
  ".um-progress__bar",
  ".um-loading__spinner",
];

/**
 * A disabled control is exempt from the contrast rules; the library still
 * paints it, and holds it to a bar of its own.
 *
 * The disabled control is often a *sibling* of the text rather than its
 * ancestor — the label of a disabled checkbox sits next to the input, not
 * inside it — so the walk has to reach the component root and ask whether
 * that root holds a disabled control.
 *
 * What counts is the *state*, not the picture: a class that paints a dimmed
 * day is not a disabled day until the markup says so. A component that dims a
 * control without saying `aria-disabled` has not declared a disabled state,
 * it has drawn one, and the reader is no better off than before — so the
 * probe holds it to the bar of ordinary text and reports it. That is the
 * point of the instrument: a dimmed picture and a dimmed state are not the
 * same thing, and only one of them can be announced.
 */
function isDisabled(el) {
  let node = el;
  while (node && node.nodeType === 1) {
    if (node.disabled) return true;
    if (node.getAttribute && node.getAttribute("aria-disabled") === "true") return true;
    if (node.classList) {
      for (const cls of node.classList) {
        if (/^um-[a-z0-9-]+$/.test(cls) && node.querySelector(":disabled")) return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function isHidden(el) {
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return true;
  if (parseFloat(style.opacity) === 0) return true;
  const rect = el.getBoundingClientRect();
  return rect.width === 0 && rect.height === 0;
}

function ownText(el) {
  let out = "";
  for (const node of el.childNodes) {
    if (node.nodeType === 3) out += node.textContent;
  }
  return out.trim();
}

/**
 * The colour stops of a gradient.
 *
 * A shape is not always painted with a background colour. The ring of a
 * progress is a sweep of the tone across a circle, and that is an image: it
 * has no background colour to read, only the stops it is made of.
 */
function gradientStops(image) {
  if (!image || image === "none") return [];
  if (!/gradient\(/i.test(image)) return [];
  const out = [];
  for (const m of image.matchAll(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g)) {
    const c = parse(m[0]);
    if (c) out.push(c);
  }
  return out;
}

/**
 * The colour a surface is painted in.
 *
 * A surface is usually painted with a background colour. Sometimes it is
 * painted with a gradient instead: the groove of a progress ring is a band
 * with a hole in the middle, and the hole is painted as a hole rather than
 * cut out with a mask — a mask cuts out everything the element paints, and
 * the ring's own word is painted inside it.
 *
 * So a gradient surface has no background colour to read, and the probe has
 * to read its stops instead. The first stop that is not transparent is the
 * colour of the surface: a gradient that starts with a hole starts with a
 * transparent stop, and the band behind it is the surface.
 */
function surfaceColour(style) {
  const c = parse(style.backgroundColor);
  if (c && c.a > 0) return c;
  for (const stop of gradientStops(style.backgroundImage)) {
    if (stop.a > 0) return stop;
  }
  return c;
}

/**
 * Every colour a shape is painted in.
 *
 * Three places, because the library paints shapes in three ways. The
 * background colour is the ordinary one. The gradient's stops are a shape
 * drawn as an image — the ring of a progress. And the element's own
 * pseudo-elements are a shape the element paints for itself: the ring's band
 * is cut out with a mask, and a masked element takes its children with it,
 * so the sweep is drawn by the bar's ::before rather than by the bar.
 *
 * The stops of a gradient are several colours at once, and not all of them
 * carry the meaning — the stripes of a striped fill are the track's own
 * colour, laid over the tone. The caller keeps the one that reads best
 * against the surface behind, which is the one that has to be seen.
 */
function shapeColours(el, style) {
  const out = [];
  const push = (c) => {
    if (c && c.a > 0) out.push(c);
  };
  push(parse(style.backgroundColor));
  for (const c of gradientStops(style.backgroundImage)) push(c);
  for (const pseudo of ["::before", "::after"]) {
    const ps = getComputedStyle(el, pseudo);
    if (!ps) continue;
    push(parse(ps.backgroundColor));
    for (const c of gradientStops(ps.backgroundImage)) push(c);
  }
  return out;
}
