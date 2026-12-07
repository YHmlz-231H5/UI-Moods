#!/usr/bin/env node
// ui-moods audit-owned — the components this library owns outright.
//
//   node tools/library-owned-check.mjs           write docs/library-owned.md
//   node tools/library-owned-check.mjs --print   print the report, write nothing
//
// The two parity tables say which Element Plus and Arco Design components each
// manifest is compared against. A manifest that names neither is a component
// this library owns: it is public, but there is no other library's API to hold
// it to, so what holds it is this library's own rule.
//
// This tool checks the membership and writes it down. A component listed as
// owned must have no counterpart in either table, and a component with no
// counterpart in either table must be listed — otherwise a component can drift
// out of both comparisons and stop being measured by anything at all.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareOwned, renderOwnedReport } from "./lib/library-owned.mjs";

const root = join(dirname(dirname(fileURLToPath(import.meta.url))));
const args = process.argv.slice(2);

const comparison = compareOwned(root);
const report = renderOwnedReport(comparison);

if (args.includes("--print")) {
  process.stdout.write(report);
} else {
  const path = join(root, "docs", "library-owned.md");
  writeFileSync(path, report, "utf8");
  process.stdout.write(`wrote docs/library-owned.md\n`);
}

for (const p of comparison.problems) process.stderr.write(`  - ${p}\n`);
process.stdout.write(
  `library-owned: ${comparison.problems.length ? "FAIL" : "PASS"} ` +
    `(${comparison.owned.length} of ${comparison.total} components are the library's own)\n`,
);
process.exit(comparison.problems.length ? 1 : 0);
