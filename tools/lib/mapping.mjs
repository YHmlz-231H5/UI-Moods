// Shared tokens → CSS custom property mapping.
// Single source of truth for build-specimen and validate.
// Convention documented in docs/css-var-mapping.md §1–§3.

import { fadeUntil, flatten, flattenStack, mixUntil, toHex } from "./ramp.mjs";
import { parseColor } from "./state-colors.mjs";

export const MAPPED_GROUPS = [
  "colors",
  "typography",
  "radii",
  "borders",
  "effects",
  "shadows",
  "spacing",
  "motion",
];

// Fields inside mapped groups that are NOT injected into CSS.
export const SKIP_FIELDS = new Set(["weights", "panelOpacity"]);

// Optional-token fallback allowlist (docs/css-var-mapping.md §8).
// Only these vars may use a CSS fallback to skip declaration; validate errors
// on any other fallback usage (it could mask a missing required token).
export const FALLBACK_ALLOWED = new Set([
  "--mood-effects-glow",
  "--mood-effects-backdrop-filter",
  "--mood-colors-on-accent",
]);

export function kebabCase(value) {
  return value.replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase());
}

/**
 * The generic family keywords.
 *
 * These are not family names: `sans-serif` is a instruction to the browser,
 * not a request for a font called "sans-serif". Quoting one turns it into a
 * request for a font that does not exist, and the fallback chain stops
 * working — the page paints in whatever the browser's last resort is.
 */
const GENERIC_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "emoji",
  "fangsong",
  "-apple-system",
  "inherit",
  "initial",
  "unset",
  "revert",
]);

/**
 * A family list, written the way CSS can actually read it.
 *
 * A family name is a sequence of identifiers, and an identifier cannot start
 * with a digit — so `font-family: Source Sans 3, Inter, system-ui, sans-serif`
 * is not a valid declaration at all. The browser drops the whole rule, and
 * the page paints in whatever it painted in before. Measured on this
 * repository: the medical mood declared Source Sans 3 and painted Noto Sans
 * SC — the machine's default — for exactly this reason, while the other
 * thirty-one moods were fine because none of them had a digit in the name.
 *
 * Quoting every real family fixes it and changes nothing else. The generic
 * keywords stay unquoted, because quoting them would break the fallback.
 */
export function cssFamilyList(value) {
  return String(value)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      if (/^["'].*["']$/.test(part)) return part;
      if (GENERIC_FAMILIES.has(part.toLowerCase())) return part;
      return `"${part.replace(/["\\]/g, "\\$&")}"`;
    })
    .join(", ");
}

/** Is this token a family list? */
function isFamilyToken(group, key) {
  return group === "typography" && key === "family";
}

const REF_RE = /^\{([a-zA-Z][a-zA-Z0-9_]*)\.([a-zA-Z][a-zA-Z0-9_]*)\}$/;

/**
 * The semantic component layer nests freely, so it is flattened into one
 * variable per leaf:
 *
 *   components.badge.ok.bg → --mood-components-badge-ok-bg
 *
 * A leaf that points at another token keeps the reference, so the value stays
 * owned by the token it points at — `--mood-components-badge-ok-bg:
 * var(--mood-colors-ok)` — and a mood can retune it in one place.
 */
export function componentVars(tokens) {
  const out = [];
  const walk = (node, path) => {
    if (node === null || typeof node !== "object") {
      if (typeof node === "number") {
        out.push([path, String(node)]);
        return;
      }
      if (typeof node !== "string") return;
      const ref = REF_RE.exec(node);
      if (ref) {
        if (tokens[ref[1]]?.[ref[2]] === undefined) return;
        out.push([path, `var(--mood-${ref[1]}-${kebabCase(ref[2])})`]);
      } else {
        out.push([path, node]);
      }
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      walk(value, path ? `${path}-${kebabCase(key)}` : kebabCase(key));
    }
  };
  walk(tokens.components ?? {}, "components");
  return out;
}

