// UI Moods · scrim audit (library).
//
// The curtain behind a floating layer is the one colour in the library that
// is painted *over* the page instead of replacing it, so it is the one
// colour that can change what the page under it looks like — and the one
// colour whose job is not to be seen but to make the panel on top of it read.
//
// Three numbers decide whether a curtain works:
//
//   edge   the modal against the dim behind it. This is the panel's
//          boundary, and WCAG holds a graphic to 3:1. A curtain that fails
//          this has not separated the panel from the page; it has only
//          greyed it.
//   text   the copy inside the modal, measured on the modal's own surface.
//          The modal surface is opaque, so the curtain under it cannot
//          take the copy down with it.
//   dim    how much the page changed. A curtain on a page that is already
//          dark cannot darken it further, and the number says so.
//
// The gate is deliberately narrow: a light mood's modal has to separate
// from the dim, and every mood's copy has to stay readable. A dark mood's
// modal is a glass panel on a page that is already black — the curtain
// cannot help there, and pretending otherwise would be a gate that fails
// for a reason the curtain is not responsible for.

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parseColor } from "./ramp.mjs";

/** The WCAG minimum for a graphic that carries meaning: the modal's edge. */
export const EDGE_MIN = 3;
/** The WCAG minimum for body copy. */
export const TEXT_MIN = 4.5;

const over = (fg, bg) =>
  fg.a >= 1
    ? fg
    : {
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1,
      };

const lum = (c) => {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};

const ratio = (a, b) => {
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const hex = ({ r, g, b }) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

/**
 * Measure the curtain of every theme.
 *
 * @returns {{ rows: object[], errors: string[] }}
 */
export function checkScrim(root) {
  const index = JSON.parse(
    readFileSync(join(root, "themes", "index.json"), "utf8").replace(/^\uFEFF/, ""),
  );

  const rows = [];
  const errors = [];

  for (const t of index.themes ?? []) {
    const path = join(root, t.file);
    if (!existsSync(path)) continue;
    const css = readFileSync(path, "utf8");
    const vars = new Map();
    for (const m of css.matchAll(/(--um-[a-z0-9-]+)\s*:\s*([^;]+);/g)) vars.set(m[1], m[2].trim());

    const page = parseColor(vars.get("--um-bg-page") ?? "");
    const curtain = parseColor(vars.get("--um-bg-scrim") ?? "");
    const modal = parseColor(vars.get("--um-bg-modal") ?? "");
    const ink = parseColor(vars.get("--um-text-regular") ?? "");
    if (!page || !curtain || !modal || !ink) {
      errors.push(`${t.id}: the theme does not resolve the curtain (bg-scrim, bg-modal)`);
      continue;
    }

    // The curtain is painted over the page, and the modal over the curtain.
    const curtainEff = over(curtain, page);
    const modalEff = over(modal, curtainEff);
    const modalBare = over(modal, page);

    const row = {
      id: t.id,
      appearance: t.appearance ?? (lum(ink) > lum(page) ? "dark" : "light"),
      page: hex(page),
      curtain: vars.get("--um-bg-scrim"),
      curtainEff: hex(curtainEff),
      edge: ratio(modalEff, curtainEff),
      edgeBare: ratio(modalBare, page),
      text: ratio(ink, modalEff),
      dim: ratio(page, curtainEff),
    };
    rows.push(row);

    if (row.text < TEXT_MIN)
      errors.push(`${t.id}: copy on the modal is ${row.text.toFixed(2)}:1, under ${TEXT_MIN}:1`);
    if (row.appearance !== "dark" && row.edge < EDGE_MIN)
      errors.push(`${t.id}: modal against the dim is ${row.edge.toFixed(2)}:1, under ${EDGE_MIN}:1`);
  }

  return { rows, errors };
}
