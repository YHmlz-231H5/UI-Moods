#!/usr/bin/env node
// ui-moods · the contrast the reader actually gets.
//
//   node tools/pixel-contrast-audit.mjs              # the app screens
//   node tools/pixel-contrast-audit.mjs --moods      # the 32 specimens
//   node tools/pixel-contrast-audit.mjs --site       # the site and its pages
//   node tools/pixel-contrast-audit.mjs --all
//   node tools/pixel-contrast-audit.mjs --only commerce/home
//   node tools/pixel-contrast-audit.mjs --save <dir> # keep the photographs
//
// The model-based probe (tools/audit-contrast.mjs) reads the cascade: it
// walks an element's ancestors, collects their fills and their opacities, and
// divides the text's colour by the surface it lands on. That is right for
// every surface the library paints itself — and blind to one thing: a
// sibling.
//
// An absolutely positioned picture drawn over the panel — a banner's art, a
// washed overlay, a floating badge — is not in the text's ancestor chain, so
// the model never sees it. The contrast it reports is the contrast of the
// text on the bare panel, not on what is really under the words.
//
// So this instrument asks the camera. It photographs every page twice: once
// as it is, and once with every word made transparent. The difference
// between the two pictures is the ink — the pixels the words themselves
// painted. Everything the ink stands on is a pixel that is the same in both
// pictures, and those are the pixels this instrument measures against.
//
// Only the surface immediately around the ink counts. A word's line box is
// usually bigger than the word, and the corners of it can stand on a
// background the word never touches; and the rim of a rounded shape is the
// shape's colour blended with what is behind it, which is a picture of a
// seam rather than a surface. So the pixels that count are the ones that
// touch the ink, and the ones that stand on a flat colour.
//
// The bar is WCAG AA: 4.5 to 1 for body text, 3 to 1 for large text. A piece
// of text that fails is a defect the reader runs into, whatever the cascade
// says.
//
// The exit code is the verdict: 0 when every text passes, 1 when one does
// not, 2 when the run itself could not happen.

import {
  mkdtempSync,
  readdirSync,
  rmSync,
  existsSync,
  writeFileSync,
  mkdirSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng } from "./lib/png.mjs";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  pixelAt,
  sendWithRetry,
  startServer,
  waitForServer,
} from "./lib/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const saveDir = args.includes("--save") ? args[args.indexOf("--save") + 1] : null;
if (saveDir) mkdirSync(saveDir, { recursive: true });

/** The pages to look at. */
function pages() {
  const out = [];
  // One page of the repository, named on the command line: a page that is
  // not a specimen, a screen or a component page — a report, a draft.
  const url = args.includes("--url") ? args[args.indexOf("--url") + 1] : null;
  if (url) return [{ id: url, url, kind: "page" }];
  const wantApps = flag("--all") || (!flag("--moods") && !flag("--site"));
  const wantMoods = flag("--all") || flag("--moods");
  const wantSite = flag("--all") || flag("--site");

  if (wantApps) {
    for (const app of readdirSync(join(root, "apps")).sort()) {
      const dir = join(root, "apps", app, "screens");
      if (!existsSync(dir)) continue;
      for (const file of readdirSync(dir).sort()) {
        if (!file.endsWith(".html")) continue;
        const id = `${app}/${file.replace(/\.html$/, "")}`;
        out.push({ id, url: `/apps/${app}/screens/${file}`, kind: "app" });
      }
    }
  }
  if (wantMoods) {
    for (const mood of readdirSync(join(root, "moods")).sort()) {
      const file = join(root, "moods", mood, "specimen.html");
      if (!existsSync(file)) continue;
      out.push({ id: `moods/${mood}`, url: `/moods/${mood}/specimen.html`, kind: "mood" });
    }
  }
  if (wantSite) {
    const site = join(root, "site");
    for (const file of readdirSync(site).sort()) {
      if (!file.endsWith(".html")) continue;
      out.push({ id: `site/${file.replace(/\.html$/, "")}`, url: `/site/${file}`, kind: "site" });
    }
    const comp = join(site, "component");
    if (existsSync(comp)) {
      for (const file of readdirSync(comp).sort()) {
        if (!file.endsWith(".html")) continue;
        out.push({
          id: `site/component/${file.replace(/\.html$/, "")}`,
          url: `/site/component/${file}`,
          kind: "site",
        });
      }
    }
  }
  return only ? out.filter((p) => p.id === only || p.id.endsWith(`/${only}`)) : out;
}

