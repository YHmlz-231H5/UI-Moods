// UI Moods · scrim audit.
//
// The numbers behind the curtain: for every mood, how far the modal stands
// from the dim behind it, how well the copy inside it reads, and how much
// the page was dimmed at all.
//
//   node tools/audit-scrim.mjs
//
// The exit code is 1 when a light mood's modal fails to separate from its
// curtain, or when a modal's own copy stops being readable — so the curtain
// can be used as a gate. `tools/validate.mjs` runs the same check.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkScrim, EDGE_MIN } from "./lib/scrim-audit.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { rows, errors } = checkScrim(root);

const light = rows.filter((r) => r.appearance !== "dark");
const dark = rows.filter((r) => r.appearance === "dark");

console.log("mood        page     curtain        modal vs dim  copy on modal  page dimmed");
for (const r of rows) {
  console.log(
    `${r.id.padEnd(11)} ${r.page.padEnd(8)} ${String(r.curtain).padEnd(14)} ` +
      `${r.edge.toFixed(2).padStart(6)}      ${r.text.toFixed(2).padStart(6)}       ${r.dim.toFixed(2).padStart(6)}`,
  );
}

const worstEdge = Math.min(...light.map((r) => r.edge));
const worstText = Math.min(...rows.map((r) => r.text));
const gained = light.filter((r) => r.edgeBare < EDGE_MIN && r.edge >= EDGE_MIN).length;
const lost = light.filter((r) => r.edgeBare >= EDGE_MIN && r.edge < EDGE_MIN).length;

console.log("");
console.log(`light moods (${light.length}): modal against the dim ${worstEdge.toFixed(2)} worst`);
console.log(`all moods (${rows.length}):   copy on the modal ${worstText.toFixed(2)} worst`);
console.log(
  `light moods the curtain lifts out of the ${EDGE_MIN}:1 hole: ${gained}; ` +
    `light moods it pushes into one: ${lost}`,
);
if (dark.length) {
  const dim = dark.map((r) => r.dim);
  console.log(
    `dark moods (${dark.length}): the page dimmed ${Math.min(...dim).toFixed(2)}..${Math.max(...dim).toFixed(2)} — ` +
      `a curtain cannot darken a page that is already dark`,
  );
}

if (errors.length) {
  console.log("");
  console.log(`FAIL (${errors.length})`);
  for (const e of errors) console.log(`  - ${e}`);
  process.exit(1);
}
console.log("PASS");
