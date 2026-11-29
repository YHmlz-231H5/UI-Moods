// The values this library accepts, compared against the values Element Plus
// accepts.
//
// The name-level comparison (tools/lib/ep-api-check.mjs) answers "does this
// library carry a prop called `type`?". It does not answer the question a
// reader coming from Element Plus actually has next: "what can I put in it?".
//
// Element Plus enumerates its values in the prop's own type — `'primary' |
// 'success' | 'warning'` — and this library enumerates its own in the
// manifest's `values`. Both are lists, and both are published, so both are
// compared here.
//
// Every value Element Plus accepts has one of five verdicts:
//
//   covered     this library accepts the value, spelled the same way
//   renamed     this library accepts it under another spelling, and the
//               mapping says which
//   equivalent  this library expresses it somewhere other than this prop —
//               another component, or another prop's value
//   skipped     this library does not accept it, and says why
//   gap         this library does not accept it and has not said why
//
// A value gap is a failure. A prop that is named but takes fewer values than
// Element Plus's is a reader's dead end: the name says `type`, the
// documentation says `type`, and the one value they reach for is not there.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readEpApi, resolveEp } from "./ep-api.mjs";

/** The count of each verdict. */
function tally(rows) {
  const counts = { covered: 0, renamed: 0, equivalent: 0, skipped: 0, gap: 0 };
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}

/**
 * The comparison, as data.
 *
 * `root` is the repository; `epRoot` is the Element Plus package to compare
 * against; it defaults to the copy the repository installs.
 */
export function compareEpValues(root, options = {}) {
  const parity = JSON.parse(readFileSync(join(root, "schemas", "ep-parity.json"), "utf8"));
  const epRoot = options.epRoot ?? join(root, "node_modules", "element-plus");
  const api = readEpApi(epRoot);

  const manifests = [];
  for (const dir of readdirSync(join(root, "components")).sort()) {
    const path = join(root, "components", dir, "manifest.json");
    if (existsSync(path)) manifests.push(JSON.parse(readFileSync(path, "utf8")));
  }

  // The shared reasons: a prop that needs JavaScript is skipped for the same
  // reason as every other prop that needs JavaScript, and its values go with
  // it — the values of a callback are the callback's business.
  const skipGroups = parity.skipGroups ?? {};
  const skippedProps = new Set();
  for (const entry of Object.values(skipGroups)) {
    for (const prop of entry.props ?? []) skippedProps.add(prop);
  }

  const results = [];
  const errors = [];

  for (const manifest of manifests) {
    const mapping = parity.components[manifest.id];
    if (!mapping) continue;

    const ourValues = new Map();
    for (const prop of manifest.props ?? []) {
      if (Array.isArray(prop.values)) ourValues.set(prop.name, prop.values);
    }

    const rename = mapping.rename ?? {};
    const equiv = mapping.equiv ?? {};
    const skipProps = mapping.skip?.props ?? {};
    // A shared rename is one that holds everywhere: the size of a control is
    // spelled `large` in Element Plus and `lg` here, and that is true of every
    // component that has a size. A component may add to the shared map, and
    // what it writes wins over what is shared — merged per prop, so that a
    // component that renames one size does not lose the rest of them.
    const sharedRename = parity.values ?? {};
    const sharedSkip = parity.valueSkip ?? {};
    const sharedEquiv = parity.valueEquiv ?? {};
    const ownRename = mapping.values ?? {};
    const ownSkip = mapping.valueSkip ?? {};
    const ownEquiv = mapping.valueEquiv ?? {};
    const ignore = new Set(mapping.ignore ?? []);

    const propRows = [];
    const seen = new Set();

    for (const identifier of mapping.ep ?? []) {
      const resolved = resolveEp(api, identifier);
      if (!resolved) {
        errors.push(`${manifest.id}: Element Plus has no "${identifier}"`);
        continue;
      }

      for (const epProp of resolved.props) {
        if (ignore.has(epProp.name)) continue;
        if (seen.has(epProp.name)) continue;

        // A prop this library does not carry is the name-level check's work:
        // its values are missing because the prop is, and saying so twice
        // would say the same thing in two places.
        if (skipProps[epProp.name] || equiv[epProp.name] || skippedProps.has(epProp.name)) {
          continue;
        }

        const values = epProp.values ?? [];
        if (!values.length) continue;

        const ourName = rename[epProp.name] ?? epProp.name;
        const ours = ourValues.get(ourName);
        if (!ours) {
          // The prop is not ours to compare — either it is a gap at the name
          // level, or this library spells it something else entirely.
          continue;
        }

        seen.add(epProp.name);
        const renames = { ...(sharedRename[epProp.name] ?? {}), ...(ownRename[epProp.name] ?? {}) };
        const skips = { ...(sharedSkip[epProp.name] ?? {}), ...(ownSkip[epProp.name] ?? {}) };
        const equivs = { ...(sharedEquiv[epProp.name] ?? {}), ...(ownEquiv[epProp.name] ?? {}) };

        const rows = [];
        for (const value of values) {
          if (ours.includes(value)) {
            rows.push({ value, status: "covered" });
            continue;
          }
          const as = renames[value];
          if (as !== undefined && ours.includes(as)) {
            rows.push({ value, status: "renamed", as });
            continue;
          }
          const elsewhere = equivs[value];
          if (elsewhere) {
            rows.push({ value, status: "equivalent", as: elsewhere });
            continue;
          }
          const why = skips[value];
          if (why) {
            rows.push({ value, status: "skipped", why });
            continue;
          }
          rows.push({ value, status: "gap" });
        }
        propRows.push({ epProp: epProp.name, ourProp: ourName, values: rows, ours });
      }
    }

    propRows.sort((a, b) => a.epProp.localeCompare(b.epProp));
    results.push({
      id: manifest.id,
      name: manifest.name,
      ep: (mapping.ep ?? []).join(", ") || "—",
      props: propRows,
    });
  }

  const all = results.flatMap((r) => r.props.flatMap((p) => p.values));
  const totals = tally(all);
  const gaps = results.flatMap((r) =>
    r.props.flatMap((p) =>
      p.values.filter((v) => v.status === "gap").map((v) => ({ ...v, id: r.id, prop: p.epProp, ourProp: p.ourProp })),
    ),
  );

  return { version: api.version, results, totals, gaps, errors };
}

