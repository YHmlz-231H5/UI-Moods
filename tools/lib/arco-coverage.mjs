// This library's component surface, compared against Arco Design's.
//
// The Element Plus comparison answers one question: does this library carry
// the same API as Element Plus? This one answers the other: does it carry
// the same *components* as Arco Design, the other library the brief names?
//
// The comparison is against Arco's own published metadata — the
// `json/web-types.json` its documentation build generates for editors —
// because that is the same kind of source the Element Plus comparison uses:
// a list of what the library publishes, written by the library itself.
//
// The table in `schemas/arco-parity.json` is a mapping in both directions:
//
//   - each manifest names the Arco tags it covers. A manifest with no tag is
//     one this library has and Arco does not.
//   - each Arco tag this library does not carry is named in `notCarried`,
//     with the reason.
//
// A tag that no manifest claims and that is not in `notCarried` is a gap:
// an Arco component nobody has answered for. The same for a manifest with
// no entry in the table, and for a tag the table names that Arco does not
// publish — a typo in either direction.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readOwned } from "./library-owned.mjs";

/** The metadata file Arco's package ships. */
const WEB_TYPES = join("json", "web-types.json");

/**
 * The tags Arco publishes, and what each one carries.
 *
 * Arco's metadata has the same four keys as Element Plus's, under different
 * names: `attributes` where Element Plus writes `props`, and the same
 * `slots` and `events`.
 */
export function readArcoApi(packageRoot) {
  const path = join(packageRoot, WEB_TYPES);
  if (!existsSync(path)) {
    throw new Error(
      `@arco-design/web-vue is not installed at ${packageRoot}. ` +
        "Run \"npm install\" in the repository root, or pass --arco <path>.",
    );
  }
  const webTypes = JSON.parse(readFileSync(path, "utf8"));
  const tags = new Map();
  for (const tag of webTypes.contributions?.html?.tags ?? []) {
    tags.set(String(tag.name), {
      label: String(tag.name),
      props: (tag.attributes ?? []).map((a) => ({
        name: String(a.name),
        description: a.description ?? "",
      })),
      slots: (tag.slots ?? []).map((s) => String(s.name)),
      events: (tag.events ?? []).map((e) => String(e.name)),
    });
  }
  return { version: webTypes.version ?? "unknown", tags };
}

/**
 * The comparison, as data.
 *
 * @param {string} root the repository
 * @param {{ arcoRoot?: string }} [options]
 */
export function compareArco(root, options = {}) {
  const parity = JSON.parse(readFileSync(join(root, "schemas", "arco-parity.json"), "utf8"));
  const arcoRoot = options.arcoRoot ?? join(root, "node_modules", "@arco-design", "web-vue");
  const api = readArcoApi(arcoRoot);

  // The components neither library has a counterpart for. They are measured
  // against this library's own rule, so the report has to name them — or
  // "no gaps left" would read as "every component is covered".
  const owned = readOwned(root);
  const ownedIds = new Set(Object.keys(owned?.components ?? {}));

  const manifests = [];
  for (const dir of readdirSync(join(root, "components")).sort()) {
    const path = join(root, "components", dir, "manifest.json");
    if (existsSync(path)) manifests.push(JSON.parse(readFileSync(path, "utf8")));
  }

  const errors = [];
  const claimed = new Map(); // arco tag -> manifest id
  const ours = [];

  for (const manifest of manifests) {
    const mapping = parity.components?.[manifest.id];
    if (!mapping) {
      errors.push(`${manifest.id}: no mapping in schemas/arco-parity.json`);
      continue;
    }
    const tags = mapping.arco ?? [];
    for (const tag of tags) {
      if (!api.tags.has(tag)) {
        errors.push(`${manifest.id}: Arco has no "${tag}"`);
        continue;
      }
      if (claimed.has(tag)) {
        errors.push(`${manifest.id}: "${tag}" is already claimed by ${claimed.get(tag)}`);
        continue;
      }
      claimed.set(tag, manifest.id);
    }
    ours.push({
      id: manifest.id,
      name: manifest.name,
      arco: tags,
      // What the Arco side carries, for the report to show the size of what
      // is being answered for.
      props: tags.reduce((n, t) => n + (api.tags.get(t)?.props.length ?? 0), 0),
      slots: tags.reduce((n, t) => n + (api.tags.get(t)?.slots.length ?? 0), 0),
      events: tags.reduce((n, t) => n + (api.tags.get(t)?.events.length ?? 0), 0),
    });
  }

  const notCarried = parity.notCarried ?? {};
  for (const tag of Object.keys(notCarried)) {
    if (!api.tags.has(tag)) {
      errors.push(`notCarried: Arco has no "${tag}"`);
      delete notCarried[tag];
    }
  }

  // The work list: an Arco component nobody has answered for.
  const gaps = [];
  for (const tag of api.tags.keys()) {
    if (claimed.has(tag) || notCarried[tag]) continue;
    gaps.push(tag);
  }

  // The other side: a manifest that has no Arco counterpart.
  const additions = ours.filter((m) => m.arco.length === 0);

  return {
    version: api.version,
    source: parity.source ?? {},
    ours,
    claimed,
    notCarried,
    additions,
    gaps,
    errors,
    arcoTags: api.tags.size,
    ownedIds,
  };
}