/**
 * The surfaces the mood templates actually paint text on.
 *
 * The templates stack translucent fills: a card paints `surface` over the
 * page, and a control inside the card paints `surface` again. The colour the
 * reader sees is the *composite*, and no token names it — so a derived text
 * colour measured against the raw tokens can read on the page and still
 * vanish inside a card. In the four moods whose surfaces are translucent,
 * that is the difference between 4.39:1 and 3.66:1 on a column heading.
 *
 * Two layers is the depth the templates are allowed to reach, and the depth
 * the derived colours are measured against. A third layer would be a third
 * step of frosting, and one colour cannot serve it: the page and the third
 * layer are far enough apart in lightness that a colour clearing 4.5:1 on
 * both is white, and a caption that is brighter than the body text is not a
 * caption. The section container therefore paints a *flattened* surface — the
 * same colour the reader sees, in one layer — and the stack stops there.
 *
 * Each entry is one stack, flattened to a single opaque colour over the page.
 * For a mood whose surfaces are opaque the stacks collapse to two colours, so
 * the derivation does not move at all.
 *
 * @param {object} colors a mood's colours
 * @param {object} backdrop the page colour, parsed
 * @returns {string[]} the surfaces, as opaque hex colours
 */
function effectiveSurfaces(colors, backdrop) {
  const panel = colors.panel ? parseColor(colors.panel) : null;
  const surface = colors.surface ? parseColor(colors.surface) : null;
  const layers = [panel, surface].filter(Boolean);

  const out = [toHex(backdrop)];

  /** Composite a stack, top-most first, over the page. */
  const add = (stack) => {
    let acc = backdrop;
    for (let i = stack.length - 1; i >= 0; i--) acc = flatten(stack[i], acc);
    out.push(toHex(acc));
  };

  // Every combination of one and two layers.
  for (const a of layers) {
    add([a]);
    for (const b of layers) add([a, b]);
  }
  return [...new Set(out)];
}
/**
 * The colours the mood layer derives rather than declares.
 *
 * A mood owns a muted colour chosen for looks, and in twenty of the
 * thirty-two moods that colour is below 4.5:1 as text — it is a tint, not a
 * reading colour. The component layer already solves this in its own role
 * (`text-secondary`): it moves the muted colour toward the text colour just
 * far enough to read, and it leaves the mood alone. The app packs and the
 * specimens draw the mood's own tokens, so they need the same move under the
 * same rule.
 *
 * The name says what it is: `--mood-colors-text-secondary` is the muted
 * colour *as text*, not the muted colour.
 *
 * The same rule applies to the state colours used as text: a brand colour is
 * a fill — the accent of the brutal mood is a bright yellow, readable as a
 * badge and unreadable as a price — so the accent, ok, warn and danger
 * colours each get a companion derived for use as text.
 *
 * @param {object} tokens a mood's tokens
 * @returns {Array} the derived variables, as [name, value] pairs
 */
