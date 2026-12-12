#!/usr/bin/env node
// ui-moods validate — mood package checks (schema, references, token-only,
// contrast, magic numbers) plus app package checks.
//
// Semantics documented in docs/schema-checklist.md. The literal allowlist
// lives in schemas/allowlist.json so it can be reviewed in one place.
//
// `--no-browser` skips the two audits that paint pages in a real browser
// (the empty-part render and the style layer). Everything else — the
// registry, the schemas, the references, the contrast contract, the link
// graphs, the state layer — is plain Node and always runs. CI uses the flag
// because a runner without a browser cannot measure a picture; the browser
// audits stay in `npm run verify`, where they belong.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import yaml from "js-yaml";
import { expectedVars, FALLBACK_ALLOWED } from "./lib/mapping.mjs";
import { BLOCK_TYPES } from "./lib/blocks.mjs";
import { checkRenderedStates } from "./lib/render-check.mjs";
import { checkComponentLibrary, checkAppDirection } from "./lib/component-check.mjs";
import { checkTypes } from "./lib/typecheck.mjs";
import { checkVueComponents } from "./lib/vue-check.mjs";
import { checkPackage } from "./lib/package-check.mjs";
import { checkVModel } from "./lib/v-model-check.mjs";
import { checkEpApi } from "./lib/ep-api-check.mjs";
import { checkEpValues } from "./lib/ep-value-parity.mjs";
import { checkArco } from "./lib/arco-coverage.mjs";
import { checkOwned } from "./lib/library-owned.mjs";
import { checkDocLinks } from "./lib/doc-links.mjs";
import { checkPackageLinks } from "./lib/package-links.mjs";
import { checkPreviewLinks } from "./lib/preview-links.mjs";
import { checkAppMigration } from "./lib/app-migration.mjs";
import { checkOwnAudit } from "./lib/own-audit.mjs";
import { checkScrim } from "./lib/scrim-audit.mjs";
import { checkEmptyParts } from "./lib/empty-parts.mjs";
import { checkStyle } from "./lib/style-audit.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ajv = new Ajv({ strict: false, allErrors: true });

const tokensSchema = JSON.parse(readFileSync(join(root, "schemas", "tokens.schema.json"), "utf8"));
const checklistSchema = JSON.parse(readFileSync(join(root, "schemas", "checklist.schema.json"), "utf8"));
const allowlist = JSON.parse(readFileSync(join(root, "schemas", "allowlist.json"), "utf8"));
const validateTokensSchema = ajv.compile(tokensSchema);
const validateChecklistSchema = ajv.compile(checklistSchema);

// --- allowlists (schemas/allowlist.json) ---
const ALLOWED_FONT_SIZES = new Set(allowlist.fontSize.values);
const ALLOWED_LETTER_SPACING = new Set(allowlist.letterSpacing.values);
const ALLOWED_OPACITY = new Set(allowlist.opacity.values);
const ALLOWED_FONT_WEIGHT = new Set(allowlist.fontWeight.values);
const ALLOWED_RADIUS = new Set(allowlist.radius.exceptions);
const ALLOWED_PX = new Set(
  Object.values(allowlist.px.buckets).flat(),
);
const COLOR_KEYWORDS = new Set(["transparent", "currentColor", "inherit", "none"]);
const COMPONENT_KEYWORDS = new Set(["transparent", "none", "currentColor", "inherit", "0"]);

const REF_RE = /^\{([a-zA-Z][a-zA-Z0-9_]*)\.([a-zA-Z][a-zA-Z0-9_]*)\}$/;

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

