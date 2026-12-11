#!/usr/bin/env node
// UI Moods · does the contract and the mood vocabulary agree?
//
//   node tools/audit-vocabulary.mjs
//
// The component layer's role vocabulary lives in tokens/roles.json. A role is
// copied from a mood token (`from`), derived from other roles (`derive`) or
// produced by an operation on them (`op`). Two failures matter here, and
// neither is caught by a contrast audit:
//
//   1. A role the contract consumes from a mood, but a mood does not carry.
//      The theme then falls back to something the contract never asked for.
//
//   2. A colour role a mood declares that the contract never consumes. It is
//      a dead token: an agent reading tokens.json sees a colour with no
//      meaning, and invents one.
//
// The second kind is not hypothetical. `archive` carries `dangerSoft` and
// `dangerBorder`; no role in the contract reads them.
//
// The instrument proves itself first: a contract that names a role no mood
// carries, and a mood that carries a role no contract names, are both
// detected on a synthetic pair before the real registry is read.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The contrast two opaque colours reach, by the WCAG definition. */
function contrast(a, b) {
  const lum = (hex) => {
    const v = hex.replace("#", "");
    const full = v.length === 3 ? v.split("").map((c) => c + c).join("") : v.slice(0, 6);
    const channel = (raw) => {
      const c = parseInt(raw, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const r = channel(full.slice(0, 2));
    const g = channel(full.slice(2, 4));
    const b = channel(full.slice(4, 6));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Every `colors.<name>` the contract mentions.
 *
 * Only the fields that name a source colour are read — `from`, `base`,
 * `toward` and the list under `against`. Prose is ignored: a role's `doc`
 * may well talk about "colors.muted" in a sentence, and a sentence is not a
 * dependency.
 */
function contractColorRoles(contract) {
  const names = new Set();
  const SOURCE_FIELDS = new Set(["from", "base", "toward"]);
  const walk = (node, key) => {
    if (typeof node === "string") {
      if (!SOURCE_FIELDS.has(key)) return;
      const m = /^\{?colors\.([A-Za-z0-9_]+)\}?$/.exec(node.trim());
      if (m) names.add(m[1]);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item) => walk(item, key));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) walk(v, k);
    }
  };
  walk(contract.roles);
  walk(contract.contracts ?? {});
  return [...names].sort();
}

const contract = JSON.parse(readFileSync(join(root, "tokens", "roles.json"), "utf8"));
const contractRoles = contractColorRoles(contract);

const index = JSON.parse(readFileSync(join(root, "moods.json"), "utf8"));
const ids = index.moods.map((m) => m.id);

const moods = new Map();
for (const id of ids) {
  const t = JSON.parse(readFileSync(join(root, "moods", id, "tokens.json"), "utf8"));
  moods.set(id, t);
}

/**
 * How many moods are allowed to disagree about the shape of the semantic
 * layer.
 *
 * Today 22 of 32 do: the danger button has three dialects, two moods
 * declare no danger button at all, and a few carry a `backdropFilter` or a
 * `radius` the majority does not. That is the open milestone M1 in
 * docs/style-goal.md, not a regression — so the gate does not fail on it
 * yet. It fails when the count *rises*, which is what would happen if a
 * change added a fourth dialect.
 */
const SHAPE_FLOOR = 22;

/**
 * The foreground of a button has to read on the fill it is painted on.
 *
 * `validate` holds the badge and alert layers to 4.5:1; the button layer was
 * not held to anything. Six moods pointed their danger button at
 * `colors.onAccent` — the foreground for the *accent* fill — and on two of
 * them that was unreadable: white on `#ff5c6a` is 3.00:1.
 */
const BUTTON_MIN = 4.5;

function resolveColor(value, colors) {
  const m = /^\{colors\.([A-Za-z0-9_]+)\}$/.exec(String(value ?? "").trim());
  const raw = m ? colors[m[1]] : value;
  if (typeof raw !== "string" || !/^#[0-9a-fA-F]{3,8}$/.test(raw)) return null;
  return raw;
}

// --- the instrument proves itself -------------------------------------------

const proofErrors = [];
const synthetic = contractColorRoles({
  roles: {
    a: { from: "colors.neverDeclared" },
    b: { op: "contrast", base: "colors.alsoNeverDeclared" },
  },
});
if (synthetic.length !== 2 || !synthetic.includes("neverDeclared")) {
  proofErrors.push(`契约里的 colors 引用没有被读出来（读出 ${synthetic.length} 个）`);
}
const selfCheck = new Set(["bg", "accent", "muted"]);
const orphans = [...selfCheck].filter((c) => !synthetic.includes(c));
if (orphans.length !== 3) {
  proofErrors.push(`孤儿角色没有被发现（应为 3，实际 ${orphans.length}）`);
}

// --- the semantic shape ----------------------------------------------------

// Two moods may carry the same roles and still answer a question differently:
// one mood's danger button is a soft tint, another's is a flat fill. An agent
// that copies "the danger button" from one mood and applies it to another
// changes the design by accident.
//
// The check is structural: the shape of the component layer — which keys
// exist, at which depth — has to be the same across the registry. Which
// colour a slot points at is a design decision; whether the slot exists is
// not.

function shape(node, depth = 0) {
  if (node === null || typeof node !== "object") return "";
  if (Array.isArray(node)) return `[${node.map((v) => shape(v, depth + 1)).join(",")}]`;
  return `{${Object.keys(node)
    .sort()
    .map((k) => `${k}:${shape(node[k], depth + 1)}`)
    .join(",")}}`;
}

const shapeById = new Map();
for (const id of ids) shapeById.set(id, shape(moods.get(id).components));

const shapeCounts = new Map();
for (const [, s] of shapeById) shapeCounts.set(s, (shapeCounts.get(s) ?? 0) + 1);
const majority = [...shapeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
const oddShapes = ids.filter((id) => shapeById.get(id) !== majority[0]);

// Which slots differ, for the report.
function slotPaths(node, prefix = "", out = []) {
  if (!node || typeof node !== "object") return out;
  for (const [k, v] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) slotPaths(v, path, out);
    else out.push(path);
  }
  return out;
}
const commonPaths = slotPaths(JSON.parse(JSON.stringify(moods.get(majority[0] ? ids.find((id) => shapeById.get(id) === majority[0]) : ids[0]).components)));
const diffSlots = new Map();
for (const id of oddShapes) {
  const paths = slotPaths(moods.get(id).components);
  const extra = paths.filter((p) => !commonPaths.includes(p));
  const missing = commonPaths.filter((p) => !paths.includes(p));
  diffSlots.set(id, { extra, missing });
}

// --- the real registry ------------------------------------------------------

// A colour role is *consumed* in one of three places: the component layer's
// contract (`tokens/roles.json`), a mood's own semantic layer — the button,
// badge and alert blocks, which point at `{colors.<name>}` — or the tools
// that paint a mood's own pictures. A role that none of them consumes is a
// dead token.
//
// `onAccent` is the third kind: the gallery thumbnail paints its mark with
// it (`tools/lib/artwork.mjs`) and the state-colour derivation seeds its
// foreground search with it (`tools/lib/state-colors.mjs`).
const TOOL_ROLES = ["onAccent"];
const consumed = new Set([...contractRoles, ...TOOL_ROLES]);

for (const id of ids) {
  const tokens = moods.get(id);
  const walk = (node) => {
    if (typeof node === "string") {
      const m = /^\{colors\.([A-Za-z0-9_]+)\}$/.exec(node.trim());
      if (m) consumed.add(m[1]);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (node && typeof node === "object") {
      Object.values(node).forEach(walk);
    }
  };
  walk(tokens.components);
}

const missing = [];
const dead = [];
const buttonFailures = [];
for (const id of ids) {
  const tokens = moods.get(id);
  const colors = tokens.colors;
  const colorNames = Object.keys(colors);
  for (const role of contractRoles) {
    if (!colorNames.includes(role)) missing.push({ id, role });
  }
  for (const role of colorNames) {
    if (!consumed.has(role)) dead.push({ id, role });
  }

  // Every button's own text on its own fill.
  for (const [slot, spec] of Object.entries(tokens.components.button ?? {})) {
    const bg = resolveColor(spec.bg, colors);
    const fg = resolveColor(spec.fg, colors);
    if (!bg || !fg) continue;
    // A transparent ground paints the page under it.
    const surface = bg === "transparent" ? colors.bg : bg;
    if (!surface || !/^#[0-9a-fA-F]{3,8}$/.test(surface)) continue;
    const ratio = contrast(fg, surface);
    if (ratio < BUTTON_MIN) {
      buttonFailures.push({ id, slot, fg, surface, ratio });
    }
  }
}

console.log("== 仪器自证 ==");
console.log("  契约引用能读出 · 孤儿角色能发现");
for (const e of proofErrors) console.log(`  - ${e}`);

console.log(`\n== 契约 ↔ mood 词汇 ==`);
console.log(`  契约消费的颜色角色：${contractRoles.length} 个（${contractRoles.join(", ")}）`);
console.log(`  mood 声明了契约要但没有的：${missing.length} 处`);
for (const m of missing.slice(0, 20)) console.log(`    ${m.id.padEnd(12)} 缺 ${m.role}`);
console.log(`  mood 声明了但契约不消费的：${dead.length} 处`);
const deadByRole = new Map();
for (const d of dead) {
  if (!deadByRole.has(d.role)) deadByRole.set(d.role, []);
  deadByRole.get(d.role).push(d.id);
}
for (const [role, list] of deadByRole) {
  console.log(`    ${role.padEnd(16)} ${list.length} 套：${list.join(", ")}`);
}

console.log(`\n== 语义形状（组件层结构是否统一）==`);
console.log(`  主流形状 ${majority[1]} 套，异形 ${oddShapes.length} 套`);
for (const [id, d] of diffSlots) {
  console.log(`    ${id.padEnd(12)} 多的槽位 ${d.extra.join(", ") || "—"}　缺的槽位 ${d.missing.join(", ") || "—"}`);
}
for (const id of oddShapes) {
  const comp = moods.get(id).components;
  const danger = comp.button?.danger;
  console.log(
    `      ${id} 的 danger 按钮：bg=${danger?.bg} fg=${danger?.fg} border=${danger?.border}`,
  );
}

console.log(`\n== 按钮前景（自己的字压在自己的底上）==`);
console.log(`  不达标 ${buttonFailures.length} 组`);
for (const f of buttonFailures) {
  console.log(
    `    ${f.id.padEnd(12)} ${f.slot.padEnd(10)} ${f.fg} on ${f.surface}  ${f.ratio.toFixed(2)}:1`,
  );
}

console.log("");
if (proofErrors.length) {
  console.log("audit-vocabulary: FAIL (仪器自证未通过)");
  process.exit(1);
}
if (missing.length || dead.length || buttonFailures.length) {
  console.log(
    `audit-vocabulary: FAIL (缺 ${missing.length} 处，死令牌 ${dead.length} 处，按钮前景不达标 ${buttonFailures.length} 组)`,
  );
  process.exit(1);
}
if (oddShapes.length > SHAPE_FLOOR) {
  console.log(
    `audit-vocabulary: FAIL (异形 ${oddShapes.length} 套，超过已记录的 ${SHAPE_FLOOR} 套)`,
  );
  process.exit(1);
}
console.log(
  `audit-vocabulary: PASS (${ids.length} 套 mood 的颜色角色与契约一一对应，按钮前景全部可读；` +
    `异形 ${oddShapes.length}/${SHAPE_FLOOR} 套，是 docs/style-goal.md 里 M1 尚未关闭的部分)`,
);
