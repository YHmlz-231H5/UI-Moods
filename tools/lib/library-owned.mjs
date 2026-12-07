// The library-owned components: the ones neither Element Plus nor Arco Design
// has a counterpart for.
//
// Two tables decide who is measured against what:
//
//   schemas/ep-parity.json     a manifest names the Element Plus components it
//                              covers; an empty list means Element Plus has
//                              nothing to compare it against
//   schemas/arco-parity.json   the same, for Arco Design
//
// A component with an empty list in both is a component this library owns
// outright. It is public — a host may use it — but there is no other
// library's API to hold it to, so what holds it is this library's own rule.
// `schemas/library-owned.json` records that membership and says why each one
// is there.
//
// This module keeps the two ends of that sentence together. A component
// listed as owned must have no counterpart in either table, and a component
// with no counterpart in either table must be listed. Either half on its own
// is a hole: a component can drift out of the tables and stop being measured
// by anything, and that is exactly what this class exists to prevent.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadManifests } from "./manifest.mjs";

/** Read a JSON file, with or without a byte order mark. */
function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

/** The ids the two parity tables compare against other libraries. */
export function readParity(root) {
  const ep = readJson(join(root, "schemas", "ep-parity.json"));
  const arco = readJson(join(root, "schemas", "arco-parity.json"));
  return {
    ep: ep.components ?? {},
    arco: arco.components ?? {},
  };
}

/** The registered membership. */
export function readOwned(root) {
  const path = join(root, "schemas", "library-owned.json");
  if (!existsSync(path)) return null;
  return readJson(path);
}

/**
 * The classification: which components are the library's own, which are
 * measured against another library, and everything wrong with either answer.
 */
export function compareOwned(root) {
  const problems = [];
  const note = (message) => problems.push(message);

  const parity = readParity(root);
  const registry = readOwned(root);
  const { manifests } = loadManifests(root);
  const componentIds = manifests.map((m) => m.id);

  if (!registry) {
    return {
      problems: ["schemas/library-owned.json is missing"],
      owned: [],
      aligned: [],
      total: componentIds.length,
    };
  }

  const registered = registry.components ?? {};

  // --- the registered ones --------------------------------------------------
  for (const [id, entry] of Object.entries(registered)) {
    if (!componentIds.includes(id)) {
      note(`schemas/library-owned.json lists "${id}", which is not a component`);
      continue;
    }
    if (!parity.ep[id]) {
      note(`schemas/library-owned.json lists "${id}", but schemas/ep-parity.json has no entry for it`);
    } else if ((parity.ep[id].ep ?? []).length) {
      note(
        `schemas/library-owned.json lists "${id}", but it has an Element Plus ` +
          `counterpart (${parity.ep[id].ep.join(", ")}); it is measured against that, not against this library's own rule`,
      );
    }
    if (!parity.arco[id]) {
      note(`schemas/library-owned.json lists "${id}", but schemas/arco-parity.json has no entry for it`);
    } else if ((parity.arco[id].arco ?? []).length) {
      note(
        `schemas/library-owned.json lists "${id}", but it has an Arco counterpart ` +
          `(${parity.arco[id].arco.join(", ")}); it is measured against that, not against this library's own rule`,
      );
    }
    if (!entry || typeof entry.why !== "string" || !entry.why.trim()) {
      note(`schemas/library-owned.json lists "${id}" without saying why it is the library's own`);
    }
  }

  // --- the ones nobody answered for -----------------------------------------
  const owned = [];
  const aligned = [];
  for (const id of componentIds) {
    const ep = parity.ep[id]?.ep ?? [];
    const arco = parity.arco[id]?.arco ?? [];
    if (!parity.ep[id]) {
      note(`schemas/ep-parity.json has no entry for "${id}"`);
    }
    if (!parity.arco[id]) {
      note(`schemas/arco-parity.json has no entry for "${id}"`);
    }
    if (ep.length === 0 && arco.length === 0) {
      if (!registered[id]) {
        note(
          `"${id}" has no Element Plus counterpart and no Arco counterpart, so it is ` +
            `the library's own — but schemas/library-owned.json does not list it`,
        );
      } else {
        owned.push({ id, why: registered[id]?.why ?? "" });
      }
    } else {
      if (registered[id]) {
        note(`"${id}" is listed as the library's own, but it does have a counterpart`);
      }
      aligned.push({ id, ep, arco });
    }
  }

  return { problems, owned, aligned, total: componentIds.length };
}

/**
 * The report, as markdown.
 */
export function renderOwnedReport(comparison) {
  const { owned, aligned, total } = comparison;
  const lines = [];
  lines.push("# 库自有组件");
  lines.push("");
  lines.push(
    "这些组件在 Element Plus 与 Arco Design 里**都没有**对应物。它们是公开的 —— 宿主可以直接用 —— " +
      "但没有别人的 API 表可以拿来量它们,所以量它们的是**本库自己的规矩**。",
  );
  lines.push("");
  lines.push(
    "有对应物的组件走另一条尺子:Element Plus 的 API 对照(`docs/ep-api-parity.md`)、" +
      "Arco 的组件覆盖(`docs/arco-coverage.md`)。**「0 差距」说的是有对应物的那 " +
      `${aligned.length} 个**,不是说这 ${owned.length} 个也对齐了 —— 它们没有可对齐的对象。`,
  );
  lines.push("");
  lines.push(
    `全部 **${total}** 个组件里,**${owned.length}** 个是库自有组件。登记表在 \`schemas/library-owned.json\`。`,
  );
  lines.push("");
  lines.push("| 组件 | 为什么是本库自己的 |");
  lines.push("| --- | --- |");
  for (const o of owned) lines.push(`| \`${o.id}\` | ${o.why} |`);
  lines.push("");
  lines.push("## 本库自己的规矩是什么");
  lines.push("");
  lines.push("- 清单与样式表必须一致:清单声明的每个类名都要有样式表画出来,样式表多出来的也要说得清;");
  lines.push(
    "- 组件层不许留颜色、圆角、字号字面量;尺寸的 px 只在 `schemas/component-allowlist.json` 白名单里;",
  );
  lines.push("- 组件读的每个变量都得有主题定义(`var(--um-*)`);");
  lines.push(
    "- 浏览器量过:方向(`audit-render rtl`)、键盘(`audit-render apps-keyboard`)、" +
      "无障碍(`audit-render a11y`)、像素对比度(`audit-pixel-contrast`)。",
  );
  lines.push("");
  lines.push(
    "带对应物的组件**同样**要守上面这些规矩 —— 库自有不是例外,只是多了一条尺子的问题:没有别人可对。",
  );
  lines.push("");
  return lines.join("\n");
}

/**
 * The check the build runs: the membership has to add up, and the report has
 * to match the sources — a stale report is a wrong report.
 */
export function checkOwned(root) {
  const comparison = compareOwned(root);
  const errors = [...comparison.problems];
  const reportPath = join(root, "docs", "library-owned.md");
  const expected = renderOwnedReport(comparison);
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  if (current !== expected) {
    errors.push("docs/library-owned.md is out of date — run `node tools/library-owned-check.mjs`");
  }
  return {
    errors,
    owned: comparison.owned,
    aligned: comparison.aligned,
    stats: {
      total: comparison.total,
      owned: comparison.owned.length,
      aligned: comparison.aligned.length,
    },
  };
}