export function derivedVars(tokens) {
  const colors = tokens.colors ?? {};
  const bg = colors.bg;
  const muted = colors.muted;
  const text = colors.textStrong ?? colors.text;
  if (!bg || !muted || !text) return [];

  const backdrop = parseColor(bg);
  if (!backdrop) return [];

  // Every surface a derived text colour can land on. The margin is headroom
  // above the bar, the same one the component layer's `text-secondary` role
  // carries: a colour derived to sit exactly on 4.5:1 lands a hundredth under
  // it once the browser has composited a translucent fill with its own
  // rounding.
  const against = effectiveSurfaces(colors, backdrop);

  // The headroom the secondary colour carries is not a round number chosen for
  // comfort. It is the mood's own shadow, measured.
  //
  // A mood paints a shadow under every card, and the shoulder of that shadow
  // lands on the page beside the card — so a caption that sits next to a card
  // is not standing on the page colour, it is standing on the page colour with
  // the shadow's shoulder over it. In the luxury mood the shadow is a soft
  // `0 18px 50px rgba(20,20,15,0.06)` over a `#f6f4f0` page: at the caption's
  // distance the page reads `#f2f0ec`, and a caption derived to sit at 4.55:1
  // on the bare page was down to 4.42:1 where it actually stands.
  //
  // One and a half per cent of the page costs about a sixth of the ratio, so
  // the derived colour carries a fifth above the bar: enough for the shadow
  // the mood itself paints, and no more.
  const SECONDARY_TARGET = 4.7;

  const value = mixUntil(
    { base: muted, toward: text, against, target: SECONDARY_TARGET, mode: "atleast" },
    backdrop,
  );
  if (!value) return [];

  const out = [["--mood-colors-text-secondary", value]];

  for (const name of ["accent", "ok", "warn", "danger"]) {
    const base = colors[name];
    if (!base) continue;
    const textValue = mixUntil(
      { base, toward: text, against, target: 4.55, mode: "atleast" },
      backdrop,
    );
    if (textValue) out.push([`--mood-colors-${name}-text`, textValue]);
  }

  // The focus ring. A ring is a graphic, so WCAG's bar is 3:1 rather than the
  // 4.5:1 of text — but the raw accent is a bright yellow on the brutal
  // mood's light page, and a ring nobody can see is a control they are lost
  // in. The component layer derives the same move for its own `focus-ring`
  // role; the app packs' own controls need it under the same rule.
  if (colors.accent) {
    const ring = mixUntil(
      { base: colors.accent, toward: text, against, target: 3.05, mode: "atleast" },
      backdrop,
    );
    if (ring) out.push(["--mood-colors-focus", ring]);
  }

  // The flattened surface and the flattened panel. A translucent fill over the
  // page is a colour the reader sees but no token names, and a second
  // translucent fill over that is another one — so the stack under a card is
  // three layers deep in the frosted moods. A container that paints the
  // *flattened* colour shows the reader exactly the same pixels and stops the
  // stack at one layer.
  //
  // This is the component layer's `surface-panel` role, brought to the mood
  // layer: the library paints the flattened colour for the same reason.
  //
  // It is also what keeps a word readable where a decoration is painted
  // underneath it. The hero's accent glow is a radial gradient over the
  // visual, and a translucent card lets it through — so a secondary word on
  // that card was standing on the glow, not on the card, and nineteen of
  // them could not be read. Painting the card in one layer stops the glow
  // from reaching the word at all.
  //
  // A mood may declare a transparent surface — luxury does — and a
  // transparent layer contributes nothing, so the flattened colour of a
  // transparent surface is the page itself.
  const flattened = (raw) => {
    if (!raw) return null;
    // `flattenStack` returns the flattened colour as a hex, and it knows that
    // a transparent layer contributes nothing.
    const flat = flattenStack([raw], backdrop);
    return flat && flat.startsWith("#") ? flat : null;
  };
  const surfaceFlat = flattened(colors.surface);
  if (surfaceFlat) out.push(["--mood-colors-surface-flat", surfaceFlat]);
  const panelFlat = flattened(colors.panel);
  if (panelFlat) out.push(["--mood-colors-panel-flat", panelFlat]);

  // The label of a disabled control. The component layer has this role
  // (`text-disabled`), and the rule behind it is the same here: a disabled
  // control is not dimmed with `opacity`. Opacity is not a colour, so nothing
  // about it can be measured — and a label dropped to 40% falls below the
  // floor the rest of the library keeps, which is how a disabled label ends up
  // at 1.68:1 in one mood and nobody notices.
  //
  // So the label takes a colour instead: faded toward the control's own fill
  // as far as 2:1 allows, and moved away from it when fading cannot make it
  // read at all. The surfaces it has to hold on are the control's fill and
  // the page — a disabled button sits on the fill, a disabled tab on the page.
  if (surfaceFlat) {
    const disabled = fadeUntil(
      {
        base: value,
        toward: surfaceFlat,
        away: text,
        against: [surfaceFlat, toHex(backdrop)],
        target: 2,
      },
      backdrop,
    );
    if (disabled) out.push(["--mood-colors-text-disabled", disabled]);
  }

  return out;
}

/** Every `--mood-*` variable a mood is expected to declare. */
export function expectedVars(tokens) {
  const set = new Set();
  for (const group of MAPPED_GROUPS) {
    const obj = tokens[group];
    if (!obj || typeof obj !== "object") continue;
    for (const [key, value] of Object.entries(obj)) {
      if (SKIP_FIELDS.has(key)) continue;
      if (typeof value !== "string" && typeof value !== "number") continue;
      set.add(`--mood-${group}-${kebabCase(key)}`);
    }
  }
  for (const [name] of componentVars(tokens)) set.add(`--mood-${name}`);
  for (const [name] of derivedVars(tokens)) set.add(name);
  return set;
}

/**
 * The `:root` block of a mood artifact: one custom property per token.
 *
 * Shared by build-specimen and build-apps so the two can never drift.
 */
export function buildCssVars(tokens) {
  const lines = [];
  for (const group of MAPPED_GROUPS) {
    const obj = tokens[group];
    if (!obj || typeof obj !== "object") continue;
    for (const [key, value] of Object.entries(obj)) {
      if (SKIP_FIELDS.has(key)) continue;
      if (typeof value !== "string" && typeof value !== "number") continue;
      const out = isFamilyToken(group, key) ? cssFamilyList(value) : value;
      lines.push(`      --mood-${group}-${kebabCase(key)}: ${out};`);
    }
  }
  for (const [name, value] of componentVars(tokens)) {
    lines.push(`      --mood-${name}: ${value};`);
  }
  for (const [name, value] of derivedVars(tokens)) {
    lines.push(`      ${name}: ${value};`);
  }
  return lines.join("\n");
}
