// ui-moods · the style audit.
//
// Two questions the other probes do not ask.
//
// 1. Does a mood paint the typeface it declares?
//    The library ships no font files and forbids a CDN, so every
//    `typography.family` is a name the machine may or may not have. The
//    reading comes from the browser — `CSS.getPlatformFontsForNode` asks
//    which platform font painted a node.
//
//    The *computed* font-family is not evidence. Chromium reports an
//    unmatched family as the machine's default CJK face: on a clean
//    Windows machine `font-family: "Definitely Not A Real Font 12345,
//    monospace"` computes to `"Noto Sans SC"`, exactly as a real
//    declaration does. A reading taken from the computed value cannot tell
//    "found" from "not found", and an earlier version of this audit counted
//    one mood as a hit on that basis.
//
// 2. Is the text inside an SVG readable?
//    The HTML probes walk text nodes. A `<text>` inside an `<svg>` is a
//    different thing, and the mood probe never looked at one: the chart
//    section's 10-pixel axis label painted with the `muted` tint in twenty
//    of the thirty-two moods, the worst of them at 2.63:1.

import { existsSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  connect,
  findChrome,
  freePort,
  launchBrowser,
  waitForServer,
} from "./browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Every text node inside a drawing, with the token it paints and its ratio. */
const SVG_PROBE = `(() => {
  function parse(c) {
    const m = c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(",").map((x) => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function over(fg, bg) {
    const a = fg.a;
    return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
  }
  function lum(c) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(a, b) {
    const l1 = lum(a), l2 = lum(b);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }
  const root = getComputedStyle(document.documentElement);
  const tokens = {};
  for (const n of ["--mood-colors-muted", "--mood-colors-text-secondary", "--mood-colors-text-strong"]) {
    const raw = root.getPropertyValue(n).trim();
    if (!raw) continue;
    const probe = document.createElement("span");
    probe.style.color = raw;
    document.body.appendChild(probe);
    tokens[n.replace("--mood-colors-", "")] = parse(getComputedStyle(probe).color);
    probe.remove();
  }
  const out = [];
  for (const t of document.querySelectorAll("svg text")) {
    const cs = getComputedStyle(t);
    const fg = parse(cs.fill);
    if (!fg) continue;
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    let node = t.parentElement;
    const stack = [];
    while (node) {
      const s2 = getComputedStyle(node);
      const c = parse(s2.backgroundColor);
      if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; }
      node = node.parentElement;
    }
    for (let i = stack.length - 1; i >= 0; i--) bg = over(stack[i], bg);
    const r = ratio(fg.a < 1 ? over(fg, bg) : fg, bg);
    let which = "other";
    for (const [name, pv] of Object.entries(tokens)) {
      if (pv && Math.abs(pv.r - fg.r) < 1.5 && Math.abs(pv.g - fg.g) < 1.5 && Math.abs(pv.b - fg.b) < 1.5) {
        which = name;
        break;
      }
    }
    out.push({
      text: t.textContent.trim().slice(0, 24),
      size: parseFloat(cs.fontSize),
      token: which,
      ratio: Math.round(r * 100) / 100,
    });
  }
  return out;
})()`;

/**
 * Measure every mood: the typeface it painted, and the text inside its
 * drawings.
 *
 * @returns {Promise<{rows: Array, errors: Array, honored: number}>}
 */
/**
 * Does the face the browser painted count as the face the mood declared?
 *
 * The browser reports the name of the file it painted, and that name is the
 * font's own name, not the name the CSS asked for: the file of M PLUS Rounded
 * 1c is called "Rounded Mplus 1c", and a variable face reports the weight it
 * happened to instantiate — "Newsreader 16pt 16pt", "Outfit Thin", "Klee One
 * SemiBold". Comparing the two strings as they are calls a lot of the hits
 * misses.
 *
 * So the comparison drops the style and size words the browser appends, and
 * then asks whether the words that are left are the same words.
 */
const STYLE_WORDS = new Set([
  "light", "thin", "extralight", "ultralight", "regular", "book", "normal",
  "medium", "semibold", "demibold", "bold", "extrabold", "ultrabold", "black",
  "heavy", "italic", "oblique", "roman", "condensed", "expanded",
]);

/** The words of a font name, without the style and size words. */
function nameWords(name) {
  const words = [];
  for (const raw of name.toLowerCase().split(/[^a-z0-9]+/)) {
    if (!raw) continue;
    if (STYLE_WORDS.has(raw)) continue;
    if (/^\d+(pt)?$/.test(raw)) continue;
    // "Mplus" is the one word the font file spells without the space.
    if (raw === "mplus") words.push("m", "plus");
    else words.push(raw);
  }
  return new Set(words);
}