function loadYaml(path) {
  return yaml.load(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

function resolvePath(obj, path) {
  let cur = obj;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

function resolveRef(tokens, ref) {
  const m = REF_RE.exec(ref);
  if (!m) return { ok: false, reason: `malformed reference "${ref}"` };
  const value = tokens[m[1]]?.[m[2]];
  if (value === undefined) return { ok: false, reason: `reference "${ref}" does not resolve` };
  return { ok: true, value };
}

function formatSchemaErrors(errors) {
  return (errors || [])
    .map((e) => `${e.instancePath || "/"}: ${e.message}`)
    .join("; ");
}

// --- token-only: components ---
function checkComponents(tokens, errors) {
  const comp = tokens.components;
  if (comp === undefined) return;
  const walk = (node, path) => {
    if (node === null || typeof node !== "object") {
      if (typeof node === "string") {
        if (node.startsWith("{") && node.endsWith("}")) {
          const r = resolveRef(tokens, node);
          if (!r.ok) errors.push(`${path}: ${r.reason}`);
        } else if (!COMPONENT_KEYWORDS.has(node)) {
          errors.push(`${path}: literal "${node}" not in component keyword whitelist`);
        }
      } else if (typeof node === "number") {
        if (node !== 0) errors.push(`${path}: numeric literal ${node} not allowed (whitelist: 0)`);
      } else {
        errors.push(`${path}: boolean literals are not allowed in components`);
      }
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      walk(value, path === "" ? key : `${path}.${key}`);
    }
  };
  walk(comp, "components");
}

/* --- token-only: the badge / alert state layer --- */

// The states every mood must expose, and the minimum contrast a chip's text
// has to reach on its own fill (WCAG AA for normal text).
const STATE_STATES = ["neutral", "accent", "ok", "warn", "danger"];
const STATE_MIN_RATIO = 4.5;

/**
 * The badge and alert layers are the one place a mood states what a solid
 * state chip looks like. They have to exist, name every state, and their
 * foreground has to be readable on the fill they sit on — otherwise an agent
 * copying the pattern re-derives an unreadable pair.
 */
function checkStateLayer(tokens, errors) {
  const comp = tokens.components;
  if (comp === undefined) {
    errors.push("components: missing — the badge/alert state layer is required");
    return;
  }
  for (const layer of ["badge", "alert"]) {
    const group = comp[layer];
    if (!group || typeof group !== "object") {
      errors.push(`components.${layer}: missing — the state layer is required`);
      continue;
    }
    for (const state of STATE_STATES) {
      const slot = group[state];
      if (!slot || typeof slot !== "object") {
        errors.push(`components.${layer}.${state}: missing`);
        continue;
      }
      const fg = resolveRef(tokens, slot.fg ?? "");
      const bg = resolveRef(tokens, slot.bg ?? "");
      if (!fg.ok) {
        errors.push(`components.${layer}.${state}.fg: ${fg.reason}`);
        continue;
      }
      if (!bg.ok) {
        errors.push(`components.${layer}.${state}.bg: ${bg.reason}`);
        continue;
      }
      const fgColor = parseColor(fg.value);
      const bgColor = parseColor(bg.value);
      if (!fgColor || !bgColor) {
        errors.push(
          `components.${layer}.${state}: cannot parse fg=${fg.value} / bg=${bg.value}`,
        );
        continue;
      }
      const base = parseColor(tokens.colors?.bg ?? "#ffffff") ?? {
        r: 255,
        g: 255,
        b: 255,
        a: 1,
      };
      const bgOpaque = bgColor.a < 1 ? composite(bgColor, base) : bgColor;
      const fgOpaque = fgColor.a < 1 ? composite(fgColor, bgOpaque) : fgColor;
      const l1 = luminance(fgOpaque);
      const l2 = luminance(bgOpaque);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < STATE_MIN_RATIO) {
        errors.push(
          `components.${layer}.${state}: contrast ${ratio.toFixed(2)} < ${STATE_MIN_RATIO} ` +
            `(${slot.fg} on ${slot.bg})`,
        );
      }
    }
  }
}

// --- specimen / screen checks ---
function splitSpecimen(html) {
  const m = html.match(/<style id="mood-tokens">([\s\S]*?)<\/style>/);
  if (!m) return { tokenBlock: "", body: html };
  return {
    tokenBlock: m[1],
    body: html.slice(0, m.index) + html.slice(m.index + m[0].length),
  };
}

/**
 * Reduce a document to the parts where a CSS literal can live: <style> blocks
 * and attribute values. Visible prose is dropped, because a ticket number like
 * "#0281" or a price like "12px" in body copy is not a style declaration.
 */
function cssOnly(html) {
  const styles = [];
  const withPlaceholders = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => {
    styles.push(m);
    return `\u0000S${styles.length - 1}\u0000`;
  });
  const stripped = withPlaceholders.replace(/>[^<]*</g, "><");
  return stripped.replace(/\u0000S(\d+)\u0000/g, (_, i) => styles[Number(i)]);
}

/**
 * Guard against unreplaced template placeholders.
 *
 * A placeholder that survives the build is not cosmetic: the browser's HTML
 * parser relocates whatever ends up in the wrong container, so a stray
 * `{{sections}}` renders as raw template text at the end of the page.
 */
function checkNoUnreplacedPlaceholders(html, label, errors) {
  for (const m of html.matchAll(/\{\{\s*[a-zA-Z][a-zA-Z0-9_:.-]*\s*\}\}/g)) {
    errors.push(`${label} contains an unreplaced placeholder ${m[0]}`);
  }
}

/**
 * Guard against block-level content injected into <head>.
 *
 * The specimen shell composes head + body; section partials belong to the
 * body. If a build bug puts them in the head, the parser silently moves them
 * and the document ends up rendering the raw template as visible text.
 */
function checkHeadIsClean(html, label, errors) {
  const headStart = html.search(/<head\b[^>]*>/i);
  const headEnd = html.search(/<\/head>/i);
  if (headStart < 0 || headEnd < 0 || headEnd < headStart) return;
  const headInner = html.slice(headStart, headEnd);
  if (/<(?:div|section|article|table|ul|ol|p|h[1-6])\b/i.test(headInner)) {
    errors.push(`${label} has block-level content inside <head>; injected content must live in <body>`);
  }
}

/**
 * Every `var(--mood-*)` in a page has to name a variable the page declares.
 *
 * A name that does not exist is not an error the browser reports: the
 * declaration is dropped at computed-value time and the colour falls back to
 * whatever the element inherited. That is how the app packs' index cards came
 * to put a chip's label on the brand fill in the page's body colour — and in
 * fourteen moods that label was unreadable. Nothing in the page said so.
 *
 * The name may be camelCase (`--mood-colors-onAccent`), so the scan reads a
 * name as `[a-zA-Z0-9-]+`. A scan that only reads lowercase names skips the
 * broken one, which is the whole failure.
 *
 * @param {string} css the page's own CSS
 * @param {Set<string>} declared the variables the page's token block defines
 * @param {string} where the page's name, for the message
 * @param {string[]} errors the list to push onto
 */
function checkMoodVarUsage(css, declared, where, errors) {
  for (const m of css.matchAll(/var\((--mood-[a-zA-Z0-9-]+)(\s*,)?/g)) {
    const hasFallback = Boolean(m[2]);
    if (hasFallback && !FALLBACK_ALLOWED.has(m[1])) {
      errors.push(`${where} uses fallback on ${m[1]}, which is not in the fallback allowlist`);
    } else if (!hasFallback && !declared.has(m[1])) {
      errors.push(`${where} uses undefined ${m[1]} (declare the token or add a fallback)`);
    }
  }
}

function checkSpecimen(tokens, html, errors) {
  if (/<script/i.test(html)) {
    errors.push("specimen contains <script>, which is forbidden");
  }
  checkNoUnreplacedPlaceholders(html, "specimen", errors);
  checkHeadIsClean(html, "specimen", errors);
  const { tokenBlock, body } = splitSpecimen(html);
  if (!tokenBlock) {
    errors.push('specimen is missing <style id="mood-tokens"> block (run build-specimen)');
    return;
  }

  // token block must mirror tokens exactly
  const expected = expectedVars(tokens);
  const actual = new Set();
  for (const m of tokenBlock.matchAll(/--mood-[a-zA-Z0-9-]+/g)) actual.add(m[0]);
  for (const v of expected) {
    if (!actual.has(v)) errors.push(`specimen token block is missing ${v}`);
  }
  for (const v of actual) {
    if (!expected.has(v)) errors.push(`specimen token block declares ${v}, not present in tokens`);
  }

  // var(--mood-*) usage rules:
  // - allowlisted optional vars may carry a fallback and skip declaration;
  // - any other fallback usage is an error (it could mask a missing token);
  // - non-fallback usages must be declared in the token block.
  const css = cssOnly(body);
  checkMoodVarUsage(css, actual, "specimen", errors);

  // color literals outside the token block
  const colorRe = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
  for (const m of css.matchAll(colorRe)) {
    errors.push(`color literal "${m[0]}" outside token block; use var(--mood-colors-*) or keyword`);
  }
  if (/(?:hsl|hsla|oklch|lab|lch|color)\(/i.test(css)) {
    errors.push("unsupported color function in specimen body (only hex/rgb(a) and var() references are allowed in v1)");
  }

  // magic numbers
  for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) {
    const v = parseFloat(m[1]);
    if (!ALLOWED_FONT_SIZES.has(v)) errors.push(`font-size ${v}px not in allowlist (see css-var-mapping.md §5)`);
  }
  for (const m of css.matchAll(/letter-spacing:\s*([\d.]+)em/g)) {
    const v = parseFloat(m[1]);
    if (!ALLOWED_LETTER_SPACING.has(v)) errors.push(`letter-spacing ${v}em not in allowlist`);
  }
  for (const m of css.matchAll(/opacity:\s*([\d.]+)/g)) {
    const v = parseFloat(m[1]);
    if (!ALLOWED_OPACITY.has(v)) errors.push(`opacity ${v} not in allowlist`);
  }
  for (const m of css.matchAll(/font-weight:\s*([\d]+)/g)) {
    const v = parseInt(m[1], 10);
    if (!ALLOWED_FONT_WEIGHT.has(v)) errors.push(`font-weight ${v} not in allowlist`);
  }
  // radius literals must resolve to var(--mood-radii-*)
  for (const m of css.matchAll(/border-radius:\s*([\d.]+)px/g)) {
    const v = parseFloat(m[1]);
    if (!ALLOWED_RADIUS.has(v)) {
      errors.push(`border-radius ${v}px is a literal; use var(--mood-radii-*)`);
    }
  }
  // generic pixel scan: font-size declarations are covered by their own
  // allowlist above, so exclude them here to avoid double-reporting.
  // Full numeric token (-?[\d.]+px) so 0.5px is caught as 0.5, not "5".
  const pxBody = css.replace(/font-size:\s*-?[\d.]+px/g, "");
  for (const m of pxBody.matchAll(/(-?[\d.]+)px/g)) {
    const v = parseFloat(m[1]);
    if (!ALLOWED_PX.has(v)) errors.push(`"${m[0]}" not in pixel allowlist`);
  }
}

// --- contrast (WCAG) ---
function parseColor(str) {
  str = String(str).trim();
  let m;
  if ((m = str.match(/^#([0-9a-fA-F]{3})$/))) {
    const [r, g, b] = [...m[1]].map((c) => parseInt(c + c, 16));
    return { r, g, b, a: 1 };
  }
  if ((m = str.match(/^#([0-9a-fA-F]{6})$/))) {
    return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  }
  if ((m = str.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i))) {
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  }
  return null;
}

function composite(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

function luminance({ r, g, b }) {
  const linear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function checkContrast(tokens, item, errors) {
  const fgRaw = resolvePath(tokens, item.foreground);
  const bgRaw = resolvePath(tokens, item.background);
  if (fgRaw === undefined || bgRaw === undefined) {
    errors.push(`contrast: cannot resolve ${item.foreground} / ${item.background}`);
    return;
  }
  const fg = parseColor(fgRaw);
  const bg = parseColor(bgRaw);
  if (!fg || !bg) {
    errors.push(`contrast: cannot parse ${item.foreground}=${fgRaw} or ${item.background}=${bgRaw}`);
    return;
  }
  // composite semi-transparent backgrounds over colors.bg when available,
  // falling back to opaque white (docs/schema-checklist.md §3)
  let base = { r: 255, g: 255, b: 255, a: 1 };
  const bgTokenRaw = resolvePath(tokens, "colors.bg");
  if (bgTokenRaw !== undefined) {
    const parsedBase = parseColor(bgTokenRaw);
    if (parsedBase) base = parsedBase.a < 1 ? composite(parsedBase, base) : parsedBase;
  }
  const bgOpaque = bg.a < 1 ? composite(bg, base) : bg;
  const fgOpaque = fg.a < 1 ? composite(fg, bgOpaque) : fg;
  const l1 = luminance(fgOpaque);
  const l2 = luminance(bgOpaque);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  if (ratio < item.minRatio) {
    errors.push(`contrast ${ratio.toFixed(2)} < ${item.minRatio} (${item.foreground} on ${item.background})`);
  }
}

// --- checklist execution ---
function runChecklist(tokens, checklist, errors, warnings) {
  for (const item of checklist) {
    if (item.type === "value") {
      const actual = resolvePath(tokens, item.assert.path);
      if (actual === undefined) {
        errors.push(`assert "${item.assert.path}" not found in tokens`);
      } else if (actual !== item.assert.eq) {
        errors.push(`assert ${item.assert.path}: expected ${JSON.stringify(item.assert.eq)}, got ${JSON.stringify(actual)}`);
      }
    } else if (item.type === "contrast") {
      checkContrast(tokens, item, errors);
    } else if (item.type === "token-only") {
      if (item.scope !== "colors" && item.scope !== "components") {
        warnings.push(`checklist item "${item.id}": token-only scope "${item.scope}" is not enforced in v1`);
      }
    }
    // token-only items are declarative: scope colors is enforced by the
    // unconditional specimen scan, scope components by the unconditional
    // components scan below. subjective items are for humans/agents.
  }
}

function validateMood(id) {
  const dir = join(root, "moods", id);
  const errors = [];
  const warnings = [];

  const tokensPath = join(dir, "tokens.json");
  if (!existsSync(tokensPath)) {
    return { id, errors: ["tokens.json missing"] };
  }
  const tokens = loadJson(tokensPath);
  if (!validateTokensSchema(tokens)) {
    errors.push(`tokens.json schema: ${formatSchemaErrors(validateTokensSchema.errors)}`);
  }
  if (tokens.components !== undefined) {
    checkComponents(tokens, errors);
  }
  checkStateLayer(tokens, errors);

  const checklistPath = join(dir, "checklist.yaml");
  if (!existsSync(checklistPath)) {
    errors.push("checklist.yaml missing");
  } else {
    const checklist = loadYaml(checklistPath);
    if (!validateChecklistSchema(checklist)) {
      errors.push(`checklist schema: ${formatSchemaErrors(validateChecklistSchema.errors)}`);
    } else {
      runChecklist(tokens, checklist, errors, warnings);
    }
  }

  const specimenPath = join(dir, "specimen.html");
  if (!existsSync(specimenPath)) {
    errors.push("specimen.html missing (run ui-moods build-specimen <id>)");
  } else {
    const html = readFileSync(specimenPath, "utf8");
    checkSpecimen(tokens, html, errors);
    // The tokens can be perfect while the page paints the wrong state, so the
    // generated CSS is checked the way a browser resolves it.
    errors.push(
      ...checkRenderedStates(html, `moods/${id}`, [
        { layer: "badge", base: ".badge" },
        {
          layer: "alert",
          base: ".alert",
          mark: { base: ".alert .mark", state: (s) => `.alert.${s} .mark` },
        },
        { layer: "badge", base: ".s-chip" },
        {
          layer: "alert",
          base: ".s-alert",
          mark: { base: ".s-alert .mark", state: (s) => `.s-alert.${s} .mark` },
        },
      ]),
    );
  }

  return { id, errors, warnings };
}

// --- app packages ---
function validateApp(id) {
  const dir = join(root, "apps", id);
  const errors = [];
  const warnings = [];

  const appPath = join(dir, "app.json");
  if (!existsSync(appPath)) {
    return { id, errors: ["app.json missing"], warnings, kind: "app" };
  }
  const app = loadJson(appPath);

  if (!app.id || app.id !== id) {
    errors.push(`app.json id "${app.id}" does not match directory "${id}"`);
  }
  if (!app.mood) {
    errors.push("app.json is missing the mood reference");
  } else if (!existsSync(join(root, "moods", app.mood, "tokens.json"))) {
    errors.push(`app.json references unknown mood "${app.mood}"`);
  }
  if (!Array.isArray(app.screens) || app.screens.length === 0) {
    errors.push("app.json must declare a non-empty screens array");
    return { id, errors, warnings, kind: "app" };
  }

  const seen = new Set();
  for (const screen of app.screens) {
    if (!screen.id) {
      errors.push("every screen needs an id");
      continue;
    }
    if (seen.has(screen.id)) errors.push(`duplicate screen id "${screen.id}"`);
    seen.add(screen.id);
    if (!screen.title) errors.push(`screen "${screen.id}" is missing a title`);

    const walk = (blocks, trail) => {
      for (const b of blocks ?? []) {
        if (!b || typeof b !== "object") {
          errors.push(`${trail}: block must be an object`);
          continue;
        }
        if (!BLOCK_TYPES.includes(b.type)) {
          errors.push(`${trail}: unknown block type "${b.type}"`);
          continue;
        }
        if (b.type === "form") walk(b.blocks, `${trail}.form`);
      }
    };
    walk(screen.blocks, `screen "${screen.id}"`);
  }

  // generated screens must exist and stay token-pure
  const screensDir = join(dir, "screens");
  if (!existsSync(screensDir)) {
    errors.push("screens/ missing (run ui-moods build-apps " + id + ")");
  } else {
    for (const screen of app.screens) {
      const p = join(screensDir, `${screen.id}.html`);
      if (!existsSync(p)) {
        errors.push(`screen file missing: screens/${screen.id}.html (run ui-moods build-apps ${id})`);
        continue;
      }
      const html = readFileSync(p, "utf8");
      if (/<script/i.test(html)) {
        errors.push(`screens/${screen.id}.html contains <script>, which is forbidden`);
      }
      checkNoUnreplacedPlaceholders(html, `screens/${screen.id}.html`, errors);
      checkHeadIsClean(html, `screens/${screen.id}.html`, errors);
      // The tokens can be perfect while the page paints the wrong state, so the
      // generated CSS is checked the way a browser resolves it.
      errors.push(
        ...checkRenderedStates(html, `apps/${id}/screens/${screen.id}.html`, [
          { layer: "badge", base: ".badge" },
          {
            layer: "alert",
            base: ".notice",
            mark: { base: ".notice .n-mark", state: (s) => `.notice.${s} .n-mark` },
          },
        ]),
      );
      const { tokenBlock, body } = splitSpecimen(html);
      if (!tokenBlock) {
        errors.push(`screens/${screen.id}.html is missing the mood-tokens block`);
        continue;
      }
      const css = cssOnly(body);
      // The screens paint the mood's own tokens, so every var(--mood-*) they
      // use has to be one the screen's own token block declares. The packs
      // were never checked for this, and one screen carried a name that no
      // mood declared.
      const declared = new Set();
      for (const m of tokenBlock.matchAll(/--mood-[a-zA-Z0-9-]+/g)) declared.add(m[0]);
      checkMoodVarUsage(css, declared, `screens/${screen.id}.html`, errors);
      const colorRe = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
      for (const m of css.matchAll(colorRe)) {
        errors.push(`screens/${screen.id}.html has color literal "${m[0]}" outside the token block`);
      }
      for (const m of css.matchAll(/border-radius:\s*([\d.]+)px/g)) {
        const v = parseFloat(m[1]);
        if (!ALLOWED_RADIUS.has(v)) {
          errors.push(`screens/${screen.id}.html has border-radius ${v}px literal; use var(--mood-radii-*)`);
        }
      }
    }
  }

  return { id, errors, warnings, kind: "app" };
}

/* --- registry coherence --- */
function validateRegistry() {
  const errors = [];
  const index = loadJson(join(root, "moods.json"));
  const ids = (index.moods || []).map((m) => m.id);

  const onDisk = readdirSync(join(root, "moods"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const id of onDisk) {
    if (!ids.includes(id)) errors.push(`moods/${id} exists on disk but is not registered in moods.json`);
  }
  for (const id of ids) {
    if (!onDisk.includes(id)) errors.push(`moods.json registers "${id}" but moods/${id} does not exist`);
  }
  const seen = new Set();
  for (const m of index.moods || []) {
    if (seen.has(m.id)) errors.push(`moods.json lists "${m.id}" more than once`);
    seen.add(m.id);
  }

  // The registry and the mood's own tokens must agree.
  //
  // `moods.json` is what a reader and a host see; `moods/<id>/tokens.json` is
  // what the mood actually is. The registry carries a copy of the name, the
  // Chinese name, the appearance and the keywords, and a copy that has
  // drifted is a copy that lies — the blueprint mood listed four keywords in
  // the registry and five in its own tokens, and nothing said so.
  //
  // The tokens are the authority. The registry is a copy, and a copy that
  // disagrees with its source is the defect.
  for (const m of index.moods || []) {
    const tokensPath = join(root, "moods", m.id, "tokens.json");
    if (!existsSync(tokensPath)) continue;
    const tokens = loadJson(tokensPath);
    const meta = tokens.meta ?? {};
    if (m.name !== meta.name) {
      errors.push(`moods.json "${m.id}": name "${m.name}" but tokens.json says "${meta.name}"`);
    }
    if (m.nameZh !== meta.nameZh) {
      errors.push(`moods.json "${m.id}": nameZh "${m.nameZh}" but tokens.json says "${meta.nameZh}"`);
    }
    if (m.appearance !== meta.appearance) {
      errors.push(
        `moods.json "${m.id}": appearance "${m.appearance}" but tokens.json says "${meta.appearance}"`,
      );
    }
    if (m.version !== tokens.version) {
      errors.push(
        `moods.json "${m.id}": version "${m.version}" but tokens.json says "${tokens.version}"`,
      );
    }
    const indexed = (m.keywords ?? []).join("|");
    const owned = (meta.keywords ?? []).join("|");
    if (indexed !== owned) {
      errors.push(
        `moods.json "${m.id}": keywords "${indexed}" but tokens.json says "${owned}"`,
      );
    }
  }
  return errors;
}

/* --- CLI --- */
const args = process.argv.slice(2);
let moodFilter = null;
let appFilter = null;
let registryOnly = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--mood") moodFilter = args[++i];
  else if (args[i] === "--app") appFilter = args[++i];
  else if (args[i] === "--registry") registryOnly = true;
}

let failed = 0;

if (!registryOnly) {
  let ids;
  if (moodFilter) {
    ids = [moodFilter];
  } else {
    const index = loadJson(join(root, "moods.json"));
    ids = (index.moods || []).map((m) => m.id);
  }

  for (const id of ids) {
    const result = validateMood(id);
    if (result.errors.length === 0) {
      console.log(`moods/${id}: PASS`);
    } else {
      failed++;
      console.log(`moods/${id}: FAIL (${result.errors.length} errors)`);
      for (const e of result.errors) console.log(`  - ${e}`);
    }
    for (const w of result.warnings) console.log(`  ! warn: ${w}`);
  }

  // apps
  let appIds = [];
  if (appFilter) {
    appIds = [appFilter];
  } else if (existsSync(join(root, "apps.json"))) {
    appIds = (loadJson(join(root, "apps.json")).apps || []).map((a) => a.id);
  }
  for (const id of appIds) {
    if (!existsSync(join(root, "apps", id))) continue;
    const result = validateApp(id);
    if (result.errors.length === 0) {
      console.log(`apps/${id}: PASS`);
    } else {
      failed++;
      console.log(`apps/${id}: FAIL (${result.errors.length} errors)`);
      for (const e of result.errors) console.log(`  - ${e}`);
    }
    for (const w of result.warnings) console.log(`  ! warn: ${w}`);
  }
}

// registry coherence
const registryErrors = validateRegistry();
if (registryErrors.length > 0) {
  failed++;
  console.log(`registry: FAIL (${registryErrors.length} errors)`);
  for (const e of registryErrors) console.log(`  - ${e}`);
} else {
  console.log("registry: PASS");
}

// component library: the layer and the themes must actually meet
const componentErrors = checkComponentLibrary(root);
if (componentErrors.length > 0) {
  failed++;
  console.log(`components: FAIL (${componentErrors.length} errors)`);
  for (const e of componentErrors) console.log(`  - ${e}`);
} else {
  console.log("components: PASS");
}

// the app packs' own stylesheet: the same rule about sides, because a pack
// is shipped to a host whose reader may read from the right
const appDirectionErrors = checkAppDirection(root);
if (appDirectionErrors.length > 0) {
  failed++;
  console.log(`app-direction: FAIL (${appDirectionErrors.length} errors)`);
  for (const e of appDirectionErrors) console.log(`  - ${e}`);
} else {
  console.log("app-direction: PASS");
}

// types: the declarations have to compile, and they have to be current
const typeResult = checkTypes(root);
if (typeResult.skipped) {
  console.log("types: SKIP (typescript is not installed — run npm install)");
} else if (typeResult.errors.length > 0) {
  failed++;
  console.log(`types: FAIL (${typeResult.errors.length} errors)`);
  for (const e of typeResult.errors) console.log(`  - ${e}`);
} else {
  console.log("types: PASS");
}

// vue: the wrappers have to agree with the manifests they came from
const vueResult = await checkVueComponents(root);
if (vueResult.skipped) {
  console.log("vue: SKIP (vue is not installed — run npm install)");
} else if (vueResult.errors.length > 0) {
  failed++;
  console.log(`vue: FAIL (${vueResult.errors.length} errors)`);
  for (const e of vueResult.errors) console.log(`  - ${e}`);
} else {
  console.log("vue: PASS");
}

// package: the public names have to resolve, and the library has to render
const packageResult = await checkPackage(root);
for (const s of packageResult.skipped) console.log(`package: skip — ${s}`);
if (packageResult.problems.length > 0) {
  failed++;
  console.log(`package: FAIL (${packageResult.problems.length} errors)`);
  for (const e of packageResult.problems) console.log(`  - ${e}`);
} else {
  console.log(
    `package: PASS (${packageResult.stats.resolved} public names, ` +
      `${packageResult.stats.components} components, ${packageResult.stats.themes} moods)`,
  );
}

// v-model: a binding has to bind, not merely be declared
const modelResult = await checkVModel(root);
if (modelResult.skipped) {
  console.log("v-model: SKIP (vue is not installed — run npm install)");
} else if (modelResult.errors.length > 0) {
  failed++;
  console.log(`v-model: FAIL (${modelResult.errors.length} errors)`);
  for (const e of modelResult.errors) console.log(`  - ${e}`);
} else {
  console.log("v-model: PASS");
}

// element-plus: the API comparison has to still match the library
const epResult = checkEpApi(root);
if (epResult.skipped.length) {
  for (const s of epResult.skipped) console.log(`element-plus: skip — ${s}`);
} else if (epResult.errors.length > 0) {
  failed++;
  console.log(`element-plus: FAIL (${epResult.errors.length} errors)`);
  for (const e of epResult.errors) console.log(`  - ${e}`);
} else {
  console.log(
    `element-plus: PASS (${epResult.stats.version} compared, ` +
      `${epResult.stats.gaps} gaps left — docs/ep-api-parity.md)`,
  );
}

// element-plus: the values a prop accepts have to match too
const epValueResult = checkEpValues(root);
if (epValueResult.skipped.length) {
  for (const s of epValueResult.skipped) console.log(`element-plus values: skip — ${s}`);
} else if (epValueResult.errors.length > 0) {
  failed++;
  console.log(`element-plus values: FAIL (${epValueResult.errors.length} errors)`);
  for (const e of epValueResult.errors) console.log(`  - ${e}`);
} else {
  const v = epValueResult.stats.values;
  console.log(
    `element-plus values: PASS (${epValueResult.stats.version} compared, ` +
      `${v.covered} covered, ${v.renamed} renamed, ${v.equivalent} equivalent, ` +
      `${v.skipped} skipped, ${epValueResult.stats.gaps} gaps left — docs/ep-value-parity.md)`,
  );
}

// arco: the other library the brief names — the component surface has to
// match what Arco publishes, and what is not carried has to say why
const arcoResult = checkArco(root);
if (arcoResult.skipped.length) {
  for (const s of arcoResult.skipped) console.log(`arco: skip — ${s}`);
} else if (arcoResult.errors.length > 0) {
  failed++;
  console.log(`arco: FAIL (${arcoResult.errors.length} errors)`);
  for (const e of arcoResult.errors) console.log(`  - ${e}`);
} else {
  console.log(
    `arco: PASS (${arcoResult.stats.version} compared, ` +
      `${arcoResult.stats.covered} of ${arcoResult.stats.arcoTags} tags covered, ` +
      `${arcoResult.stats.notCarried} not carried, ${arcoResult.stats.gaps} gaps left — ` +
      `docs/arco-coverage.md)`,
  );
}

// library-owned: the components neither Element Plus nor Arco Design has a
// counterpart for. They are public, but what holds them is this library's own
// rule — so the membership has to be written down, and it has to add up.
const ownedResult = checkOwned(root);
if (ownedResult.errors.length > 0) {
  failed++;
  console.log(`library-owned: FAIL (${ownedResult.errors.length} errors)`);
  for (const e of ownedResult.errors) console.log(`  - ${e}`);
} else {
  console.log(
    `library-owned: PASS (${ownedResult.stats.owned} of ${ownedResult.stats.total} components ` +
      `are the library's own, ${ownedResult.stats.aligned} are measured against another library — ` +
      `docs/library-owned.md)`,
  );
}

// the documents a host receives: every relative link in them has to point at
// something that is there
const docLinksResult = checkDocLinks(root);
if (docLinksResult.problems.length > 0) {
  failed++;
  console.log(`doc-links: FAIL (${docLinksResult.problems.length} broken links)`);
  for (const p of docLinksResult.problems) console.log(`  - ${p}`);
} else {
  console.log(
    `doc-links: PASS (${docLinksResult.checked} relative links in ` +
      `${docLinksResult.documents} documents)`,
  );
}

// the same links, seen from the package: a link that resolves in the
// repository can still be a dead end in node_modules, if the file behind it
// is not in the package
const packageLinksResult = checkPackageLinks(root);
if (packageLinksResult.problems.length > 0) {
  failed++;
  console.log(`package-links: FAIL (${packageLinksResult.problems.length} dead ends)`);
  for (const p of packageLinksResult.problems) console.log(`  - ${p}`);
} else {
  console.log(
    `package-links: PASS (${packageLinksResult.checked} links point at files that are there: ` +
      `${packageLinksResult.shipped} ship, ${packageLinksResult.build} are build output)`,
  );
}

// the preview itself: the pages a reader walks through have to lead to the
// next page, or the library is a set of pages instead of a journey
const previewLinksResult = checkPreviewLinks(root);
if (previewLinksResult.dead.length > 0) {
  failed++;
  console.log(`preview-links: FAIL (${previewLinksResult.dead.length} dead links)`);
  for (const d of previewLinksResult.dead) {
    console.log(`  - ${d.page} → ${d.href} — ${d.why}`);
  }
} else {
  console.log(
    `preview-links: PASS (${previewLinksResult.checked} links on ` +
      `${previewLinksResult.pages} preview pages, all of them reach a page)`,
  );
}

// the app packs: the reference library, and how much of it the component
// layer already carries
const appMigrationResult = checkAppMigration(root);
if (appMigrationResult.skipped.length) {
  for (const s of appMigrationResult.skipped) console.log(`app-migration: skip — ${s}`);
} else if (appMigrationResult.errors.length > 0) {
  failed++;
  console.log(`app-migration: FAIL (${appMigrationResult.errors.length} errors)`);
  for (const e of appMigrationResult.errors) console.log(`  - ${e}`);
} else {
  const s = appMigrationResult.stats;
  console.log(
    `app-migration: PASS (${s.screens} screens, ${s.blockTypes} block types, ` +
      `${s.instances} instances — ${s.migrated} block types on the component layer ` +
      `(${s.migratedUses} instances), ${s.planned} planned, ${s.own} the app pack's own — ` +
      `docs/app-migration.md)`,
  );
}

// what is left of the app packs' own CSS, and how much of it each remaining
// block carries — the backlog the next migration is picked from
const ownAuditResult = checkOwnAudit(root);
if (ownAuditResult.skipped.length) {
  for (const s of ownAuditResult.skipped) console.log(`own-audit: skip — ${s}`);
} else if (ownAuditResult.errors.length > 0) {
  failed++;
  console.log(`own-audit: FAIL (${ownAuditResult.errors.length} errors)`);
  for (const e of ownAuditResult.errors) console.log(`  - ${e}`);
} else {
  const s = ownAuditResult.stats;
  console.log(
    `own-audit: PASS (${s.remaining} block types still the app pack's own, ` +
      `${s.carriedBytes} of ${s.packBytes} bytes of hand-written CSS still theirs, ` +
      `${s.dead} rules nobody draws — docs/migration-backlog.md)`,
  );
}

// the curtain: a modal has to stand out from the dim behind it, and the copy
// inside it has to stay readable
const scrimResult = checkScrim(root);
if (scrimResult.errors.length > 0) {
  failed++;
  console.log(`scrim: FAIL (${scrimResult.errors.length} errors)`);
  for (const e of scrimResult.errors) console.log(`  - ${e}`);
} else {
  const light = scrimResult.rows.filter((r) => r.appearance !== "dark");
  console.log(
    `scrim: PASS (${scrimResult.rows.length} moods, ` +
      `${Math.min(...light.map((r) => r.edge)).toFixed(2)}:1 worst modal against the dim — ` +
      `tools/audit-scrim.mjs)`,
  );
}

// an empty part takes no space: a part the wrapper writes out with nothing in
// it must not leave a band behind on the page
const skipBrowser = process.argv.includes("--no-browser");
if (skipBrowser) {
  console.log("empty-parts: SKIPPED (--no-browser)");
} else {
  const emptyParts = await checkEmptyParts();
  if (emptyParts.findings.length > 0 || emptyParts.failed.length > 0) {
    failed++;
    console.log(
      `empty-parts: FAIL (${emptyParts.findings.length} parts take room with nothing in them, ` +
        `${emptyParts.failed.length} wrappers could not be rendered)`,
    );
    for (const r of emptyParts.findings) {
      console.log(`  - ${r.id}: ${r.cls} stands ${r.h} × ${r.w} empty`);
    }
    for (const f of emptyParts.failed) console.log(`  - ${f.id} could not be rendered: ${f.why}`);
  } else {
    console.log(
      `empty-parts: PASS (${emptyParts.rendered} wrappers rendered empty, ` +
        `${emptyParts.allowed} parts allowed to stand empty — tools/audit-empty-parts.mjs)`,
    );
  }
}

// the style layer: the typeface each mood painted, and the text inside its
// drawings. The HTML probes never looked inside an <svg>, and that is where
// the chart's 10-pixel axis label was living below the bar in twenty of the
// thirty-two moods.
const styleAudit = skipBrowser ? { skipped: true } : await checkStyle();
if (styleAudit.skipped) {
  console.log(`style: SKIPPED (${skipBrowser ? "--no-browser" : "no browser found"})`);
} else if (styleAudit.errors.length > 0) {
  failed++;
  console.log(`style: FAIL (${styleAudit.errors.length} errors)`);
  for (const e of styleAudit.errors) console.log(`  - ${e}`);
} else {
  const worst = Math.min(...styleAudit.rows.map((r) => r.svgWorst?.ratio ?? 99));
  console.log(
    `style: PASS (${styleAudit.rows.length} moods, text inside a drawing ` +
      `${worst.toFixed(2)}:1 worst, ${styleAudit.honored}/${styleAudit.rows.length} ` +
      `painted their declared typeface — tools/audit-style.mjs)`,
  );
}

process.exit(failed ? 1 : 0);