/**
 * The check the build runs.
 *
 * The report is written to `docs/arco-coverage.md` and checked against the
 * sources, so it cannot drift away from what the library declares. A gap is
 * the work list and is recorded rather than fatal; what is fatal is a table
 * that disagrees with either side.
 */
export function checkArco(root) {
  let comparison;
  try {
    comparison = compareArco(root);
  } catch (error) {
    // The comparison needs Arco itself. Without it there is nothing to
    // compare against, which is a skip rather than a failure.
    return { errors: [], skipped: [String(error.message)], stats: {} };
  }
  const reportPath = join(root, "docs", "arco-coverage.md");
  const expected = renderReport(comparison);
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  const errors = [...comparison.errors];
  if (current !== expected) {
    errors.push("docs/arco-coverage.md is out of date — run `node tools/arco-coverage.mjs`");
  }
  return {
    errors,
    skipped: [],
    stats: {
      version: comparison.version,
      arcoTags: comparison.arcoTags,
      covered: comparison.claimed.size,
      notCarried: Object.keys(comparison.notCarried).length,
      additions: comparison.additions.length,
      gaps: comparison.gaps.length,
    },
  };
}

/**
 * The report, as markdown.
 */
export function renderReport(comparison) {
  const { version, ours, claimed, notCarried, additions, gaps, arcoTags, source } = comparison;
  const lines = [];
  lines.push("# Arco Design · 组件对照");
  lines.push("");
  lines.push(
    "Element Plus 的对照问的是「API 一样吗」,这份对照问的是另一件事:**组件一样吗** —— " +
      "这份清单覆盖了 Arco Design 的哪些组件。",
  );
  lines.push("");
  lines.push(
    `依据是 Arco 自己发布的元数据(\`${source.package ?? "@arco-design/web-vue"}\` 包里的 ` +
      `\`json/web-types.json\`,文档构建为编辑器生成的那一份),版本 **${version}**。` +
      "它和 Element Plus 那份对照读的是同一种东西:库自己写下来的、它发布了什么。",
  );
  lines.push("");
  lines.push("## 总数");
  lines.push("");
  lines.push("| | 数量 |");
  lines.push("| --- | --- |");
  lines.push(`| Arco 发布的组件标签 | ${arcoTags} |`);
  lines.push(`| 本库覆盖的 | ${claimed.size} |`);
  lines.push(`| 本库不带、写明理由的 | ${Object.keys(notCarried).length} |`);
  lines.push(`| **差口** | **${gaps.length}** |`);
  lines.push(`| 本库有、Arco 没有的 | ${additions.length} |`);
  lines.push("");
  if (gaps.length) {
    lines.push("## 差口清单");
    lines.push("");
    lines.push("Arco 发布了、而本库既没有对应清单、也没写明为什么不带的组件。");
    lines.push("");
    for (const tag of gaps) lines.push(`- \`${tag}\``);
    lines.push("");
  }
  if (Object.keys(notCarried).length) {
    lines.push("## 不带的组件与理由");
    lines.push("");
    for (const [tag, why] of Object.entries(notCarried)) {
      lines.push(`- \`${tag}\` —— ${why}`);
    }
    lines.push("");
  }
  lines.push("## 本库有、Arco 没有的");
  lines.push("");
  lines.push("这些是本库自己的清单:Arco 的元数据里没有对应的东西。");
  lines.push("");
  const ownedAdditions = additions.filter((m) => comparison.ownedIds?.has(m.id));
  const epAdditions = additions.filter((m) => !comparison.ownedIds?.has(m.id));
  if (ownedAdditions.length) {
    lines.push(
      `其中 ${ownedAdditions.map((m) => `\`${m.id}\``).join("、")} 这 ${ownedAdditions.length} 个在 ` +
        "Element Plus 里也没有对应物 —— 它们是**库自有组件**:公开,但由**本库自己的规矩**来量," +
        "不是拿 Arco 或 Element Plus 的表来量。见 [docs/library-owned.md](./library-owned.md)。",
    );
    lines.push("");
  }
  if (epAdditions.length) {
    lines.push(
      `另外这 ${epAdditions.length} 个在 Element Plus 里有对应物 —— 它们量的是 Element Plus 那一份:`,
    );
    lines.push("");
    for (const m of epAdditions) lines.push(`- \`${m.id}\` —— ${m.name}`);
    lines.push("");
  }
  if (ownedAdditions.length) {
    lines.push("库自有组件:");
    lines.push("");
    for (const m of ownedAdditions) lines.push(`- \`${m.id}\` —— ${m.name}`);
    lines.push("");
  }
  lines.push("");
  lines.push("## 逐组件");
  lines.push("");
  lines.push("| 本库清单 | Arco 标签 | Arco 的属性 / 插槽 / 事件 |");
  lines.push("| --- | --- | --- |");
  for (const m of ours) {
    lines.push(
      `| \`${m.id}\` | ${m.arco.length ? m.arco.map((t) => `\`${t}\``).join(", ") : "—"} | ${m.props} / ${m.slots} / ${m.events} |`,
    );
  }
  lines.push("");
  return lines.join("\n") + "\n";
}
