#!/usr/bin/env node
// ui-moods app-migration — the app packs against the component layer.
//
//   node tools/app-migration.mjs
//
// The report is written to docs/app-migration.md and checked against the
// sources by `validate`, so it cannot drift away from what the code does.

import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareAppMigration, renderReport } from "./lib/app-migration.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const comparison = compareAppMigration(root);

for (const e of comparison.errors) console.error(`app-migration: ${e}`);

const outPath = join(root, "docs", "app-migration.md");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, renderReport(comparison), "utf8");

console.log(
  `app-migration: ${comparison.screens} screens, ${comparison.blockTypes} block types, ` +
    `${comparison.instances} block instances — ` +
    `${comparison.byState.migrated.length} block types on the component layer ` +
    `(${comparison.migratedUses} instances), ${comparison.byState.planned.length} planned, ` +
    `${comparison.byState.own.length} the app pack's own`,
);
console.log(
  `  classes: ${comparison.umClasses} from the component layer, ` +
    `${comparison.appClasses} the app pack's own`,
);
console.log(`  report ${outPath}`);

if (comparison.errors.length) {
  console.log(`app-migration: FAIL (${comparison.errors.length} errors)`);
  process.exit(1);
}
