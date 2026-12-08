#!/usr/bin/env node
// ui-moods check-doc-links — do the shipped documents point at things that exist.
//
//   node tools/doc-links-check.mjs            check and print
//   node tools/doc-links-check.mjs --json     print the data as JSON
//
// A link in a document a host receives is part of what the host gets. A link
// that points at nothing is a broken promise, and it is the kind of thing
// that survives for years because nobody follows it.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkDocLinks } from "./lib/doc-links.mjs";

const root = join(dirname(dirname(fileURLToPath(import.meta.url))));
const args = process.argv.slice(2);
const result = checkDocLinks(root);

if (args.includes("--json")) {
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} else {
  for (const p of result.problems) process.stderr.write(`  - ${p}\n`);
  process.stdout.write(
    `doc-links: ${result.problems.length ? "FAIL" : "PASS"} ` +
      `(${result.checked} relative links in ${result.documents} documents)\n`,
  );
}
process.exit(result.problems.length ? 1 : 0);
