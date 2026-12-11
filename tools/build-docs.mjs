#!/usr/bin/env node
// build-docs — the component documentation site.
//
// One page per component, plus an overview. Every page is generated from the
// component's manifest: the examples, the API tables, the class names, the
// accessibility notes. Nothing on a page is written by hand, which is the
// whole point — a documentation page that is hand-written is a second copy of
// the component, and the two copies drift.
//
// The site lives at `site/`. The pages are plain HTML: they load the
// component layer and one theme file, exactly the way a consumer would.
//
//   site/index.html               the overview
//   site/component/<id>.html      one page per component
//   site/assets/site.css          the site's own chrome
//   site/assets/site.js           the site's own behaviour
//
// The chrome's own source lives in `tools/site/`, and this script copies it
// into `site/assets/`. Nothing under `site/` is ever edited by hand: it is
// all generated from here.

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadManifests, CATEGORIES, modifierClass, partClass } from "./lib/manifest.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = join(root, "site");
const chromeDir = join(root, "tools", "site");

const { manifests, problems } = loadManifests(root);
if (problems.length) {
  for (const p of problems) console.error(`docs: ${p}`);
  console.log(`docs: FAIL (${problems.length} errors)`);
  process.exit(1);
}

const themesIndex = JSON.parse(readFileSync(join(root, "themes", "index.json"), "utf8").replace(/^\uFEFF/, ""));
const allThemes = themesIndex.themes.map((t) => ({
  id: t.id,
  name: t.name,
  nameZh: t.nameZh ?? "",
  appearance: t.appearance ?? "light",
}));
const themes = {
  light: allThemes.filter((t) => t.appearance !== "dark").map((t) => t.id),
  dark: allThemes.filter((t) => t.appearance === "dark").map((t) => t.id),
};
const defaultTheme = themes.dark[0] ?? themes.light[0] ?? "neon";

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8").replace(/^\uFEFF/, ""));
const version = pkg.version ?? "0.0.0";
const repoUrl = (pkg.repository?.url ?? "").replace(/^git\+/, "").replace(/\.git$/, "");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The class column of the API table. */
function classCells(m) {
  const rows = [];
  rows.push([`<code>${esc(m.class.base)}</code>`, "The base class. Every instance carries it."]);
  for (const v of m.variants ?? []) {
    rows.push([`<code>${esc(modifierClass(m, v.id))}</code>`, v.name ?? v.id]);
  }
  for (const s of m.sizes ?? []) {
    rows.push([`<code>${esc(modifierClass(m, s.id))}</code>`, `Size: ${s.id}`]);
  }
  for (const p of m.parts ?? []) {
    rows.push([`<code>${esc(partClass(m, p.id))}</code>`, p.name ?? p.id]);
  }
  for (const s of m.states ?? []) {
    if (s.selector) {
      rows.push([`<code>${esc(s.selector)}</code>`, s.name ?? s.id]);
    }
  }
  return rows;
}

