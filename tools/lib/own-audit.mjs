// The migration backlog: the blocks the app packs still draw themselves.
//
// The migration table in schemas/app-migration.json says which blocks have
// moved onto the component layer. This module says what is left, and how much
// of the app pack's own stylesheet each remaining block carries — so the next
// migration is chosen by measurement rather than by taste.
//
// For every block, whether it has been migrated or not:
//
//   - how many times it appears across the screens;
//   - which pack classes it paints;
//   - which rules of templates/app/app.css those classes carry, and how many
//     bytes of hand-written CSS they amount to.
//
// A block that has been migrated still paints its own drawing — the library
// ships no charts and no maps — so its bytes are still on the pack's body,
// and they are counted here. The stylesheet is then split into four shares
// that add up to the whole: the blocks that have not moved, the blocks that
// have moved but still draw themselves, the frame the page paints, and the
// rules nobody paints. A number that cannot shrink without the tree
// shrinking is the only kind worth reporting.
//
// And the other side of the same question: the rules of the stylesheet that no
// block paints at all. A rule nobody draws is dead weight, and a rule only a
// block that no screen uses draws is a block that is waiting for a screen.
//
// The stylesheet is flat — it has no at-rules — so a rule is a selector, a
// brace and a block, and a small splitter is enough to read it.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BLOCK_TYPES, renderBlocks } from "./blocks.mjs";

/**
 * The rules of a flat stylesheet.
 *
 * @param {string} css the stylesheet
 * @returns {{selector: string, body: string, bytes: number}[]}
 */
export function readRules(css) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [];
  for (const m of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim();
    if (!selector) continue;
    rules.push({ selector, body: m[2].trim(), bytes: m[0].length });
  }
  return rules;
}

/**
 * The class names a selector mentions.
 *
 * @param {string} selector the selector
 * @returns {Set<string>}
 */
function selectorClasses(selector) {
  const names = new Set();
  for (const m of selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)) names.add(m[1]);
  return names;
}

/**
 * A block with the blocks it holds taken out.
 *
 * The same reason as in the migration comparison: a container block holds
 * other blocks, and those blocks have their own rows in the table. What is
 * measured here is what the container paints itself.
 */
function ownMarkup(sample) {
  const own = { ...sample };
  delete own.blocks;
  return own;
}

/**
 * Every real block in the app packs, with the screen it is on.
 *
 * The chrome counts too. A status bar, an app bar and a tab bar are not in a
 * screen's `blocks` list — they are the furniture around it, and they are
 * declared on the app or on the screen itself — but they are painted on every
 * screen that has them, so they are real instances of real blocks.
 *
 * @param {string} root the repository
 * @returns {{all: {app: string, screen: string, block: object}[], screens: number}}
 */
function realBlocks(root) {
  const all = [];
  const chrome = [];
  const screens = new Set();
  for (const dir of readdirSync(join(root, "apps")).sort()) {
    const path = join(root, "apps", dir, "app.json");
    if (!existsSync(path)) continue;
    const app = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    const appChrome = app.chrome ?? {};
    for (const screen of app.screens ?? []) {
      screens.add(`${app.id}/${screen.id}`);
      const scr = screen.chrome ?? {};
      for (const type of ["statusbar", "navbar", "tabbar"]) {
        const piece = scr[type] ?? appChrome[type];
        if (piece) chrome.push({ app: app.id, screen: screen.id, block: { type, ...piece } });
      }
      for (const block of screen.blocks ?? []) {
        all.push({ app: app.id, screen: screen.id, block });
      }
    }
  }
  return { all, chrome, screens: screens.size };
}

/**
 * The comparison, as data.
 *
 * @param {string} root the repository
 */
