#!/usr/bin/env node
// Compare this library's component surface against Arco Design's, and write
// the report to `docs/arco-coverage.md`.
//
//   node tools/arco-coverage.mjs            # write the report
//   node tools/arco-coverage.mjs --check    # fail if the report is out of date
//   node tools/arco-coverage.mjs --dump     # print the gaps, nothing else
//   node tools/arco-coverage.mjs --arco <dir>
//
// The comparison itself lives in `tools/lib/arco-coverage.mjs`, because the
// build has to be able to run it too.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareArco, renderReport } from "./lib/arco-coverage.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const reportPath = join(root, "docs", "arco-coverage.md");

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};

const arcoRoot = value("--arco");
const comparison = compareArco(root, arcoRoot ? { arcoRoot } : {});

if (flag("--dump")) {
  for (const tag of comparison.gaps) console.log(`gap   ${tag}`);
  for (const [tag, why] of Object.entries(comparison.notCarried)) {
    console.log(`skip  ${tag}  ${why}`);
  }
  console.log(`\n${comparison.gaps.length} gaps`);
  process.exit(comparison.gaps.length ? 1 : 0);
}

const report = renderReport(comparison);

if (flag("--check")) {
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  if (current !== report) {
    console.error("docs/arco-coverage.md is out of date — run `node tools/arco-coverage.mjs`");
    process.exit(1);
  }
  console.log(
    `  gaps left: ${comparison.gaps.length} ` +
      `(Arco ${comparison.arcoTags} tags, ${comparison.claimed.size} covered, ` +
      `${Object.keys(comparison.notCarried).length} not carried)`,
  );
} else {
  writeFileSync(reportPath, report, "utf8");
}

for (const e of comparison.errors) console.error(e);

console.log(`arco-coverage · @arco-design/web-vue ${comparison.version}`);
console.log(
  `  arco tags ${comparison.arcoTags}, covered ${comparison.claimed.size}, ` +
    `not carried ${Object.keys(comparison.notCarried).length}, gaps ${comparison.gaps.length}`,
);
console.log(`  ours ${comparison.ours.length} manifests, ${comparison.additions.length} of them without an Arco counterpart`);
if (!flag("--check")) console.log(`  report ${reportPath}`);
process.exit(comparison.errors.length || (!flag("--check") && comparison.gaps.length) ? 1 : 0);