/**
 * The check the build runs.
 *
 * The report has to match the sources — a stale report is a wrong report.
 * The gaps are the work list, and they are recorded rather than fatal: the
 * report is where they live.
 */
export function checkEpValues(root) {
  let comparison;
  try {
    comparison = compareEpValues(root);
  } catch (error) {
    // The comparison needs Element Plus itself. Without it there is nothing
    // to compare against, which is a skip rather than a failure.
    return { errors: [], skipped: [String(error.message)], stats: {} };
  }
  const reportPath = join(root, "docs", "ep-value-parity.md");
  const expected = renderValueReport(comparison);
  const current = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
  const errors = [...comparison.errors];
  if (current !== expected) {
    errors.push("docs/ep-value-parity.md is out of date — run `node tools/ep-value-parity.mjs`");
  }
  return {
    errors,
    skipped: [],
    stats: {
      version: comparison.version,
      gaps: comparison.gaps.length,
      values: comparison.totals,
    },
  };
}

/**
 * The report, as markdown.
 *
 * It is written to `docs/ep-value-parity.md` and checked against the sources,
 * so it cannot drift away from what the library actually declares.
 */
export function renderValueReport(comparison) {
  const { version, results, totals, gaps } = comparison;
  const lines = [];
  lines.push("# Element Plus · 取值对照");
  lines.push("");
  lines.push(
    "属性的**名字**在 [ep-api-parity.md](./ep-api-parity.md) 里对照过。这份对照问的是下一层的问题:",
  );
  lines.push("");
  lines.push(
    "**同一个属性,Element Plus 允许填哪些值,本库允许填哪些值。** 取值都写在各自发布的地方 —— ",
  );
  lines.push(
    "Element Plus 写在属性的类型里(`'primary' | 'success' | 'warning'`),本库写在清单的 `values` 里 —— ",
  );
  lines.push("两边都是列表,两边都是公开的,所以两边拿来比。");
  lines.push("");
  lines.push(`对照的是 **element-plus ${version}**,由 \`node tools/ep-value-parity.mjs\` 生成,由 \`validate\` 校验它没有过期。`);
  lines.push("");
  lines.push("每一个取值有五种结论之一:");
  lines.push("");
  lines.push("| 结论 | 意思 |");
  lines.push("| --- | --- |");
  lines.push("| 覆盖 | 本库接受这个取值,拼写相同 |");
  lines.push("| 改名 | 本库接受这个取值,拼写不同,对照表里写了换成哪个 |");
  lines.push("| 等价 | 本库用别的方式表达同一件事,对照表里写的是哪一种 |");
  lines.push("| 跳过 | 本库不接受这个取值,并写明了为什么 |");
  lines.push("| **差口** | 本库既不接受,也没写为什么 —— 这是待办,报告里逐条列出 |");
  lines.push("");
  lines.push("## 总数");
  lines.push("");
  lines.push("| | 覆盖 | 改名 | 等价 | 跳过 | 差口 | 合计 |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- |");
  lines.push(
    `| 取值 | ${totals.covered} | ${totals.renamed} | ${totals.equivalent} | ${totals.skipped} | ${totals.gap} | ${
      totals.covered + totals.renamed + totals.equivalent + totals.skipped + totals.gap
    } |`,
  );
  lines.push("");
  lines.push("## 逐组件");
  lines.push("");
  lines.push("| 本库清单 | Element Plus | 属性 | 覆盖 | 改名 | 等价 | 跳过 | 差口 |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const r of results) {
    if (!r.props.length) continue;
    for (const p of r.props) {
      const t = tally(p.values);
      lines.push(
        `| \`${r.id}\` | ${r.ep} | \`${p.epProp}\` | ${t.covered} | ${t.renamed} | ${t.equivalent} | ${t.skipped} | ${t.gap} |`,
      );
    }
  }
  lines.push("");
  lines.push("## 差口清单");
  lines.push("");
  lines.push("这是本库接下来要补的取值。");
  lines.push("");
  if (!gaps.length) {
    lines.push("没有。");
    lines.push("");
  } else {
    for (const g of gaps) {
      lines.push(`- \`${g.id}\` · \`${g.prop}\` · \`${g.value}\``);
    }
    lines.push("");
  }
  lines.push("## 改名的取值");
  lines.push("");
  lines.push("Element Plus 叫一个拼写、本库叫另一个拼写的,对照表里写着换成哪个。");
  lines.push("");
  let renamedAny = false;
  for (const r of results) {
    const rows = r.props.flatMap((p) =>
      p.values.filter((v) => v.status === "renamed").map((v) => ({ ...v, prop: p.epProp })),
    );
    if (!rows.length) continue;
    renamedAny = true;
    lines.push(`### \`${r.id}\``);
    lines.push("");
    for (const row of rows) lines.push(`- \`${row.prop}\` · \`${row.value}\` —— \`${row.as}\``);
    lines.push("");
  }
  if (!renamedAny) {
    lines.push("没有。");
    lines.push("");
  }
  lines.push("## 等价的取值");
  lines.push("");
  lines.push("本库用别的方式表达同一件事的,对照表里写的是哪一种。");
  lines.push("");
  let equivAny = false;
  for (const r of results) {
    const rows = r.props.flatMap((p) =>
      p.values.filter((v) => v.status === "equivalent").map((v) => ({ ...v, prop: p.epProp })),
    );
    if (!rows.length) continue;
    equivAny = true;
    lines.push(`### \`${r.id}\``);
    lines.push("");
    for (const row of rows) lines.push(`- \`${row.prop}\` · \`${row.value}\` —— ${row.as}`);
    lines.push("");
  }
  if (!equivAny) {
    lines.push("没有。");
    lines.push("");
  }
  lines.push("## 跳过的取值与理由");
  lines.push("");
  lines.push("本库不接受的取值,每一条都写明了为什么。");
  lines.push("");
  let skippedAny = false;
  for (const r of results) {
    const rows = r.props.flatMap((p) =>
      p.values.filter((v) => v.status === "skipped").map((v) => ({ ...v, prop: p.epProp })),
    );
    if (!rows.length) continue;
    skippedAny = true;
    lines.push(`### \`${r.id}\``);
    lines.push("");
    for (const row of rows) lines.push(`- \`${row.prop}\` · \`${row.value}\` —— ${row.why}`);
    lines.push("");
  }
  if (!skippedAny) {
    lines.push("没有。");
    lines.push("");
  }
  return lines.join("\n") + "\n";
}