function table(headers, rows) {
  if (!rows.length) return "";
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = rows
    .map((cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("\n      ");
  return `<table class="api">
      <thead><tr>${head}</tr></thead>
      <tbody>
      ${body}
      </tbody>
    </table>`;
}

/**
 * The API table, in a frame that can scroll.
 *
 * A class name is one word and does not break, so a table of them is wider
 * than a phone. The table scrolls inside its own frame rather than pushing
 * the page wide, and the frame is given the keyboard: a scrollable region
 * the keyboard cannot reach is a region the keyboard cannot read.
 */
function apiTable(headers, rows, label) {
  const html = table(headers, rows);
  if (!html) return "";
  return `<div class="api-scroll" tabindex="0" role="group" aria-label="${esc(label)}">
      ${html}
    </div>`;
}

/**
 * A titled section — but only if it has something to say.
 *
 * A heading with an empty table under it is worse than no heading: the reader
 * scrolls to "Events", finds nothing, and concludes the component has no
 * events, which is a different claim from "this library does not use
 * events". So a section that has no rows is not written at all.
 *
 * The heading carries an id, because the page's table of contents points at
 * it and a link to a place that has no name is a link that goes nowhere.
 */
function section(title, html, id) {
  if (!html) return "";
  return `      <h2 class="site-heading" id="${esc(id)}">${esc(title)}</h2>\n${html}`;
}

/**
 * Give a copy of a component's markup an identity of its own.
 *
 * The site shows a component more than once — once as an example, once in the
 * preview at the top of the page, once in each of the thirty-two skins — and
 * an id written down twice is a document that lies about where a thing is. A
 * copy that points at a label, a panel or a radio group has to have those
 * references taken with it, or the copy talks about the original.
 *
 * A radio group is named, and the name is what makes it a group: two copies
 * of the same group sharing one name are one group, and picking an option in
 * one copy clears the option in the other. So the name is given a suffix of
 * its own.
 */
function reidentify(markup, suffix) {
  const ids = new Set();
  for (const m of markup.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
  if (!ids.size && !/\sname="/.test(markup)) return markup;

  let out = markup.replace(/\sid="([^"]+)"/g, (whole, id) =>
    ids.has(id) ? ` id="${id}--${suffix}"` : whole,
  );
  for (const attr of [
    "for",
    "aria-controls",
    "aria-labelledby",
    "aria-describedby",
    "aria-owns",
    "aria-activedescendant",
    "aria-errormessage",
    "aria-details",
    "aria-flowto",
    "headers",
    "list",
  ]) {
    out = out.replace(new RegExp(`\\s${attr}="([^"]*)"`, "g"), (whole, value) => {
      const tokens = value
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => (ids.has(token) ? `${token}--${suffix}` : token));
      return ` ${attr}="${tokens.join(" ")}"`;
    });
  }
  out = out.replace(/\sname="([^"]+)"/g, (whole, value) => ` name="${value}--${suffix}"`);
  return out;
}

/**
 * The component links in the sidebar.
 *
 * The prefix is not the same on every page: the overview sits one level
 * below the package root and links to `component/<id>.html`, while a
 * component page sits one level deeper and links to `../component/<id>.html`.
 * The overview used to link with the deeper prefix, so every one of its
 * ninety links pointed one directory too high and came back 404.
 */
function sidebar(activeId, siblingPrefix) {
  const groups = CATEGORIES.map((c) => {
    const items = manifests.filter((m) => m.category === c.id);
    if (!items.length) return "";
    const links = items
      .map(
        (m) =>
          `<li><a href="${siblingPrefix}${m.id}.html" data-name="${esc(`${m.name} ${m.nameZh ?? ""} ${m.id}`)}"${m.id === activeId ? ' aria-current="page"' : ""}>${esc(m.name)}${m.nameZh ? ` <span class="meta">${esc(m.nameZh)}</span>` : ""}</a></li>`,
      )
      .join("\n          ");
    return `<div class="site-sidebar__group">
        <h2 class="site-sidebar__title">${esc(c.name)} · ${esc(c.nameZh)}</h2>
        <ul class="site-sidebar__list">
          ${links}
        </ul>
      </div>`;
  }).join("\n      ");
  return groups;
}

/**
 * The header, with the way out of the documentation site.
 *
 * `home` is the registry home the preview server serves at `/`, `gallery` is
 * the mood gallery, and `site` is the overview of this documentation. Each
 * page passes the prefixes that reach them from where it sits.
 */
function header(depthPrefix, paths) {
  return `<header class="site-header">
      <a class="site-header__brand" href="${depthPrefix}index.html">UI Moods<span>Component Library</span></a>
      <nav class="site-nav" aria-label="Sections">
        <a class="site-nav__link" href="${paths.home}index.html">库首页</a>
        <a class="site-nav__link" href="${paths.gallery}gallery.html">风格画廊</a>
        <a class="site-nav__link is-current" href="${paths.site}index.html">组件文档站</a>
      </nav>
      <div class="site-header__spacer"></div>
      <div class="switcher">
        <label class="switcher__label" for="um-theme-picker">Theme</label>
        <span class="switcher__field">
          <select class="switcher__select" id="um-theme-picker"></select>
        </span>
      </div>
    </header>`;
}

