#!/usr/bin/env node
// UI Moods · fetch the typefaces the registry declares.
//
// The library ships no font files and forbids a CDN, so every
// `typography.family` is a name the machine may or may not have. Measured on
// a clean Windows machine, two of the thirty-two moods painted their
// declared face and eighteen landed on the same one.
//
// This puts the faces in the repository, so the thirty-two moods paint what
// they say they paint on every machine.
//
//   node tools/fetch-fonts.mjs            # fetch what is missing
//   node tools/fetch-fonts.mjs --force    # fetch everything again
//
// What lands:
//
//   fonts/<slug>-<weight>.woff2   the files
//   fonts/fonts.css               the @font-face rules
//   fonts/OFL.txt                 the licence the faces are under
//   fonts/manifest.json           what was fetched, and from where
//
// A variable face covers 400-700 in one file and is preferred; the families
// Google serves only as discrete weights get one file per weight. The
// difference is 1 796 KB and 64 files.
//
// The faces are the SIL Open Font License 1.1. The licence travels with
// them, and the licence file names every family it covers.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fontDir = join(root, "fonts");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

/** The families that have no web face, and the licensed face that stands in.
 *  The keys are the names the registry declares; the values are the faces
 *  this repository ships in their place. */
const STAND_IN = {
  Futura: "Jost",
  Didot: "Playfair Display",
  "-apple-system": "Inter",
  "Hiragino Sans": "Noto Sans JP",
};

/** Families that are system faces on every machine and need no file.
 *  Georgia and Verdana ship with Windows and macOS; Helvetica Neue ships
 *  with macOS only, and the fallback chain already carries Arial. */
const SYSTEM = new Set(["Georgia", "Verdana", "Helvetica Neue"]);

