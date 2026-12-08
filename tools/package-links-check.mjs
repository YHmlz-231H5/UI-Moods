#!/usr/bin/env node
// ui-moods check-package-links — do the shipped documents point at files the
// package carries.
//
//   node tools/package-links-check.mjs            check and print
//   node tools/package-links-check.mjs --json     print the data as JSON
//
// A link that resolves in the repository can still be a dead end in the
// package: the package carries the documents and not the file behind the
// link. This checks the second half of that, and leaves the build products
// alone — the copy can make those.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkPackageLinks } from "./lib/package-links.mjs";

const root = join(dirname(dirname(fileURLToPath(import.meta.url))));
const args = process.argv.slice(2);
const result = checkPackageLinks(root);

if (args.includes("--json")) {
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} else {
  for (const p of result.problems) process.stderr.write(`  - ${p}\n`);
  process.stdout.write(
    `package-links: ${result.problems.length ? "FAIL" : "PASS"} ` +
      `(${result.checked} links point at files that are there: ${result.shipped} ship, ` +
      `${result.build} are build output)\n`,
  );
}
process.exit(result.problems.length ? 1 : 0);
