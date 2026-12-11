#!/usr/bin/env node
// build-specimen — tokens.json → specimen.html
//
// A specimen is assembled from three parts:
//   1. templates/mood/specimen.html   — the shell (head, chrome, layout)
//   2. templates/mood/sections/*.html — section partials, injected in order
//   3. tokens.json                     — the injected CSS custom properties
//
// The style block with id "mood-tokens" is the single injection point.
// Section partials are pure markup + a <style> block; they may only use
// var(--mood-*) for theme parameters.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildCssVars } from "./lib/mapping.mjs";
import { renderArtwork, tokenPalette } from "./lib/artwork.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Read every section partial, ordered by filename. */
function readSections(sectionsDir) {
  if (!existsSync(sectionsDir)) return "";
  return readdirSync(sectionsDir)
    .filter((f) => f.endsWith(".html"))
    .sort()
    .map((f) => {
      const html = readFileSync(join(sectionsDir, f), "utf8").trim();
      return `<!-- ${f} -->\n${html}`;
    })
    .join("\n\n");
}

/**
 * The typeface the specimen needs, and the link that brings it.
 *
 * The faces are self-hosted in fonts/, and every mood that declares one gets
 * a `<link>` to the stylesheet that declares it. The stylesheet holds the
 * @font-face rules for every family, and a url inside it is relative to the
 * stylesheet itself — so the specimen links `../../fonts/fonts.css` and the
 * faces are found next to it, whatever depth the page sits at.
 *
 * A mood whose family is a system face (Georgia, Verdana) needs no link: the
 * machine has it, or falls back the way it always did.
 */
function fontLinkFor(tokens, depth) {
  const declared = (tokens.typography?.family ?? "").split(",")[0].replace(/['"]/g, "").trim();
  const manifestPath = join(root, "fonts", "manifest.json");
  if (!existsSync(manifestPath)) return "";
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const shipped = manifest.families.some((f) => f.family === declared);
  if (!shipped) return "";
  const prefix = "../".repeat(depth);
  return `  <link rel="stylesheet" href="${prefix}fonts/fonts.css" />`;
}

function buildSpecimen(tokens, shell, depth = 2) {
  const vars = buildCssVars(tokens);
  const rootBlock = `    :root {\n${vars}\n    }`;

  let html = shell
    .replaceAll("{{id}}", () => tokens.id)
    .replaceAll("{{name}}", () => tokens.meta?.name ?? tokens.id)
    .replaceAll(
      "{{keywords}}",
      () => (Array.isArray(tokens.meta?.keywords) ? tokens.meta.keywords.join(" · ") : ""),
    )
    .replaceAll("{{fontLink}}", () => fontLinkFor(tokens, depth));

  const styleRe = /(<style id="mood-tokens">)[\s\S]*?(<\/style>)/;
  if (!styleRe.test(html)) {
    throw new Error('template is missing <style id="mood-tokens"> block');
  }
  // Function form: capture groups are not expanded automatically, so take the
  // matched tags as arguments instead of relying on $1 / $2.
  return html.replace(styleRe, (_match, open, close) => `${open}\n${rootBlock}\n    ${close}`);
}

/** The marker that separates the shell's leading comment from the real body
 *  injection point. Kept out of the comment so a naive replace cannot put the
 *  sections inside <head>. */
const SECTION_MARKER = "{{sections}}";

/**
 * Inject the section partials at the body's marker.
 *
 * The shell mentions the marker inside its own HTML comment, so a first-match
 * replacement lands the sections inside <head> — the parser then relocates
 * them and leaves the raw template visible at the end of the page. Always
 * target the LAST occurrence, which is the one inside <body>.
 */
function injectSections(shell, sections) {
  const idx = shell.lastIndexOf(SECTION_MARKER);
  if (idx < 0) throw new Error(`template is missing the ${SECTION_MARKER} marker`);
  return shell.slice(0, idx) + sections + shell.slice(idx + SECTION_MARKER.length);
}

/**
 * Replace `{{art:seed}}` markers with a generated picture.
 *
 * The seed decides the composition, so every mood draws its own variant of
 * the same layout. The artwork is rendered with the token palette, so it
 * inherits the specimen's colours exactly like the rest of the page.
 *
 * `{{art:seed:variant}}` pins the composition family.
 * `{{art:seed:WxH}}` (or `{{art:seed:variant:WxH}}`) sets the canvas size.
 *
 * The size matters: the SVG is drawn with `preserveAspectRatio="slice"`, so a
 * canvas whose ratio does not match its container gets cropped. Ask for the
 * ratio the container actually has.
 */
function injectArtwork(html) {
  return html.replace(/\{\{art:([^}]+)\}\}/g, (_m, spec) => {
    const parts = String(spec)
      .split(":")
      .map((p) => p.trim())
      .filter(Boolean);
    const seed = parts[0] ?? "art";
    let variant;
    let width = 240;
    let height = 160;
    for (const part of parts.slice(1)) {
      const size = /^(\d+)x(\d+)$/.exec(part);
      if (size) {
        width = Number(size[1]);
        height = Number(size[2]);
      } else {
        variant = part;
      }
    }
    return (
      `<span class="demo-thumb">` +
      renderArtwork(tokenPalette(), seed, { width, height, variant }) +
      `</span>`
    );
  });
}

const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith("--"));

if (ids.length === 0) {
  console.error("usage: ui-moods build-specimen <id> [<id> ...]");
  process.exit(1);
}

const shell = readFileSync(join(root, "templates", "mood", "specimen.html"), "utf8");
const sectionsDir = join(root, "templates", "mood", "sections");
const sections = readSections(sectionsDir);

/**
 * The registry order, and the two moods that sit next to each one.
 *
 * A specimen is a page in a registry, so it says where it is: the mood before
 * it and the mood after it. The order is the registry's own order (moods.json),
 * not the alphabetical order of the directory — the registry is the sequence a
 * reader walks through, so the links must walk it too.
 */
const registry = readRegistry();

function readRegistry() {
  const path = join(root, "moods.json");
  if (!existsSync(path)) return [];
  const index = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  return (index.moods ?? []).map((m) => ({ id: m.id, name: m.name, nameZh: m.nameZh }));
}

/** The sibling links for one mood — empty at the two ends of the registry. */
function siblingLinks(id) {
  const at = registry.findIndex((m) => m.id === id);
  if (at < 0) return "";
  const parts = [];
  const prev = registry[at - 1];
  const next = registry[at + 1];
  if (prev) {
    parts.push(
      `<a class="s-nav__link" href="../${prev.id}/specimen.html">← ${escapeHtml(prev.name)}</a>`,
    );
  }
  if (next) {
    parts.push(
      `<a class="s-nav__link" href="../${next.id}/specimen.html">${escapeHtml(next.name)} →</a>`,
    );
  }
  return parts.join("\n    ");
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let failed = 0;
for (const id of ids) {
  const moodDir = join(root, "moods", id);
  const tokensPath = join(moodDir, "tokens.json");
  if (!existsSync(tokensPath)) {
    console.error(`tokens.json not found: ${tokensPath}`);
    failed++;
    continue;
  }
  const tokens = JSON.parse(readFileSync(tokensPath, "utf8").replace(/^\uFEFF/, ""));
  const withSiblings = shell.replaceAll("{{siblings}}", () => siblingLinks(id));
  const html = injectArtwork(buildSpecimen(tokens, injectSections(withSiblings, sections), 2));
  writeFileSync(join(moodDir, "specimen.html"), html, "utf8");
  console.log(`moods/${id}/specimen.html: written`);
}
process.exit(failed ? 1 : 0);
