#!/usr/bin/env node
// ui-moods audit-own — what the app packs still draw themselves.
//
// The migration table says which blocks have moved onto the component layer.
// This tool measures what is left: how many times each remaining block
// appears, which pack classes it paints, and how many bytes of hand-written
// CSS those classes carry.
//
//   node tools/own-audit.mjs            write docs/migration-backlog.md
//   node tools/own-audit.mjs --print    print the report, write nothing
//   node tools/own-audit.mjs --json     print the data as JSON

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareOwnAudit, renderBacklogReport } from "./lib/own-audit.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const comparison = compareOwnAudit(root);
const report = renderBacklogReport(comparison);

if (args.includes("--json")) {
  process.stdout.write(JSON.stringify(comparison, null, 2) + "\n");
} else if (args.includes("--print")) {
  process.stdout.write(report);
} else {
  const path = join(root, "docs", "migration-backlog.md");
  writeFileSync(path, report, "utf8");
  process.stdout.write(`wrote docs/migration-backlog.md\n`);
  process.stdout.write(
    `  stylesheet: ${comparison.rules} rules, ${comparison.packBytes} bytes — ` +
      `pending ${comparison.pendingBytes}, leftover ${comparison.leftoverBytes}, ` +
      `shell ${comparison.shellBytes}, dead ${comparison.deadBytes}` +
      (comparison.closes ? "" : "   ← DOES NOT ADD UP") +
      "\n",
  );
  for (const r of comparison.remaining) {
    process.stdout.write(
      `  ${String(r.uses).padStart(3)} uses  ${String(r.bytes).padStart(5)} bytes  ` +
        `${r.state.padEnd(7)}  ${r.type}\n`,
    );
  }
}