/** True when the painted face is the declared face, name differences aside. */
export function familyMatches(painted, declared) {
  const a = nameWords(String(painted).replace(/["']/g, ""));
  const b = nameWords(String(declared).replace(/["']/g, ""));
  if (!a.size || !b.size) return false;
  if ([...b].every((w) => a.has(w))) return true;
  return [...a].every((w) => b.has(w));
}

export async function checkStyle() {
  const browser = findChrome();
  if (!browser) return { rows: [], errors: [], honored: 0, skipped: true };

  const index = JSON.parse(readFileSync(join(root, "moods.json"), "utf8"));
  const port = await freePort();
  const { startServer } = await import("./browser.mjs");
  const server = startServer(port);
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(`${base}/moods.json`);

  const profileDir = mkdtempSync(join(tmpdir(), "um-style-"));
  const { child, browserWs } = await launchBrowser(browser, "about:blank", profileDir);
  const client = await connect(browserWs);
  const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params = {}) => client.send(method, params, sessionId);

  await send("Page.enable", {});
  await send("Runtime.enable", {});
  await send("DOM.enable", {});
  await send("CSS.enable", {});

  /** The typeface the browser actually painted for a selector. */
  async function paintedFont(selector) {
    await send("Runtime.evaluate", {
      expression: `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        el.setAttribute("data-um-style-probe", "1");
        return true;
      })()`,
    });
    const doc = await send("DOM.getDocument", { depth: -1 });
    const node = await send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "[data-um-style-probe]" });
    if (!node?.nodeId) return [];
    try {
      const fonts = await send("CSS.getPlatformFontsForNode", { nodeId: node.nodeId });
      return [...new Set((fonts.fonts ?? []).map((f) => f.familyName))];
    } catch {
      return [];
    }
  }

  const rows = [];
  // The families the repository ships. A mood that declares one of them is
  // asking for a face the library has in its own hands.
  const manifestPath = join(root, "fonts", "manifest.json");
  const shippedFamilies = new Set(
    existsSync(manifestPath)
      ? (JSON.parse(readFileSync(manifestPath, "utf8")).families ?? []).map((f) => f.family)
      : [],
  );
  for (const mood of index.moods) {
    const tokens = JSON.parse(
      readFileSync(join(root, "moods", mood.id, "tokens.json"), "utf8").replace(/^\uFEFF/, ""),
    );
    const declared = (tokens.typography?.family ?? "").split(",")[0].replace(/['"]/g, "").trim();

    await send("Page.navigate", { url: `${base}/moods/${mood.id}/specimen.html` });
    await new Promise((r) => setTimeout(r, 900));

    const painted = await paintedFont("h1");
    const { result } = await send("Runtime.evaluate", { expression: SVG_PROBE, returnByValue: true });
    const texts = result?.value ?? [];
    const worst = texts.reduce((a, b) => (!a || b.ratio < a.ratio ? b : a), null);

    rows.push({
      id: mood.id,
      declared,
      shipped: shippedFamilies.has(declared),
      painted,
      honored: painted.some((p) => familyMatches(p, declared)),
      svgCount: texts.length,
      svgWorst: worst,
      svgTexts: texts,
    });
  }

  const errors = [];
  const fontErrors = [];
  for (const r of rows) {
    for (const t of r.svgTexts) {
      if (t.ratio < 4.5) {
        errors.push(
          `moods/${r.id}: "${t.text}" at ${t.size}px is ${t.ratio}:1 on the ${t.token} token`,
        );
      }
    }
    // A face the repository ships, that the browser still did not paint.
    //
    // This is the gate that catches the quiet failures: a family name that
    // CSS cannot read unquoted (`Source Sans 3` is not a valid family name),
    // a stylesheet that was not linked, a file that did not load. The mood
    // still looks fine on the machine that has the face installed, and looks
    // wrong everywhere else — so the only honest place to catch it is here,
    // against the file the library actually ships.
    if (r.shipped && !r.honored) {
      fontErrors.push(
        `moods/${r.id}: 声明的 ${r.declared} 已经在 fonts/ 里自托管，但浏览器没有画它（实绘 ${r.painted.join("/") || "无"}）`,
      );
    }
  }

  client.close();
  child.kill();
  server.kill();
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}

  return {
    rows,
    errors,
    fontErrors,
    honored: rows.filter((r) => r.honored).length,
  };
}