/**
 * The right rail: the thirty-two skins as a quick switch, with the page's own
 * table of contents under them.
 *
 * The skins are the one thing this site has that a two-skin documentation set
 * does not: a reader who is looking at a component wants to see it in the
 * skin they use, not only in the one the page happened to load with. Every
 * chip is a real theme scope, so the colour on the chip is that skin's own
 * brand colour and not a picture of it.
 */
function rail(toc, skins) {
  const chips = skins
    .map(
      (t) => `<button type="button" class="skin__chip" data-theme="${esc(t.id)}" aria-current="false" title="${esc(`${t.name} · ${t.nameZh}`)}">
            <span class="skin__dot" data-um-theme="${esc(t.id)}"></span>
            <span class="skin__name">${esc(t.nameZh || t.name)}</span>
          </button>`,
    )
    .join("");
  const items = (toc ?? [])
    .map(
      (t) =>
        `<li class="rail__item${t.depth ? " rail__item--deep" : ""}"><a class="rail__link" href="#${esc(t.id)}">${esc(t.text)}</a></li>`,
    )
    .join("");
  return `<aside class="site-rail">
      <section class="rail__block">
        <h2 class="rail__title">皮肤 <span class="meta">${skins.length}</span></h2>
        <div class="skin__grid" role="group" aria-label="快速切换皮肤">${chips}</div>
        <p class="rail__hint">点击即时换肤，无刷新。<kbd>[</kbd> <kbd>]</kbd> 可逐套切换。</p>
      </section>
      ${toc && toc.length ? `<nav class="rail__toc" aria-label="本页目录">
        <h2 class="rail__title">本页目录</h2>
        <ul class="rail__list">${items}</ul>
      </nav>` : ""}
    </aside>`;
}

/**
 * The way from one component to the next, and the way back.
 *
 * A documentation page that is the end of the road leaves the reader to type a
 * URL, which is not a way out — it is a way to lose the thread.
 */
function pager(prev, next, prefix) {
  if (!prev && !next) return "";
  const cell = (item, dir) =>
    item
      ? `<a class="pager__cell pager__cell--${dir}" href="${prefix}${item.id}.html">
            <span class="pager__dir">${dir === "prev" ? "上一个" : "下一个"}</span>
            <span class="pager__name">${esc(item.name)}${item.nameZh ? ` <span class="meta">${esc(item.nameZh)}</span>` : ""}</span>
          </a>`
      : `<span class="pager__cell pager__cell--${dir} is-empty"></span>`;
  return `<nav class="pager" aria-label="组件翻页">
        ${cell(prev, "prev")}
        ${cell(next, "next")}
      </nav>`;
}

/**
 * The footer: where the source of this component is, and what version of the
 * library the page was written against.
 *
 * A page that shows a class name but not where the class name is written down
 * leaves the reader to grep the whole package for it.
 */
function footer(m, depthPrefix) {
  const src = `${depthPrefix}components/${m.id}/${m.style ?? "style.css"}`;
  const manifest = `${depthPrefix}components/${m.id}/manifest.json`;
  const repo = repoUrl
    ? `<a href="${esc(repoUrl)}/blob/main/components/${esc(m.id)}/manifest.json" rel="noreferrer noopener">GitHub</a>`
    : "";
  return `<footer class="site-foot">
      <p class="site-foot__row">
        <span class="site-foot__label">源码</span>
        <a href="${esc(src)}"><code>components/${esc(m.id)}/${esc(m.style ?? "style.css")}</code></a>
        <a href="${esc(manifest)}"><code>manifest.json</code></a>
        ${repo}
      </p>
      <p class="site-foot__row meta">ui-moods v${esc(version)} · 本页由 manifest 生成 · ${esc(allThemes.length)} 套皮肤</p>
    </footer>`;
}