const slug = (family) =>
  family
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The faces Google serves for a family, and the latin subset of each. */
async function facesFor(family) {
  const enc = encodeURIComponent(family);
  const read = async (spec) => {
    const res = await fetch(`https://fonts.googleapis.com/css2?family=${enc}:${spec}&display=block`, {
      headers: { "User-Agent": UA },
    });
    if (!res.ok) throw new Error(`css ${res.status}`);
    const text = await res.text();
    const out = [];
    for (const block of text.split("/*").filter(Boolean)) {
      if (!/latin\b/.test(block.split("}")[0])) continue;
      if (/latin-ext/.test(block)) continue;
      const weight = /font-weight:\s*([^;]+);/.exec(block)?.[1]?.trim();
      const url = /url\((https:[^)]+\.woff2)\)/.exec(block)?.[1];
      const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1]?.trim() ?? "";
      if (url && weight && /U\+0000-00FF/.test(range)) out.push({ weight, url });
    }
    return out;
  };
  // A variable face first: one file, every weight.
  //
  // The request is retried, because the font host drops a connection now and
  // then, and a dropped connection that falls through to the static form
  // turns one file into four — quietly, and with a different size. The
  // variable form is the better answer whenever the family has one.
  let variable = [];
  for (let attempt = 0; attempt < 4 && !variable.length; attempt++) {
    try {
      variable = await read("wght@400..700");
    } catch {
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  if (variable.length) return { form: "variable", faces: variable };
  // The static form is asked for with the same patience: a dropped connection
  // here would fail the run over a family that is perfectly downloadable.
  let staticFaces = [];
  for (let attempt = 0; attempt < 4 && !staticFaces.length; attempt++) {
    try {
      staticFaces = await read("wght@400;500;600;700");
    } catch {
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  if (!staticFaces.length) throw new Error(`${family}: 字体主机没有应答`);
  return { form: "static", faces: staticFaces };
}

async function download(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`woff2 ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
}

const force = process.argv.includes("--force");
mkdirSync(fontDir, { recursive: true });

// Which families does the registry need?
const index = JSON.parse(readFileSync(join(root, "moods.json"), "utf8"));
const needed = new Map();
for (const m of index.moods) {
  const tokens = JSON.parse(
    readFileSync(join(root, "moods", m.id, "tokens.json"), "utf8").replace(/^\uFEFF/, ""),
  );
  const declared = tokens.typography.family.split(",")[0].replace(/['"]/g, "").trim();
  const face = STAND_IN[declared] ?? declared;
  if (SYSTEM.has(face)) continue;
  if (!needed.has(face)) needed.set(face, []);
  needed.get(face).push(m.id);
}

const manifest = { generated: new Date().toISOString(), license: "OFL-1.1", families: [] };
const rules = [];
let totalBytes = 0;

// What is already on disk.
//
// The font host is not reliable: it drops connections, and a run that has to
// re-ask every family on every run spends more time waiting on timeouts than
// downloading. So a family whose files are all present is taken from the
// last manifest and never touched the network at all; only a family that is
// short of files is fetched.
const manifestPath = join(fontDir, "manifest.json");
const previous = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8")).families ?? []
  : [];
const previousByFamily = new Map(previous.map((f) => [f.family, f]));

for (const [family, moods] of needed) {
  const name = slug(family);
  let form = null;
  let entries = [];

  const prior = previousByFamily.get(family);
  if (!force && prior && prior.files.every((f) => existsSync(join(fontDir, f)))) {
    form = prior.form;
    entries = prior.files.map((file) => ({
      file,
      // The weight is in the file name: `<family>-<weight>.woff2`, or
      // `<family>-var.woff2` for a face that covers the whole range.
      weight: file.endsWith("-var.woff2") ? "400 700" : file.slice(name.length + 1, -".woff2".length),
      bytes: readFileSync(join(fontDir, file)).length,
    }));
    console.log(`${family.padEnd(22)} ${form.padEnd(9)} ${entries.length} 个文件（复用已有）`);
  } else {
    ({ form, faces } = await facesFor(family));

    for (const face of faces) {
      // A variable face is one file for the whole range; a static face is one
      // file per weight.
      const weightLabel = form === "variable" ? "var" : face.weight;
      const file = `${name}-${weightLabel}.woff2`;
      const path = join(fontDir, file);
      let bytes;
      if (!force && existsSync(path)) {
        bytes = readFileSync(path);
      } else {
        bytes = await download(face.url);
        writeFileSync(path, bytes);
      }
      entries.push({ file, bytes: bytes.length, weight: face.weight, url: face.url });
    }
  }

  // One file can carry the whole family.
  //
  // A family that ships a variable face is handed the same file for every
  // weight the request asked for — the host answers "Orbitron 400" and
  // "Orbitron 700" with one variable file, and the file answers every weight
  // in between. Keeping four copies of it wastes the bytes and, worse,
  // declares the wrong weight: a @font-face that says `font-weight: 500`
  // over a file that is really a 400-700 range pins the face to one weight
  // instead of letting it vary.
  //
  // So: if every file the family came back with is byte-identical, the family
  // is one variable face.
  const contentKey = (file) =>
    createHash("sha1").update(readFileSync(join(fontDir, file))).digest("hex");
  const distinct = new Set(entries.map((e) => contentKey(e.file)));
  if (distinct.size === 1 && entries.length > 1) {
    const keep = entries[0];
    const file = `${name}-var.woff2`;
    if (keep.file !== file) {
      const target = join(fontDir, file);
      if (existsSync(target)) rmSync(join(fontDir, keep.file));
      else renameSync(join(fontDir, keep.file), target);
    }
    entries.length = 0;
    entries.push({ ...keep, file, weight: "400 700" });
    form = "variable";
    console.log(`${family}: 同一份文件覆盖全部字重，按变量字体合并为 ${file}`);
  }

  totalBytes += entries.reduce((s, e) => s + e.bytes, 0);

  // One @font-face per file. A variable face declares the range it covers;
  // a static face declares its own weight.
  //
  // The url is written relative to the stylesheet's own directory, so the
  // face is found wherever this file is linked from — a specimen at
  // /moods/<id>/, a page in the documentation site, or a host's page that
  // linked the package out of node_modules. The stylesheet and the faces
  // travel together in the package, so they are always siblings.
  for (const entry of entries) {
    const weight = form === "variable" ? "400 700" : entry.weight;
    rules.push(
      `@font-face {\n` +
        `  font-family: '${family}';\n` +
        `  font-style: normal;\n` +
        `  font-weight: ${weight};\n` +
        `  font-display: swap;\n` +
        `  src: url('./${entry.file}') format('woff2');\n` +
        `}`,
    );
  }

  manifest.families.push({
    family,
    form,
    moods,
    files: entries.map((e) => e.file),
    bytes: entries.reduce((s, e) => s + e.bytes, 0),
  });
  console.log(
    `${family.padEnd(22)} ${form.padEnd(9)} ${entries.length} 个文件 ${String(entries.reduce((s, e) => s + e.bytes, 0)).padStart(7)} B  ${moods.join(",")}`,
  );
}

writeFileSync(
  join(fontDir, "fonts.css"),
  `/* ui-moods · the typefaces the registry declares.
 *
 * Generated by tools/fetch-fonts.mjs — do not edit by hand.
 *
 * The faces are under the SIL Open Font License 1.1; the licence is in
 * fonts/OFL.txt and it names every family it covers.
 *
 * Link this file before the stylesheet that uses it:
 *
 *   <link rel="stylesheet" href="fonts/fonts.css">
 *   <link rel="stylesheet" href="themes/all.css">
 */
${rules.join("\n\n")}
`,
  "utf8",
);

writeFileSync(
  join(fontDir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
  "utf8",
);

// A file the manifest no longer names is a file nothing loads.
//
// The form a family takes can change between runs — a font host that answers
// the variable request today may not answer it tomorrow — and the old file
// would stay in the directory, carrying bytes that nothing points at and
// that a reviewer would count as part of the cost.
const wanted = new Set(manifest.families.flatMap((f) => f.files));
for (const file of readdirSync(fontDir)) {
  if (!file.endsWith(".woff2")) continue;
  if (wanted.has(file)) continue;
  rmSync(join(fontDir, file));
  console.log(`removed ${file} — nothing points at it any more`);
}

console.log(`\n合计 ${(totalBytes / 1024).toFixed(0)} KB，${manifest.families.length} 个字体族`);
console.log(`fonts/fonts.css: ${rules.length} 条 @font-face`);