// --- the page's own words, and where they stand ---------------------------

const COLLECT = `(() => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el) continue;
    const style = getComputedStyle(el);
    if (style.visibility === "hidden" || style.display === "none") continue;
    if (parseFloat(style.opacity) === 0) continue;
    const color = style.color;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()]
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height }));
    if (!rects.length) continue;
    out.push({
      tag: el.tagName.toLowerCase(),
      cls: typeof el.className === "string" ? el.className : "",
      text: node.nodeValue.trim().slice(0, 48),
      color,
      size: parseFloat(style.fontSize),
      weight: parseInt(style.fontWeight, 10) || 400,
      rects,
      decorative: el.closest("[aria-hidden='true']") ? true : false,
      // A label belongs to the control it names, so a label inside a label
      // that wraps a disabled control is part of that inactive component
      // too — and an inactive component is exempt by WCAG's own rule.
      disabled:
        !!el.closest("[disabled], [aria-disabled='true']") ||
        !!el.closest("label")?.querySelector("[disabled], [aria-disabled='true']"),
    });
  }
  return JSON.stringify(out);
})()`;

// Mark the words before they are taken off, so the rule knows which elements
// to reach for.
const MARK_TEXT = `(() => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el) continue;
    el.setAttribute("data-um-text", "1");
  }
  return "ok";
})()`;

// The words are taken off, and only the words: the surfaces stay exactly as
// they were painted, so the picture underneath them is still there to be read.
//
// `fill` is in there as well as `color`, because a word drawn inside an SVG —
// a label on a map — is painted with a fill, and a fill does not follow the
// text's colour.
const HIDE_TEXT = `(() => {
  const s = document.createElement("style");
  s.id = "um-pixel-contrast";
  s.textContent = "[data-um-text] { color: transparent !important; fill: transparent !important; text-shadow: none !important; }";
  document.head.appendChild(s);
  for (const el of document.querySelectorAll("[data-um-text]")) {
    el.style.setProperty("color", "transparent", "important");
    el.style.setProperty("fill", "transparent", "important");
    el.style.setProperty("text-shadow", "none", "important");
  }
  return "ok";
})()`;

// The screen's own scrollers are opened up, so one photograph holds the whole
// screen instead of the part of it that happens to be in view.
const UNSCROLL = `(() => {
  const s = document.createElement("style");
  s.id = "um-unscroll";
  s.textContent = ".app-frame, .app-body { height: auto !important; overflow: visible !important; } * { scroll-behavior: auto !important; }";
  document.head.appendChild(s);
  return String(document.body.scrollHeight);
})()`;

// --- the maths -------------------------------------------------------------

/** The relative luminance of a colour. */
function luminance(c) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

/** The contrast ratio between two colours. */
function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** A CSS colour as numbers. */
function parseColor(value) {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const parts = m[1].split(",").map((n) => parseFloat(n));
  if (parts.length > 3 && parts[3] === 0) return null;
  return { r: parts[0], g: parts[1], b: parts[2] };
}

/** The bar WCAG AA sets for a piece of text. */
function threshold(size, weight, decorative) {
  // A decorative mark is a graphic, not a sentence: WCAG's bar for a graphic
  // is 3 to 1. Text that carries no meaning for a reader to miss — a
  // watermark, a glyph in a disc — is judged as the shape it is.
  if (decorative) return 3;
  const large = size >= 24 || (size >= 18.66 && weight >= 700);
  return large ? 3 : 4.5;
}

const hex = (c) =>
  "#" +
  [c.r, c.g, c.b]
    .map((v) => Math.round(v).toString(16).padStart(2, "0"))
    .join("");

/**
 * How far two pictures may differ and still be the same colour.
 *
 * Zero. The two photographs are of the same page, and the only thing that
 * changed between them is the words — so a single channel differing by one
 * unit is the word's own edge, not a different colour.
 *
 * This matters more than it looks. A glyph's edge is a ramp between the
 * word's colour and the colour under it, and a pixel a few per cent along
 * that ramp is nearly the colour under it. Read as "the same", such a pixel
 * was taken for the surface — and it is a fraction darker than the real
 * surface, so the word looked a shade worse than it was. A caption on a dark
 * card measured 4.34:1 that way; on the card's own colour it is 4.55:1.
 * The reader sees the card's colour.
 */
