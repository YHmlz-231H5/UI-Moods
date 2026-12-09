#!/usr/bin/env node
// ui-moods · preview-links — every link on a preview page must reach a page.
//
// Exit code: 0 when every link resolves, 1 when one does not.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkPreviewLinks } from "./lib/preview-links.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const result = checkPreviewLinks(root);
if (result.dead.length) {
  console.error(`preview-links: FAIL (${result.dead.length} dead link(s) on ${result.pages} pages)`);
  for (const d of result.dead) console.error(`  ${d.page} → ${d.href} — ${d.why}`);
  process.exit(1);
}

console.log(
  `preview-links: PASS (${result.checked} links on ${result.pages} preview pages, all of them reach a page)`,
);
