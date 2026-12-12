#!/usr/bin/env node
// UI Moods · one command that says whether the style side holds.
//
//   npm run verify
//
// The gates used to live in a dozen scripts that had to be remembered and
// run in the right order. CI ran one of them. A change could pass CI and
// still ship a mood whose pixels fail contrast, whose screens are
// indistinguishable, or whose token vocabulary has drifted from the
// contract.
//
// This runs every gate in one go, in order, and reports all of them rather
// than stopping at the first failure: a contributor wants the whole list,
// not one problem at a time.
//
// The order is cheap-first. The fast checks (validate, vocabulary) fail in
// seconds and say what to fix; the slow ones (axe over 233 pages, the pixel
// audit over 60 screens, the distinctness measurement over 32 specimens)
// cost minutes, so they run once everything cheap has already passed.
//
// `--light` runs only the gates that need no browser: the registry, the
// vocabulary and the 102-role contract. That is the set CI runs, because a
// runner with no browser cannot measure a picture — and a gate that cannot
// run is not a gate. The browser gates stay in the full run, where a real
// browser exists.

import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const ALL_CHECKS = [
  {
    name: "validate",
    script: "tools/validate.mjs",
    args: [],
    light: true,
    note: "registry, components, links, style, scrim",
  },
  {
    name: "vocabulary",
    script: "tools/audit-vocabulary.mjs",
    args: [],
    light: true,
    note: "contract ↔ mood tokens",
  },
  {
    name: "contrast",
    script: "tools/audit-contrast.mjs",
    args: [],
    light: true,
    note: "the 102-role contract",
  },
  { name: "pixel-contrast", script: "tools/pixel-contrast-audit.mjs", args: [], note: "what the browser really paints" },
  { name: "axe", script: "tools/axe-audit.mjs", args: [], note: "WCAG A/AA over every page" },
  { name: "distinctness", script: "tools/audit-distinctness.mjs", args: [], note: "496 pairs, one metric" },
  { name: "distinctness-apps", script: "tools/audit-distinctness-apps.mjs", args: [], note: "the screens that ship" },
];

const light = process.argv.includes("--light");
const CHECKS = light
  ? ALL_CHECKS.filter((c) => c.light)
  : ALL_CHECKS;
if (light) {
  // The validate step draws pages for two of its checks; without a browser
  // those are skipped rather than failed.
  const validate = CHECKS.find((c) => c.name === "validate");
  if (validate) validate.args = ["--no-browser"];
}

function run(check) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [join(root, check.script), ...check.args], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (out += d.toString()));
    child.on("close", (code) => {
      resolve({
        ...check,
        code,
        ms: Date.now() - started,
        tail: out
          .split(/\r?\n/)
          .filter((l) => l.trim() && !/^\.+$/.test(l.trim()))
          .slice(-6),
      });
    });
  });
}

const results = [];
for (const check of CHECKS) {
  process.stderr.write(`→ ${check.name} …\n`);
  results.push(await run(check));
}

console.log("");
console.log("== verify ==");
let failed = 0;
for (const r of results) {
  const mark = r.code === 0 ? "PASS" : "FAIL";
  if (r.code !== 0) failed++;
  console.log(`  ${mark}  ${r.name.padEnd(16)} ${(r.ms / 1000).toFixed(1)}s   ${r.note}`);
  if (r.code !== 0) {
    for (const line of r.tail) console.log(`        ${line}`);
  }
}
console.log("");
if (failed) {
  console.log(`verify: FAIL (${failed}/${results.length} 项不通过)`);
  process.exit(1);
}
console.log(`verify: PASS (${results.length} 项全部通过)`);