const SAME = 0;

/**
 * The surface a word stands on.
 *
 * The ink is the pixels the two pictures disagree on — the word's own
 * footprint. The surface is the pixels around that footprint that both
 * pictures agree on: the colour the word is really written on. A pixel that
 * touches the ink and stands on a flat colour is a surface; a pixel on the
 * rim of a rounded shape is a seam, and a seam is not a surface.
 *
 * @param {object} ink  the picture with the words
 * @param {object} bare  the picture without them
 * @returns {{r:number,g:number,b:number}[]} the pixels around the ink
 */
function surfacesUnder(ink, bare, rect) {
  const out = new Map();
  const x0 = Math.max(0, Math.floor(rect.x));
  const y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(ink.width - 1, Math.ceil(rect.x + rect.w));
  const y1 = Math.min(ink.height - 1, Math.ceil(rect.y + rect.h));
  const isInk = (x, y) => {
    const a = pixelAt(ink, x, y);
    const b = pixelAt(bare, x, y);
    return (
      Math.abs(a.r - b.r) > SAME || Math.abs(a.g - b.g) > SAME || Math.abs(a.b - b.b) > SAME
    );
  };
  const isFlat = (x, y) => {
    const p = pixelAt(bare, x, y);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const q = pixelAt(bare, x + dx, y + dy);
      if (Math.abs(q.r - p.r) > 12 || Math.abs(q.g - p.g) > 12 || Math.abs(q.b - p.b) > 12) {
        return false;
      }
    }
    return true;
  };

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!isInk(x, y)) continue;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 1 || ny < 1 || nx >= bare.width - 1 || ny >= bare.height - 1) continue;
          if (isInk(nx, ny)) continue;
          if (!isFlat(nx, ny)) continue;
          out.set(`${nx},${ny}`, { ...pixelAt(bare, nx, ny), x: nx, y: ny });
        }
      }
    }
  }
  return [...out.values()];
}

/**
 * The surfaces a word really stands on.
 *
 * The pixels around the ink are not one surface. They are the surface the word
 * stands on, plus whatever else happens to be near it: the edge of a glow
 * behind the card, the tail of a decoration, a stray antialiasing fringe.
 * Those are pixels of something else that happens to touch the word, and a
 * reader does not read a word against the edge of a decoration.
 *
 * So the pixels are gathered into groups of near-identical colour, and a group
 * counts as a surface when it holds a real share of the pixels. The largest
 * group is the surface the word stands on. Another group counts as well when it
 * holds a fifth of what the largest one holds — that is a word standing on two
 * surfaces, which is a real thing to catch: half a title over a picture and
 * half over a panel. A handful of pixels is not a second surface.
 *
 * Each group is read as its own most common colour, because the group holds a
 * little of the thing next to it: the pixels of a glow that touch the surface
 * are already the surface's, a shade away.
 *
 * @param {{r:number,g:number,b:number,x:number,y:number}[]} pixels
 * @returns {{colour:{r:number,g:number,b:number}, pixels:number, x:number, y:number}[]}
 */
function groupSurfaces(pixels) {
  const TOLERANCE = 10;
  const groups = [];
  for (const p of pixels) {
    let hit = null;
    for (const g of groups) {
      if (
        Math.abs(g.r - p.r) <= TOLERANCE &&
        Math.abs(g.g - p.g) <= TOLERANCE &&
        Math.abs(g.b - p.b) <= TOLERANCE
      ) {
        hit = g;
        break;
      }
    }
    if (!hit) {
      hit = { r: p.r, g: p.g, b: p.b, pixels: 0, colours: new Map() };
      groups.push(hit);
    }
    hit.pixels++;
    const key = `${p.r},${p.g},${p.b}`;
    const seen = hit.colours.get(key);
    if (seen) seen.count++;
    else hit.colours.set(key, { count: 1, r: p.r, g: p.g, b: p.b, x: p.x, y: p.y });
  }
  if (!groups.length) return [];
  const largest = Math.max(...groups.map((g) => g.pixels));
  return groups
    .filter((g) => g.pixels * 5 >= largest)
    .map((g) => {
      let best = null;
      for (const c of g.colours.values()) if (!best || c.count > best.count) best = c;
      return { colour: { r: best.r, g: best.g, b: best.b }, pixels: g.pixels, x: best.x, y: best.y };
    });
}