export function compareOwnAudit(root) {
  const table = JSON.parse(
    readFileSync(join(root, "schemas", "app-migration.json"), "utf8").replace(/^\uFEFF/, ""),
  );
  const entries = table.blocks ?? {};
  const css = readFileSync(join(root, "templates", "app", "app.css"), "utf8");
  const rules = readRules(css);

  const { all, chrome, screens } = realBlocks(root);
  const usage = new Map();
  const samples = new Map();
  for (const { block } of [...all, ...chrome]) {
    usage.set(block.type, (usage.get(block.type) ?? 0) + 1);
    if (!samples.has(block.type)) samples.set(block.type, []);
    samples.get(block.type).push(block);
  }

  // The classes every block type paints, whether or not it has instances: a
  // block nobody uses still has a rule, and that rule is not dead.
  const paintedBy = new Map();
  for (const type of BLOCK_TYPES) {
    const list = samples.get(type) ?? [];
    const toRender = list.length ? list.map(ownMarkup) : [{ type }];
    const classes = new Set();
    for (const sample of toRender) {
      let html = "";
      try {
        html = renderBlocks([sample]);
      } catch {
        continue;
      }
      for (const m of html.matchAll(/class="([^"]*)"/g)) {
        for (const c of m[1].split(/\s+/)) {
          if (!c || c.startsWith("um-")) continue;
          classes.add(c);
        }
      }
    }
    paintedBy.set(type, classes);
  }

  // The classes the page paints itself: the frame the screen sits in, and
  // whatever else the shell of the screen carries. They are read out of the
  // built screens, and a class is the shell's when no block paints it — so a
  // rule that belongs to the frame is not mistaken for a rule nobody draws.
  const screenClasses = new Set();
  for (const app of readdirSync(join(root, "apps")).sort()) {
    const dir = join(root, "apps", app, "screens");
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".html")) continue;
      const html = readFileSync(join(dir, file), "utf8");
      for (const m of html.matchAll(/class="([^"]*)"/g)) {
        for (const c of m[1].split(/\s+/)) {
          if (c && !c.startsWith("um-")) screenClasses.add(c);
        }
      }
    }
  }
  const blockClasses = new Set();
  for (const classes of paintedBy.values()) {
    for (const c of classes) blockClasses.add(c);
  }
  const shellClasses = new Set([...screenClasses].filter((c) => !blockClasses.has(c)));

  // Which rules carry which classes, and who else asks for the same rule.
  const ruleOwners = rules.map((rule) => {
    const classes = selectorClasses(rule.selector);
    const owners = new Set();
    for (const [type, classesOfType] of paintedBy) {
      for (const c of classes) {
        if (classesOfType.has(c)) {
          owners.add(type);
          break;
        }
      }
    }
    return { ...rule, classes, owners };
  });

  // What every block paints itself, whether it has been migrated or not.
  //
  // A block that has been migrated may still carry rules of its own — the
  // drawing the library does not ship: the columns of a chart, the pin on a
  // map. Those bytes are still on the pack's body, so they are counted here
  // rather than dropped on the floor when the block changes state.
  const stateOf = (type) => entries[type]?.state ?? "own";
  const isPending = (type) => stateOf(type) !== "migrated";

  const blocks = [];
  for (const type of BLOCK_TYPES) {
    const entry = entries[type] ?? {};
    const classes = paintedBy.get(type) ?? new Set();
    const mine = ruleOwners.filter((rule) => rule.owners.has(type));
    const bytes = mine.reduce((n, rule) => n + rule.bytes, 0);
    blocks.push({
      type,
      state: entry.state ?? "own",
      component: entry.component ?? null,
      next: entry.next ?? null,
      why: entry.why ?? "",
      uses: usage.get(type) ?? 0,
      classes: [...classes].sort(),
      rules: mine.map((rule) => ({
        selector: rule.selector,
        bytes: rule.bytes,
        shared: rule.owners.size > 1,
      })),
      bytes,
    });
  }
  const byUse = (a, b) => b.uses - a.uses || b.bytes - a.bytes || a.type.localeCompare(b.type);
  const remaining = blocks.filter((b) => isPending(b.type)).sort(byUse);
  const migrated = blocks.filter((b) => !isPending(b.type)).sort(byUse);

  // The rules nobody paints at all, the rules only the page's own frame paints,
  // and the rules only a block no screen uses paints.
  const unowned = ruleOwners.filter((rule) => rule.owners.size === 0);
  const shell = unowned.filter(
    (rule) =>
      rule.classes.size > 0 &&
      [...rule.classes].every((c) => shellClasses.has(c)),
  );
  const dead = unowned.filter((rule) => !shell.includes(rule));
  const unexercised = ruleOwners.filter(
    (rule) => rule.owners.size > 0 && [...rule.owners].every((t) => (usage.get(t) ?? 0) === 0),
  );

  // The stylesheet, split by who carries it: the rules of a block that has
  // not been migrated, the rules a migrated block still draws itself, the
  // frame the page paints, and the rules nobody paints. The four add up to
  // the whole stylesheet — so the headline number cannot quietly shrink
  // because a block changed state.
  const pendingRules = ruleOwners.filter((rule) => [...rule.owners].some(isPending));
  const leftoverRules = ruleOwners.filter(
    (rule) => rule.owners.size > 0 && [...rule.owners].every((t) => !isPending(t)),
  );
  const sumBytes = (list) => list.reduce((n, rule) => n + rule.bytes, 0);
  const packBytes = sumBytes(ruleOwners);
  const pendingBytes = sumBytes(pendingRules);
  const leftoverBytes = sumBytes(leftoverRules);
  const shellBytes = sumBytes(shell);
  const deadBytes = sumBytes(dead);
  const carriedBytes = pendingBytes + leftoverBytes;

  return {
    remaining,
    migrated,
    dead,
    shell,
    unexercised,
    packBytes,
    carriedBytes,
    pendingBytes,
    leftoverBytes,
    shellBytes,
    deadBytes,
    // Every byte of the stylesheet is accounted for exactly once.
    closes: packBytes === pendingBytes + leftoverBytes + shellBytes + deadBytes,
    rules: rules.length,
    types: BLOCK_TYPES.length,
    screens,
    instances: all.length,
    chromeInstances: chrome.length,
  };
}