function page({ title, description, depthPrefix, paths, body, activeId, toc, railHtml }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)} · UI Moods</title>
  <meta name="description" content="${esc(description)}" />

  <!-- The two files that make the whole thing work.
       The first is the library; the second carries all thirty-two moods at
       once, so the picker below changes an attribute instead of loading a
       file — the switch has no network request to wait for.

       The faces come first: the moods declare typefaces, and the typefaces
       are self-hosted in fonts/. Without this the site paints in whatever
       the machine happens to have, which is not what the moods say. -->
  <link rel="stylesheet" href="${depthPrefix}fonts/fonts.css" />
  <link rel="stylesheet" id="um-theme" href="${depthPrefix}themes/all.css" />
  <link rel="stylesheet" href="${depthPrefix}components/um-components.css" />
  <link rel="stylesheet" href="${depthPrefix}site/assets/site.css" />
</head>
<body>
  ${header(depthPrefix, paths)}
  <div class="site-body">
    <nav class="site-sidebar" aria-label="Components">
      <div class="site-sidebar__search">
        <input id="site-search" class="site-search__input" type="search" placeholder="搜索组件 / 组件名" aria-label="搜索组件" autocomplete="off" />
        <p class="site-sidebar__empty" hidden>没有匹配的组件</p>
      </div>
      ${sidebar(activeId, paths.sibling)}
    </nav>
    <main class="site-main">
${body}
    </main>
    ${railHtml ?? ""}
  </div>

  <script>window.UM_THEMES = ${JSON.stringify(themes)};
  window.UM_DEFAULT_THEME = ${JSON.stringify(defaultTheme)};
  window.UM_ALL_THEMES = ${JSON.stringify(allThemes)};</script>
  <script src="${depthPrefix}themes/switcher.js"></script>
  <script src="${depthPrefix}site/assets/site.js"></script>
</body>
</html>
`;
}

// --- the overview -----------------------------------------------------------
const cards = CATEGORIES.map((c) => {
  const items = manifests.filter((m) => m.category === c.id);
  if (!items.length) return "";
  const cells = items
    .map(
      (m) => `<a class="card" href="component/${m.id}.html">
        <span class="card__name">${esc(m.name)} ${m.nameZh ? `<span class="card__zh">${esc(m.nameZh)}</span>` : ""}</span>
        <span class="card__summary">${esc(m.summary)}</span>
      </a>`,
    )
    .join("\n      ");
  return `<h2 class="site-heading" id="${c.id}">${esc(c.name)} · ${esc(c.nameZh)} <span class="meta">${items.length}</span></h2>
    <div class="grid">
      ${cells}
    </div>`;
}).join("\n");

const overviewToc = CATEGORIES.filter((c) => manifests.some((m) => m.category === c.id)).map((c) => ({
  id: c.id,
  text: `${c.name} · ${c.nameZh}`,
}));

const overviewBody = `      <div class="site-hero">
        <div class="site-hero__text">
          <h1 class="site-title">Component Library</h1>
          <p class="lede">
            One component implementation, ${allThemes.length} skins. Every value on this
            page comes from <code>--um-*</code> variables; which values those hold is decided
            entirely by the theme file linked above.
          </p>
          <p class="meta">
            ${manifests.length} components documented. Every page is generated from the
            component's <code>manifest.json</code> — the examples, the API tables and the
            class names all come from one file.
          </p>
          <div class="note">
            <strong>Use it:</strong> link <code>components/um-components.css</code> and one
            <code>themes/&lt;id&gt;.css</code>, then write the classes.
            There is no build step and no JavaScript in the library.
          </div>
        </div>
        <dl class="site-hero__facts">
          <div><dt>组件</dt><dd>${manifests.length}</dd></div>
          <div><dt>皮肤</dt><dd>${allThemes.length}</dd></div>
          <div><dt>版本</dt><dd>v${esc(version)}</dd></div>
        </dl>
      </div>