// --- the run ---------------------------------------------------------------

/**
 * Does an element carry one of the accepted selectors?
 *
 * The accepted findings are the same ones the axe audit accepts: the same
 * rule, the same elements, the same reasons — so both audits read one file.
 */
function matches(className, selector) {
  const classes = String(className ?? "").split(/\s+/).filter(Boolean);
  return selector
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("."))
    .some((s) => classes.includes(s.slice(1)));
}

const allowlistPath = join(root, "schemas", "a11y-allowlist.json");
const allowlist = existsSync(allowlistPath)
  ? JSON.parse(readFileSync(allowlistPath, "utf8").replace(/^\uFEFF/, "")).entries.map((entry) => ({
      ...entry,
      hits: 0,
    }))
  : [];

const list = pages();
if (!list.length) {
  console.error("pixel-contrast-audit: no pages found");
  process.exit(2);
}

const chrome = findChrome(process.env.CHROME_PATH);
if (!chrome) {
  console.error("pixel-contrast-audit: no Chrome or Edge found. Set CHROME_PATH to a browser.");
  process.exit(2);
}

const port = await freePort();
const server = startServer(port);
const profileDir = mkdtempSync(join(tmpdir(), "um-pixel-contrast-"));
let client = null;
let browser = null;

const cleanup = () => {
  try {
    client?.close();
  } catch {}
  try {
    browser?.child.kill();
  } catch {}
  try {
    server.kill();
  } catch {}
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
};

let checked = 0;
let failed = 0;
const failures = [];
const measured = [];
const exempt = { inactive: 0, accepted: 0 };
let worst = { ratio: 99 };
let lastInk = null;
let lastBare = null;