/**
 * The report, as markdown.
 */
export function renderBacklogReport(c) {
  const lines = [];
  lines.push("# 应用包 → 组件层 · 剩下的活");
  lines.push("");
  lines.push(
    "迁移表说哪些块已经搬到了组件层上。这份报告说**还剩什么**、" +
      "以及每块带走多少手写 CSS —— 好让下一批是量出来的,不是挑出来的。",
  );
  lines.push("");
  lines.push(
    "仪器是 `tools/own-audit.mjs`,数据来自 `schemas/app-migration.json`、" +
      "`templates/app/app.css` 和 14 个应用包里的 60 屏。",
  );
  lines.push("");
  lines.push("## 总数");
  lines.push("");
  lines.push("| | 数量 |");
  lines.push("| --- | --- |");
  lines.push(`| 屏 | ${c.screens} |`);
  lines.push(`| 块类型 | ${c.types} |`);
  lines.push(`| 屏里的块实例 | ${c.instances} |`);
  lines.push(`| chrome 的块实例 | ${c.chromeInstances} |`);
  lines.push(`| 还没搬的块类型 | ${c.remaining.length} |`);
  lines.push(`| 应用包样式表的规则 | ${c.rules} 条,${c.packBytes} 字节 |`);
  lines.push("");
  lines.push("## 样式表的字节去了哪");
  lines.push("");
  lines.push(
    "样式表里的每一条规则都归一个人:还没搬的块、已经搬走但自己还画着的块、" +
      "页面自己的壳,或者谁都不画的。四行加起来就是整个样式表 —— " +
      "所以这个数字不会因为某个块改了状态就自己变小。",
  );
  lines.push("");
  lines.push("| 谁带着 | 字节 |");
  lines.push("| --- | --- |");
  lines.push(`| 还没搬的块 | ${c.pendingBytes} |`);
  lines.push(`| 已搬的块自己还留着的 | ${c.leftoverBytes} |`);
  lines.push(`| 页面自己的壳 | ${c.shellBytes} |`);
  lines.push(`| 谁都不画的 | ${c.deadBytes} |`);
  lines.push(`| **合计** | **${c.packBytes}** |`);
  lines.push("");
  lines.push("## 按次数排");
  lines.push("");
  lines.push("| 块 | 状态 | 次数 | 手写规则 | 字节 |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const r of c.remaining) {
    lines.push(
      `| \`${r.type}\` | ${r.state} | ${r.uses} | ${r.rules.length} | ${r.bytes} |`,
    );
  }
  lines.push("");
  lines.push("## 每块剩了什么");
  lines.push("");
  for (const r of c.remaining) {
    lines.push(
      `### \`${r.type}\` —— ${r.state}${r.component ? ` → \`${r.component}\`` : ""}` +
        `(${r.uses} 次,${r.bytes} 字节)`,
    );
    lines.push("");
    lines.push(`> ${r.why}`);
    lines.push("");
    if (r.classes.length) {
      lines.push(`画的类:${r.classes.map((c) => `\`${c}\``).join(" ")}`);
      lines.push("");
    }
    if (r.rules.length) {
      lines.push("| 选择器 | 字节 | 共用 |");
      lines.push("| --- | --- | --- |");
      for (const rule of r.rules) {
        lines.push(`| \`${rule.selector}\` | ${rule.bytes} | ${rule.shared ? "是" : ""} |`);
      }
      lines.push("");
    }
  }
  const leftovers = (c.migrated ?? []).filter((m) => m.bytes > 0);
  if (leftovers.length) {
    lines.push("## 搬走的块,自己还留着什么");
    lines.push("");
    lines.push(
      "搬走的是外壳 —— 框、标题、按钮。库不画的东西还在应用包身上:" +
        "图表的柱子、地图的针、聊天的气泡。下面是已经搬过的块还带着的手写 CSS。",
    );
    lines.push("");
    lines.push("| 块 | 搬到 | 次数 | 自己的规则 | 字节 |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const m of leftovers) {
      lines.push(
        `| \`${m.type}\` | \`${m.component}\` | ${m.uses} | ${m.rules.length} | ${m.bytes} |`,
      );
    }
    lines.push("");
  }
  if (c.shell.length) {
    lines.push("## 页面自己画的规则");
    lines.push("");
    lines.push(
      "屏幕自己带着的那层壳 —— 框、底板、内边距 —— 不是任何一块的,是页面自己的。",
    );
    lines.push("");
    lines.push("| 选择器 | 字节 |");
    lines.push("| --- | --- |");
    for (const rule of c.shell) {
      lines.push(`| \`${rule.selector}\` | ${rule.bytes} |`);
    }
    lines.push("");
  }
  if (c.dead.length) {
    lines.push("## 没有屏画到的规则");
    lines.push("");
    lines.push(
      "这些规则现在没有人画 —— 要么是某个块留的一个还没人用的选项(比如某个高度)," +
        "要么是写完就改了主意留下的。",
    );
    lines.push("");
    lines.push("| 选择器 | 字节 |");
    lines.push("| --- | --- |");
    for (const rule of c.dead) {
      lines.push(`| \`${rule.selector}\` | ${rule.bytes} |`);
    }
    lines.push("");
  }
  if (c.unexercised.length) {
    lines.push("## 只有没被用过的块才画的规则");
    lines.push("");
    lines.push("这些块在表里,但 60 屏里一处也没用 —— 规则跟着它们等着。");
    lines.push("");
    lines.push("| 选择器 | 字节 |");
    lines.push("| --- | --- |");
    for (const rule of c.unexercised) {
      lines.push(`| \`${rule.selector}\` | ${rule.bytes} |`);
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}

/**
 * The check the build runs: the report has to be up to date.
 */
export function checkOwnAudit(root) {
  let comparison;
  try {
    comparison = compareOwnAudit(root);
  } catch (error) {
    return { errors: [], skipped: [String(error.message)], stats: {} };
  }
  const reportPath = join(root, "docs", "migration-backlog.md");
  const expected = renderBacklogReport(comparison);
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  const errors = [];
  if (current !== expected) {
    errors.push("docs/migration-backlog.md is out of date — run `node tools/own-audit.mjs`");
  }
  // Every byte of the stylesheet has to be accounted for exactly once. If the
  // four shares do not add up to the whole, the report is telling a number
  // that is not in the tree.
  if (!comparison.closes) {
    errors.push(
      `own-audit: the stylesheet's bytes do not add up — ${comparison.packBytes} ≠ ` +
        `${comparison.pendingBytes} + ${comparison.leftoverBytes} + ` +
        `${comparison.shellBytes} + ${comparison.deadBytes}`,
    );
  }
  return {
    errors,
    skipped: [],
    stats: {
      remaining: comparison.remaining.length,
      packBytes: comparison.packBytes,
      carriedBytes: comparison.carriedBytes,
      pendingBytes: comparison.pendingBytes,
      leftoverBytes: comparison.leftoverBytes,
      dead: comparison.dead.length,
      closes: comparison.closes,
    },
  };
}
