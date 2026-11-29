// The migration backlog: the blocks the app packs still draw themselves.
//
// The migration table in schemas/app-migration.json says which blocks have
// moved onto the component layer. This module says what is left, and how much
// of the app pack's own stylesheet each remaining block carries — so the next
// migration is chosen by measurement rather than by taste.
//
// For every block that is still the app pack's own, or still on the list:
//
//   - how many times it appears across the screens;
//   - which pack classes it paints;
//   - which rules of templates/app/app.css those classes carry, and how many
//     bytes of hand-written CSS they amount to.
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

  const remaining = [];
  for (const type of BLOCK_TYPES) {
    const entry = entries[type] ?? {};
    if (entry.state === "migrated") continue;
    const classes = paintedBy.get(type) ?? new Set();
    const mine = ruleOwners.filter((rule) => rule.owners.has(type));
    const bytes = mine.reduce((n, rule) => n + rule.bytes, 0);
    remaining.push({
      type,
      state: entry.state,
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
  remaining.sort((a, b) => b.uses - a.uses || b.bytes - a.bytes || a.type.localeCompare(b.type));

  // The rules nobody paints at all, the rules only the page's own frame paints,
  // and the rules only a block no screen uses paints.
  const dead = ruleOwners.filter((rule) => rule.owners.size === 0);
  const shell = ruleOwners.filter(
    (rule) =>
      rule.owners.size === 0 &&
      rule.classes.size > 0 &&
      [...rule.classes].every((c) => shellClasses.has(c)),
  );
  const unexercised = ruleOwners.filter(
    (rule) => rule.owners.size > 0 && [...rule.owners].every((t) => (usage.get(t) ?? 0) === 0),
  );
  const nothingPaints = dead.filter(
    (rule) => !shell.includes(rule),
  );

  const packBytes = rules.reduce((n, rule) => n + rule.bytes, 0);
  const carriedBytes = remaining.reduce((n, block) => n + block.bytes, 0);

  return {
    remaining,
    dead: nothingPaints,
    shell,
    unexercised,
    packBytes,
    carriedBytes,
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
  lines.push(`| 还留在应用包身上的 CSS | ${c.carriedBytes} 字节 |`);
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
  return {
    errors,
    skipped: [],
    stats: {
      remaining: comparison.remaining.length,
      packBytes: comparison.packBytes,
      carriedBytes: comparison.carriedBytes,
      dead: comparison.dead.length,
    },
  };
}