${cards}`;

const outDir = join(siteDir, "component");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
writeFileSync(join(siteDir, "index.html"), page({
  title: "Component Library",
  description: "UI Moods component library — one implementation, 32 skins.",
  depthPrefix: "../",
  paths: { home: "../", gallery: "../", site: "", sibling: "component/" },
  body: overviewBody,
  activeId: null,
  toc: overviewToc,
  railHtml: rail(overviewToc, allThemes),
}), "utf8");

// --- one page per component -------------------------------------------------
for (const m of manifests) {
  const toc = [];
  const examples = m.examples ?? [];

  // The example blocks. Each one shows the component, and keeps its own
  // markup behind a button, so the page can be read without the source being
  // in the way and the source can still be copied with one click.
  const exampleBlocks = examples
    .map((ex, i) => {
      const id = `ex-${i + 1}`;
      const codeId = `code-${id}`;
      return `      <div class="example" id="${id}">
        <div class="example__head">
          <div class="example__heading">
            <h3 class="example__title">${esc(ex.title)}${ex.titleZh ? ` <span class="meta">${esc(ex.titleZh)}</span>` : ""}</h3>
            ${ex.description || ex.descriptionZh ? `<p class="example__desc">${esc(ex.description ?? ex.descriptionZh)}</p>` : ""}
          </div>
          <div class="example__toolbar">
            <button type="button" class="example__toggle" aria-expanded="false" aria-controls="${codeId}">源码</button>
            <button type="button" class="example__copy" data-copy="${codeId}">复制</button>
          </div>
        </div>
        <div class="example__demo${ex.frame ? " example__demo--frame" : ""}">
${ex.markup}
        </div>
        <pre class="example__code" id="${codeId}" hidden><code>${esc(ex.markup.trim())}</code></pre>
      </div>`;
    })
    .join("\n");

  const propRows = (m.props ?? []).map((p) => [
    `<span class="api__name"><code>${esc(p.name)}</code></span>`,
    `<code>${esc(p.type)}${p.values ? ` = ${esc(p.values.join(" | "))}` : ""}</code>`,
    p.default ? `<code>${esc(p.default)}</code>` : "—",
    esc(p.description ?? p.descriptionZh ?? ""),
  ]);

  const slotRows = (m.slots ?? []).map((s) => [
    `<span class="api__name"><code>${esc(s.name)}</code></span>`,
    esc(s.description ?? s.descriptionZh ?? ""),
  ]);

  const eventRows = (m.events ?? []).map((e) => [
    `<span class="api__name"><code>${esc(e.name)}</code></span>`,
    esc(e.description ?? e.descriptionZh ?? ""),
  ]);

  const a11y = m.a11y ?? {};
  const a11yBlock = [
    a11y.role ? `<p><strong>Role:</strong> <code>${esc(a11y.role)}</code></p>` : "",
    a11y.keyboard?.length
      ? `<p><strong>Keyboard:</strong> ${a11y.keyboard.map((k) => `<code>${esc(k)}</code>`).join(" ")}</p>`
      : "",
    a11y.notes ? `<p>${esc(a11y.notes)}</p>` : "",
  ]
    .filter(Boolean)
    .join("\n        ");

  // The preview at the top of the page: the component itself, in the mood the
  // page is in. It is a copy, so it needs an identity of its own — the copy
  // must not answer to the same id as the example below it.
  const previewEx = examples.find((e) => !e.frame) ?? examples[0];
  const previewHtml = previewEx
    ? `        <div class="site-hero__demo">${reidentify(previewEx.markup, "hero")}</div>`
    : "";

  // The wall of skins: the same component in all thirty-two moods at once.
  // The markup is written down once, in a template, and copied into the
  // thirty-two cells when the page is read — so the page costs one copy of
  // the markup and not thirty-two.
  const stripSource = previewEx ? previewEx.markup : "";
  const stripCells = allThemes
    .map(
      (t) => `        <div class="skin-strip__cell" data-skin="${esc(t.id)}" data-skin-name="${esc(t.nameZh || t.name)}" data-um-theme="${esc(t.id)}">
          <span class="skin-strip__label">${esc(t.nameZh || t.name)}</span>
          <div class="skin-strip__demo"></div>
        </div>`,
    )
    .join("\n");

  const index = manifests.indexOf(m);
  const prev = index > 0 ? manifests[index - 1] : null;
  const next = index < manifests.length - 1 ? manifests[index + 1] : null;

  toc.push({ id: "examples", text: "示例" });
  if (classCells(m).length) toc.push({ id: "classes", text: "类名 Classes" });
  if (propRows.length) toc.push({ id: "props", text: "属性 Props" });
  if (slotRows.length) toc.push({ id: "slots", text: "插槽 Slots" });
  if (eventRows.length) toc.push({ id: "events", text: "事件 Events" });
  toc.push({ id: "a11y", text: "无障碍 Accessibility" });
  toc.push({ id: "skins", text: "全部皮肤" });

  const body = `      <div class="site-hero">
        <div class="site-hero__text">
          <p class="site-hero__crumb">${esc(CATEGORIES.find((c) => c.id === m.category)?.name ?? m.category)} · ${esc(CATEGORIES.find((c) => c.id === m.category)?.nameZh ?? "")}</p>
          <h1 class="site-title">${esc(m.name)}${m.nameZh ? ` <span class="meta">${esc(m.nameZh)}</span>` : ""}</h1>
          <p class="lede">${esc(m.summary)}</p>
          <p class="meta">
            <span class="tag">${esc(m.element)}</span>
            <span class="tag">${esc(m.category)}</span>
            ${m.since ? `<span class="tag">since ${esc(m.since)}</span>` : ""}
          </p>
        </div>
        <div class="site-hero__preview">
          <p class="site-hero__preview-label">实时预览 · 随右侧皮肤切换即时变化</p>
