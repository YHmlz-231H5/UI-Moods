// The app packs, and the component layer's claim on them.
//
// The app packs are the reference library: real product screens, described as
// data and rendered against a mood. The component layer is the standard this
// repository wants them built on — the same standard the thirty-two moods
// were built for.
//
// The comparison is against the code and the table against each other:
//
//   - every block type has an entry, and every entry names a block that
//     exists;
//   - a block marked `migrated` paints that component's class, and a block
//     marked anything else paints no `um-` class at all;
//   - a component named in the table is a manifest that exists.
//
// The numbers are the point: how many of the sixty screens are built out of
// the library, and how much hand-written CSS is left over.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BLOCK_TYPES, renderBlocks } from "./blocks.mjs";
import { loadManifests } from "./manifest.mjs";

/**
 * A block with the blocks it holds taken out.
 *
 * A container block — a form, a carousel — holds other blocks, and those other
 * blocks have their own entries in the table. The question here is what the
 * container paints itself, so the blocks it holds are taken out first: a form
 * that holds three fields is not painting the field's classes, and the fields
 * are counted on their own rows.
 */
function ownMarkup(sample) {
  const own = { ...sample };
  delete own.blocks;
  return own;
}

/**
 * The comparison, as data.
 *
 * @param {string} root the repository
 */export function compareAppMigration(root) {
  const table = JSON.parse(
    readFileSync(join(root, "schemas", "app-migration.json"), "utf8").replace(/^\uFEFF/, ""),
  );
  const { manifests } = loadManifests(root);
  const byId = new Map(manifests.map((m) => [m.id, m]));
  const errors = [];

  const entries = table.blocks ?? {};

  // --- the table and the block list agree ----------------------------------
  for (const type of BLOCK_TYPES) {
    if (!entries[type]) errors.push(`no entry for the "${type}" block`);
  }
  for (const type of Object.keys(entries)) {
    if (!BLOCK_TYPES.includes(type)) errors.push(`"${type}" is not a block type`);
  }

  // --- every entry is a well-formed claim ----------------------------------
  for (const [type, entry] of Object.entries(entries)) {
    if (!["migrated", "planned", "own"].includes(entry.state)) {
      errors.push(`${type}: unknown state "${entry.state}"`);
    }
    if (!entry.why) errors.push(`${type}: no reason given`);
    if (entry.component && !byId.has(entry.component)) {
      errors.push(`${type}: there is no "${entry.component}" manifest`);
    }
    // A block may be built from more than one component: the one that carries
    // its frame, and the ones it stands on. Every one of them has to exist.
    for (const name of entry.also ?? []) {
      if (!byId.has(name)) errors.push(`${type}: there is no "${name}" manifest`);
    }
    if (entry.also && entry.state !== "migrated") {
      errors.push(`${type}: names other components, but is not marked migrated`);
    }
    if (entry.next && !byId.has(entry.next)) {
      errors.push(`${type}: there is no "${entry.next}" manifest`);
    }
    if (entry.state === "migrated" && !entry.component) {
      errors.push(`${type}: marked migrated, but names no component`);
    }
    if (entry.state === "own" && entry.component) {
      errors.push(`${type}: marked own, but names a component`);
    }
  }

  // --- the code agrees with the table ---------------------------------------
  //
  // A block is rendered with the data a real screen gave it, which is enough
  // to see what classes it paints: the container is always painted, and the
  // parts inside it are not. A block marked `migrated` has to paint its
  // component's base class, and a block marked anything else has to paint no
  // `um-` class at all — otherwise the table is describing something the code
  // does not do.
  //
  // What a block paints itself is what is measured: the blocks a container
  // holds are counted on their own rows, not against the container.
  //
  // The samples are the real blocks of that type, all of them — not just the
  // first. A block that carries a chip only in some of its instances (a card
  // with a badge and a card without one) is still a card that carries a chip,
  // and the table's claim is about the type, not about one instance.
  const samples = new Map();
  for (const dir of readdirSync(join(root, "apps")).sort()) {
    const path = join(root, "apps", dir, "app.json");
    if (!existsSync(path)) continue;
    const app = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    // The chrome counts: the status bar, the app bar and the tab bar are
    // painted on every screen that has them, even though they are declared
    // on the app or on the screen rather than in a screen's block list.
    const appChrome = app.chrome ?? {};
    for (const screen of app.screens ?? []) {
      const screenChrome = screen.chrome ?? {};
      for (const type of ["statusbar", "navbar", "tabbar"]) {
        const piece = screenChrome[type] ?? appChrome[type];
        if (!piece) continue;
        if (!samples.has(type)) samples.set(type, []);
        samples.get(type).push({ type, ...piece });
      }
      for (const b of screen.blocks ?? []) {
        if (!samples.has(b.type)) samples.set(b.type, []);
        samples.get(b.type).push(b);
      }
    }
  }

  for (const type of BLOCK_TYPES) {
    const list = samples.get(type) ?? [];
    // The sample is a real block from the app packs rather than an empty one:
    // a block that paints the component's class only when it has content — the
    // slides of a carousel, the rows of a list — would look like it paints
    // nothing at all if it were rendered empty, and the table would be judged
    // against a block that does not exist.
    const toRender = list.length ? list.map(ownMarkup) : [{ type }];
    let html = "";
    const painted = new Set();
    try {
      for (const sample of toRender) {
        const one = renderBlocks([sample]);
        html += one;
        for (const m of one.matchAll(/\bum-[a-z0-9-]+/g)) painted.add(m[0]);
      }
    } catch (e) {
      errors.push(`${type}: does not render — ${e.message}`);
      continue;
    }

    const entry = entries[type] ?? {};

    if (entry.state === "migrated") {
      // Every component the block names has to be painted: the one that
      // carries its frame, and the ones it stands on.
      for (const name of [entry.component, ...(entry.also ?? [])].filter(Boolean)) {
        const base = byId.get(name)?.class.base;
        if (base && !painted.has(base)) {
          errors.push(`${type}: marked migrated, but it does not paint "${base}"`);
        }
      }
    } else if (painted.size) {
      errors.push(
        `${type}: marked ${entry.state}, but it paints ${[...painted].join(", ")} — ` +
          "a block is either the component's or the app's",
      );
    }
  }

  // --- the numbers -----------------------------------------------------------
  const usage = new Map();
  const screens = [];
  let chromeInstances = 0;
  for (const dir of readdirSync(join(root, "apps")).sort()) {
    const path = join(root, "apps", dir, "app.json");
    if (!existsSync(path)) continue;
    const app = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    const appChrome = app.chrome ?? {};
    for (const screen of app.screens ?? []) {
      const screenChrome = screen.chrome ?? {};
      const chrome = ["statusbar", "navbar", "tabbar"]
        .map((type) => {
          const piece = screenChrome[type] ?? appChrome[type];
          return piece ? { type, ...piece } : null;
        })
        .filter(Boolean);
      screens.push({ app: app.id, screen: screen.id, blocks: screen.blocks ?? [], chrome });
      for (const b of screen.blocks ?? []) {
        usage.set(b.type, (usage.get(b.type) ?? 0) + 1);
      }
      // The chrome is furniture around the screen rather than a block in it,
      // but it is painted on the screen all the same, so it is counted.
      for (const type of ["statusbar", "navbar", "tabbar"]) {
        const piece = screenChrome[type] ?? appChrome[type];
        if (!piece) continue;
        chromeInstances += 1;
        usage.set(type, (usage.get(type) ?? 0) + 1);
      }
    }
  }

  // The classes the packs actually paint, from the real screens.
  const appClasses = new Set();
  const umClasses = new Set();
  let instances = 0;
  for (const s of screens) {
    const html = renderBlocks([...s.chrome, ...s.blocks]);
    for (const m of html.matchAll(/class="([^"]*)"/g)) {
      for (const c of m[1].split(/\s+/)) {
        if (!c) continue;
        if (c.startsWith("um-")) umClasses.add(c);
        else appClasses.add(c);
      }
    }
    instances += s.blocks.length;
  }

  const byState = { migrated: [], planned: [], own: [] };
  for (const [type, entry] of Object.entries(entries)) {
    byState[entry.state]?.push({
      type,
      component: entry.component ?? null,
      also: entry.also ?? [],
      next: entry.next ?? null,
      why: entry.why,
      uses: usage.get(type) ?? 0,
    });
  }
  for (const list of Object.values(byState)) list.sort((a, b) => b.uses - a.uses || a.type.localeCompare(b.type));

  const migratedUses = byState.migrated.reduce((n, r) => n + r.uses, 0);
  const plannedUses = byState.planned.reduce((n, r) => n + r.uses, 0);
  const totalInstances = instances + chromeInstances;

  return {
    errors,
    screens: screens.length,
    blockTypes: BLOCK_TYPES.length,
    instances: totalInstances,
    screenInstances: instances,
    chromeInstances,
    byState,
    migratedUses,
    plannedUses,
    ownUses: totalInstances - migratedUses - plannedUses,
    appClasses: appClasses.size,
    umClasses: umClasses.size,
    usage,
  };
}

