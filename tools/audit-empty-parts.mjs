#!/usr/bin/env node
// ui-moods audit-empty-parts — do the parts take up room when they are empty?
//
//   node tools/audit-empty-parts.mjs            the findings, one line each
//   node tools/audit-empty-parts.mjs --json     the findings as JSON
//
// The exit code is the verdict: 0 when no part takes room it should not, 1
// when one does, 2 when the run itself went wrong.

import { checkEmptyParts } from "./lib/empty-parts.mjs";

const args = process.argv.slice(2);

let result;
try {
  result = await checkEmptyParts();
} catch (e) {
  console.error(`audit-empty-parts: ${e.message}`);
  process.exit(2);
}

if (args.includes("--json")) {
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} else {
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`empty-parts · ${result.rendered} wrappers rendered · ${result.failed.length} could not be`);
  for (const f of result.failed) console.log(`  could not render ${f.id}: ${f.why}`);
  console.log(
    `parts that take room with nothing in them: ${result.findings.length} ` +
      `(${result.allowed} allowed in schemas/empty-parts-allowlist.json)`,
  );
  for (const r of result.findings) {
    console.log(`  ${pad(r.id, 18)} ${pad(r.cls, 44)} ${pad(r.h, 7)} × ${r.w}`);
  }
}

process.exit(result.findings.length ? 1 : 0);