try {
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(`${base}/index.html`);
  const launched = await launchBrowser(chrome, "about:blank", profileDir);
  browser = launched;
  client = await connect(launched.browserWs);
  const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
  await client.send("Page.enable", {}, sessionId);
  await client.send("Runtime.enable", {}, sessionId);

  for (const page of list) {
    await client.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1000, height: 1200, deviceScaleFactor: 1, mobile: false },
      sessionId,
    );
    await sendWithRetry(client, "Page.navigate", { url: `${base}${page.url}` }, sessionId);
    await new Promise((r) => setTimeout(r, 500));

    // open the scrollers, then make the window tall enough to hold the page
    const height = await client.send(
      "Runtime.evaluate",
      { expression: UNSCROLL, returnByValue: true },
      sessionId,
    );
    const docHeight = Math.min(9000, Math.max(600, Number(height.result?.value) + 80));
    await client.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1000, height: docHeight, deviceScaleFactor: 1, mobile: false },
      sessionId,
    );
    await new Promise((r) => setTimeout(r, 250));

    const collected = await client.send(
      "Runtime.evaluate",
      { expression: COLLECT, returnByValue: true },
      sessionId,
    );
    if (collected.exceptionDetails) {
      throw new Error(
        `the page could not be read: ${collected.exceptionDetails.exception?.description ?? collected.exceptionDetails.text}`,
      );
    }
    const items = JSON.parse(collected.result?.value ?? "[]");
    if (!items.length) continue;

    // the first photograph: the page as it is
    const withText = await client.send("Page.captureScreenshot", { format: "png" }, sessionId);
    const ink = decodePng(Buffer.from(withText.data, "base64"));

    // the second: the same page with the words taken off
    await client.send("Runtime.evaluate", { expression: MARK_TEXT, returnByValue: true }, sessionId);
    await client.send("Runtime.evaluate", { expression: HIDE_TEXT, returnByValue: true }, sessionId);
    await new Promise((r) => setTimeout(r, 200));
    const withoutText = await client.send("Page.captureScreenshot", { format: "png" }, sessionId);
    const bare = decodePng(Buffer.from(withoutText.data, "base64"));
    lastInk = ink;
    lastBare = bare;

    if (saveDir) {
      writeFileSync(
        join(saveDir, page.id.replace(/[\\/]/g, "--") + ".png"),
        Buffer.from(withoutText.data, "base64"),
      );
    }

    for (const item of items) {
      const fg = parseColor(item.color);
      if (!fg) continue;
      // WCAG exempts an inactive control: a button nobody can press does not
      // have to be readable, because there is nothing to read it with.
      if (item.disabled) {
        exempt.inactive++;
        continue;
      }
      const allowed = allowlist.find((entry) =>
        entry.selectors.some((selector) => matches(item.cls, selector)),
      );
      if (allowed) {
        allowed.hits++;
        exempt.accepted++;
        continue;
      }
      const bar = threshold(item.size, item.weight, item.decorative);
      let min = 99;
      let worstPixel = null;
      let surfaces = 0;
      for (const rect of item.rects) {
        for (const surface of groupSurfaces(surfacesUnder(ink, bare, rect))) {
          surfaces++;
          const cr = ratio(fg, surface.colour);
          if (cr < min) {
            min = cr;
            worstPixel = surface;
          }
        }
      }
      if (min === 99) continue;
      checked++;
      measured.push({
        page: page.id,
        cls: item.cls,
        text: item.text,
        color: item.color,
        bg: worstPixel ? hex(worstPixel.colour) : null,
        ratio: Number(min.toFixed(2)),
        bar,
      });
      if (min < worst.ratio) worst = { ratio: min, page: page.id, item };
      if (min < bar) {
        failed++;
        failures.push({
          page: page.id,
          text: item.text,
          cls: item.cls,
          fg: item.color,
          bg: hex(worstPixel.colour),
          worstAt: worstPixel ? `${worstPixel.x},${worstPixel.y}` : null,
          ratio: min,
          bar,
          size: item.size,
          weight: item.weight,
          surfaces,
          rects: item.rects,
          decorative: item.decorative,
          disabled: item.disabled,
        });
      }
    }
  }

  if (flag("--json")) {
    process.stdout.write(JSON.stringify(measured, null, 2) + "\n");
    cleanup();
    process.exit(failed ? 1 : 0);
  }
  console.log(`pixel-contrast-audit · ${list.length} pages · the browser's own pixels`);
  console.log(
    `  ${checked} pieces of text measured, ${failed} below the bar ` +
      `(${exempt.inactive} on inactive controls, ${exempt.accepted} accepted by the allowlist)`,
  );
  for (const f of failures) {
    console.log(
      `  ${f.ratio.toFixed(2)}:1 (bar ${f.bar}) ${f.page} · ` +
        `${f.cls ? `.${f.cls.split(/\s+/).join(".")}` : "(no class)"} "${f.text}" ` +
        `${f.fg} on ${f.bg}${f.decorative ? " [decorative]" : ""}` +
        ` (${f.surfaces} surface pixels, at ${f.rects.map((r) => `${Math.round(r.x)},${Math.round(r.y)}`).join(" ")})`,
    );
  }
  if (allowlist.length) {
    console.log("accepted findings (schemas/a11y-allowlist.json):");
    for (const entry of allowlist) {
      console.log(
        `  ${entry.hits} × ${entry.selectors.join(", ")}` +
          (entry.hits ? "" : "   ← stale: nothing matches this any more"),
      );
    }
  }
  if (worst.page) {
    console.log(
      `  worst: ${worst.ratio.toFixed(2)}:1 at ${worst.page} · ` +
        `"${worst.item.text}" (${worst.item.size}px/${worst.item.weight})`,
    );
  }
  if (flag("--debug") && failures.length) {
    const f = failures[0];
    const rect = f.rects[0];
    console.log(`  debug: ${f.text} at ${Math.round(rect.x)},${Math.round(rect.y)}`);
    console.log(`    the worst surface is at ${f.worstAt} and is ${f.bg}`);
    for (let x = Math.round(rect.x); x < rect.x + Math.min(rect.w, 60); x += 6) {
      const y = Math.round(rect.y + rect.h / 2);
      const a = pixelAt(lastInk, x, y);
      const b = pixelAt(lastBare, x, y);
      console.log(
        `    x=${x} ink=rgb(${a.r},${a.g},${a.b}) bare=rgb(${b.r},${b.g},${b.b})`,
      );
    }
  }
  cleanup();
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.error(`pixel-contrast-audit: ${e?.message ?? e}`);
  if (e?.stack) console.error(e.stack);
  cleanup();
  process.exit(2);
}