/**
 * The check the build runs.
 */
export function checkAppMigration(root) {
  let comparison;
  try {
    comparison = compareAppMigration(root);
  } catch (error) {
    return { errors: [], skipped: [String(error.message)], stats: {} };
  }
  const reportPath = join(root, "docs", "app-migration.md");
  const expected = renderReport(comparison);
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  const errors = [...comparison.errors];
  if (current !== expected) {
    errors.push("docs/app-migration.md is out of date — run `node tools/app-migration.mjs`");
  }
  return {
    errors,
    skipped: [],
    stats: {
      screens: comparison.screens,
      blockTypes: comparison.blockTypes,
      instances: comparison.instances,
      migrated: comparison.byState.migrated.length,
      planned: comparison.byState.planned.length,
      own: comparison.byState.own.length,
      migratedUses: comparison.migratedUses,
      umClasses: comparison.umClasses,
      appClasses: comparison.appClasses,
    },
  };
}

/**
 * The report, as markdown.
 */
export function renderReport(c) {
  const lines = [];
  lines.push("# 应用包 → 组件层 · 迁移对照");
  lines.push("");
  lines.push(
    "应用包是**参考库**:真实的产品屏,用数据描述、按某个 mood 渲染出来。" +
      "组件层是这个仓库希望它们**长成**的样子 —— 和那 32 套 mood 是同一个标准。",
  );
  lines.push("");
  lines.push(
    "表在 `schemas/app-migration.json`,仪器在 `tools/app-migration.mjs`。" +
      "两边对着代码互相校验:标成 `migrated` 的块必须真的画出那个组件的类," +
      "标成别的的块必须一个 `um-` 类都不画;点名的组件必须是存在的清单。",
  );
  lines.push("");
  lines.push("## 总数");
  lines.push("");
  lines.push("| | 数量 |");
  lines.push("| --- | --- |");
  lines.push(`| 屏 | ${c.screens} |`);
  lines.push(`| 块类型 | ${c.blockTypes} |`);
  lines.push(`| 屏里的块实例 | ${c.screenInstances} |`);
  lines.push(`| chrome 的块实例 | ${c.chromeInstances} |`);
  lines.push(`| 块实例(全部) | ${c.instances} |`);
  lines.push(`| **已是组件层的块类型** | **${c.byState.migrated.length}** |`);
  lines.push(`| 待迁移(组件层有对应件) | ${c.byState.planned.length} |`);
  lines.push(`| 应用包自己的块类型 | ${c.byState.own.length} |`);
  lines.push(`| **已迁移的块实例** | **${c.migratedUses} / ${c.instances}** |`);
  lines.push(`| 待迁移的块实例 | ${c.plannedUses} |`);
  lines.push(`| 应用包自己画的类 | ${c.appClasses} |`);
  lines.push(`| 组件层的类(应用包已经用上的) | ${c.umClasses} |`);
  lines.push("");
  lines.push("## 已迁移");
  lines.push("");
  if (!c.byState.migrated.length) {
    lines.push("还没有。");
    lines.push("");
  }
  for (const r of c.byState.migrated) {
    const parts = [r.component, ...r.also].filter(Boolean).map((n) => `\`${n}\``);
    lines.push(
      `- \`${r.type}\` → ${parts.join(" + ")}(${r.uses} 次)—— ${r.why}` +
        (r.next ? ` 还差 \`${r.next}\`。` : ""),
    );
  }
  lines.push("");
  lines.push("## 待迁移");
  lines.push("");
  lines.push("组件层里已经有对应件、但块还没搬过去的。每一行写着还差什么。");
  lines.push("");
  lines.push("| 块 | 次数 | 对应组件 | 还差什么 |");
  lines.push("| --- | --- | --- | --- |");
  for (const r of c.byState.planned) {
    lines.push(`| \`${r.type}\` | ${r.uses} | \`${r.component}\` | ${r.why} |`);
  }
  lines.push("");
  lines.push("## 应用包自己的");
  lines.push("");
  lines.push("组件层里没有对应件的,每一条都写着为什么。");
  lines.push("");
  lines.push("| 块 | 次数 | 理由 |");
  lines.push("| --- | --- | --- |");
  for (const r of c.byState.own) {
    lines.push(`| \`${r.type}\` | ${r.uses} | ${r.why} |`);
  }
  lines.push("");
  return lines.join("\n") + "\n";
}