${previewHtml}
        </div>
      </div>
${m.notes ? `      <div class="note">${esc(m.notes)}</div>\n` : ""}
      <h2 class="site-heading" id="examples">示例 <span class="meta">${examples.length}</span></h2>
${exampleBlocks}
${section("Classes", apiTable(["Class", "Meaning"], classCells(m), "类名表"), "classes")}
${section("Props", apiTable(["Name", "Type", "Default", "Description"], propRows, "属性表"), "props")}
${section("Slots", apiTable(["Name", "Description"], slotRows, "插槽表"), "slots")}
${section("Events", apiTable(["Name", "Description"], eventRows, "事件表"), "events")}
      <h2 class="site-heading" id="a11y">Accessibility</h2>
${a11yBlock ? `      ${a11yBlock}\n` : "      <p class=\"meta\">No specific requirements beyond the native element's.</p>\n"}
      <h2 class="site-heading" id="skins">全部皮肤 <span class="meta">${allThemes.length}</span></h2>
      <p class="meta">同一个组件，在全部 ${allThemes.length} 套皮肤下并排的样子。右上角的皮肤按钮会立刻换掉整页的配色。</p>
      <div class="skin-strip">
        <template class="skin-strip__source">${stripSource}</template>
        <div class="skin-strip__grid">
${stripCells}
        </div>
      </div>
${pager(prev, next, "")}
${footer(m, "../../")}`;

  writeFileSync(join(outDir, `${m.id}.html`), page({
    title: m.name,
    description: m.summary,
    depthPrefix: "../../",
    paths: { home: "../../", gallery: "../../", site: "../", sibling: "../component/" },
    body,
    activeId: m.id,
    toc,
    railHtml: rail(toc, allThemes),
  }), "utf8");
}

// --- the site's own chrome, copied from its source -------------------------
// The chrome is written in `tools/site/`, because `site/` is generated and is
// never edited by hand. The two files are copied, not transformed: what the
// page shows is what the source says.
const assetsDir = join(siteDir, "assets");
if (!existsSync(assetsDir)) mkdirSync(assetsDir, { recursive: true });
for (const file of ["site.css", "site.js"]) {
  copyFileSync(join(chromeDir, file), join(assetsDir, file));
}

// --- the old single-page browser becomes a pointer ---------------------------
const pointer = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="refresh" content="0; url=../site/index.html" />
  <title>UI Moods · Component Library</title>
</head>
<body>
  <p>The component browser moved to <a href="../site/index.html">site/index.html</a> — it is now one page per component, generated from each component's manifest.</p>
</body>
</html>
`;
writeFileSync(join(root, "components", "index.html"), pointer, "utf8");

console.log(`site: ${manifests.length} component pages + overview`);
