#!/usr/bin/env node
// UI Moods · style audit.
//
//   node tools/audit-style.mjs
//
// The typeface each mood actually painted, and the readability of the text
// inside its drawings.
//
// The typefaces are self-hosted in fonts/, so the first reading is a gate and
// not a report about the machine: a mood whose declared face is in the
// repository and still does not get painted is a broken library, and the
// audit fails. The moods that declare a face only macOS has are the ones
// still waiting for their stand-in.
//
// The exit code is 1 when a mood's own copy stops being readable inside a
// drawing, and when a self-hosted face fails to be painted.

import { checkStyle } from "./lib/style-audit.mjs";

const { rows, errors, fontErrors, honored, skipped } = await checkStyle();

if (skipped) {
  console.log("audit-style: SKIPPED (no browser found)");
  process.exit(0);
}

console.log("== 每套 mood 声明的字体 vs 浏览器实际绘制 ==\n");
for (const r of rows) {
  console.log(
    `  ${r.id.padEnd(12)} ${r.honored ? "命中" : "回退"}  声明 ${r.declared.padEnd(20)} 实绘 ${r.painted.join("/") || "-"}`,
  );
}
console.log(`\n首选字体真正生效: ${honored} / ${rows.length}`);

console.log("\n== 图形内文字的对比度 ==\n");
for (const r of rows) {
  const w = r.svgWorst;
  console.log(
    `  ${r.id.padEnd(12)} ${String(r.svgCount).padStart(2)} 个文字   最差 ${String(w?.ratio ?? "-").padStart(6)}:1  (${w?.token ?? "-"}, ${w?.size ?? "-"}px)`,
  );
  for (const t of r.svgTexts.filter((x) => x.ratio < 4.5)) {
    console.log(`       ✗ "${t.text}"  ${t.ratio}:1  用了 ${t.token}`);
  }
}

console.log("");
if (errors.length) {
  console.log(`audit-style: FAIL (${errors.length} 处图形内文字低于 4.5:1)`);
  for (const e of errors) console.log(`  - ${e}`);
} else {
  const worstAll = Math.min(...rows.map((r) => r.svgWorst?.ratio ?? 99));
  console.log(`audit-style: PASS (${rows.length} 套，图形内文字最低 ${worstAll}:1)`);
}

if (fontErrors.length) {
  console.log(`\n自托管字体没有生效 (${fontErrors.length} 处):`);
  for (const e of fontErrors) console.log(`  - ${e}`);
}
console.log(
  `字体: ${honored}/${rows.length} 套命中自己声明的字体。` +
    (honored === rows.length
      ? "全部命中。"
      : "其余声明的是本机没有的字体（macOS 专属），等换上仓库里已自托管的替代字体。"),
);

process.exit(errors.length || fontErrors.length ? 1 : 0);
