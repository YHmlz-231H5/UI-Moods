#!/usr/bin/env node
// Compare the values this library accepts against the values Element Plus
// accepts, and write the report to `docs/ep-value-parity.md`.
//
//   node tools/ep-value-parity.mjs                        write the report
//   node tools/ep-value-parity.mjs --check                fail if the report is out of date
//   node tools/ep-value-parity.mjs --dump                 print the gaps, nothing else
//   node tools/ep-value-parity.mjs --element-plus <dir>   compare against another copy
//
// The comparison itself lives in `tools/lib/ep-value-parity.mjs`, because the
// build has to be able to run it too.
//
// The prop names are compared by `tools/ep-api-parity.mjs`. This one asks the
// next question: the same prop, the values each side accepts.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareEpValues, renderValueReport } from "./lib/ep-value-parity.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const reportPath = join(root, "docs", "ep-value-parity.md");

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

const epRoot = value("--element-plus");
const comparison = compareEpValues(root, epRoot ? { epRoot } : {});

if (flag("--dump")) {
  for (const r of comparison.results) {
    const missing = r.props.flatMap((p) =>
      p.values.filter((v) => v.status === "gap").map((v) => ({ ...v, prop: p.epProp })),
    );
    if (!missing.length) continue;
    console.log(`\n${r.id}  (${r.ep})`);
    for (const m of missing) console.log(`  ${m.prop.padEnd(24)} ${m.value}`);
  }
  console.log(`\n${comparison.gaps.length} gaps`);
  process.exit(comparison.gaps.length ? 1 : 0);
}

const report = renderValueReport(comparison);

if (flag("--check")) {
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  if (current !== report) {
    console.error("docs/ep-value-parity.md is out of date — run `node tools/ep-value-parity.mjs`");
    process.exit(1);
  }
  // The gaps are the work list, not a broken build: the report records them
  // and the check only insists that the report still matches the sources.
  console.log(`  gaps left: ${comparison.gaps.length}`);
} else {
  writeFileSync(reportPath, report, "utf8");
}

for (const e of comparison.errors) console.error(e);

console.log(`ep-value-parity · element-plus ${comparison.version}`);
console.log(
  `  values ${comparison.totals.covered} covered, ${comparison.totals.renamed} renamed, ` +
    `${comparison.totals.equivalent} equivalent, ${comparison.totals.skipped} skipped, ` +
    `${comparison.totals.gap} gaps`,
);
if (!flag("--check")) console.log(`  report ${reportPath}`);
process.exit(comparison.errors.length || (!flag("--check") && comparison.gaps.length) ? 1 : 0);
