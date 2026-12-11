#!/usr/bin/env node
// UI Moods · write the licence that travels with the faces.
//
// The faces in fonts/ are under the SIL Open Font License 1.1. That licence
// asks to be reproduced with the font files, and it asks for each font's own
// copyright notice to be reproduced too. A single OFL.txt holding the
// template with the names left in is not that.
//
// The notice is read from the `@fontsource` mirror of each font project on
// npm: every one of those packages carries the project's own LICENSE file,
// with the copyright line and the reserved font names filled in.
//
//   node tools/fetch-font-licenses.mjs
//
// The result is one file, fonts/OFL.txt, that is the licence of the files
// beside it.

import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "fonts", "manifest.json");
if (!existsSync(manifestPath)) {
  console.error("fonts/manifest.json not found — run tools/fetch-fonts.mjs first");
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, attempts = 5, timeoutMs = 20000) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      // A timeout, because a connection that hangs is worse than one that
      // fails: without it the run waits for ever on a registry that has
      // stopped answering, and a tool that hangs is a tool nobody runs.
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`status ${res.status}`);
      return res;
    } catch (err) {
      last = err;
      await sleep(1500 * (i + 1));
    }
  }
  throw last;
}

/**
 * The one file that carries the notice, taken from the CDN that serves the
 * package's files one by one.
 *
 * The package itself is the slow way round: the mirror of a Japanese family
 * carries every subset of it — eighty megabytes — and this link will not
 * carry that. The CDN serves the same LICENSE file in four kilobytes.
 */
async function fetchFromCdn(pkg) {
  try {
    const res = await fetchWithRetry(`https://unpkg.com/${pkg}/LICENSE`);
    const text = await res.text();
    if (!/This Font Software is licensed under/.test(text)) return null;
    return text;
  } catch {
    return null;
  }
}

/**
 * The same file, taken out of the package tarball.
 *
 * This is the slow path and the fallback: the registry answers for the
 * metadata, the tarball is fetched whole, and only the licence is unpacked.
 */
async function fetchFromTarball(pkg) {
  try {
    const meta = await fetchWithRetry(`https://registry.npmjs.org/${pkg}`);
    const json = await meta.json();
    const version = json["dist-tags"].latest;
    const tarball = `https://registry.npmjs.org/${pkg}/-/${pkg.split("/")[1]}-${version}.tgz`;
    const res = await fetchWithRetry(tarball, 3, 90000);
    const bytes = Buffer.from(await res.arrayBuffer());
    const tgz = join(work, "pkg.tgz");
    const out = join(work, "out");
    if (!existsSync(out)) mkdirSync(out, { recursive: true });
    writeFileSync(tgz, bytes);
    execFileSync("tar", ["-xzf", tgz, "-C", out, "package/LICENSE"], { stdio: "ignore" });
    return readFileSync(join(out, "package", "LICENSE"), "utf8");
  } catch {
    return null;
  }
}

/** The npm package that mirrors a font project. */
const PACKAGE = {
  "M PLUS Rounded 1c": "@fontsource/m-plus-rounded-1c",
  Newsreader: "@fontsource/newsreader",
  Outfit: "@fontsource/outfit",
  Jost: "@fontsource/jost",
  "Barlow Condensed": "@fontsource/barlow-condensed",
  "Archivo Black": "@fontsource/archivo-black",
  "DM Sans": "@fontsource/dm-sans",
  Inter: "@fontsource/inter",
  "IBM Plex Mono": "@fontsource/ibm-plex-mono",
  "Nunito Sans": "@fontsource/nunito-sans",
  "Playfair Display": "@fontsource/playfair-display",
  "Bodoni Moda": "@fontsource/bodoni-moda",
  Arimo: "@fontsource/arimo",
  "IBM Plex Sans": "@fontsource/ibm-plex-sans",
  Poppins: "@fontsource/poppins",
  "Klee One": "@fontsource/klee-one",
  Rajdhani: "@fontsource/rajdhani",
  "Space Grotesk": "@fontsource/space-grotesk",
  "JetBrains Mono": "@fontsource/jetbrains-mono",
  "Cormorant Garamond": "@fontsource/cormorant-garamond",
  "Source Sans 3": "@fontsource/source-sans-3",
  Orbitron: "@fontsource/orbitron",
  Quicksand: "@fontsource/quicksand",
  "Noto Sans JP": "@fontsource/noto-sans-jp",
  Montserrat: "@fontsource/montserrat",
  VT323: "@fontsource/vt323",
  "Share Tech Mono": "@fontsource/share-tech-mono",
};

const work = mkdtempSync(join(tmpdir(), "um-ofl-"));
const parts = [];
/** The families whose copyright notice could not be reproduced. */
const unresolved = [];

// The notices already read, kept in the temporary directory.
//
// The npm registry is slow and drops connections, and the notice of a font
// project does not change between runs. Reading it once is enough.
const cachePath = join(tmpdir(), "ui-moods-font-licences.json");
let cache = {};
try {
  cache = JSON.parse(readFileSync(cachePath, "utf8"));
} catch {}

for (const family of manifest.families.map((f) => f.family)) {
  const pkg = PACKAGE[family];
  let licence = null;
  if (cache[family]) {
    licence = cache[family];
  } else if (pkg) {
    licence = (await fetchFromCdn(pkg)) ?? (await fetchFromTarball(pkg));
    if (!licence) console.error(`${family}: licence not fetched`);
    else {
      cache[family] = licence;
      writeFileSync(cachePath, JSON.stringify(cache, null, 2), "utf8");
    }
  }
  if (!licence) {
    // The licence asks for the copyright notice of the font to be
    // reproduced. A line that says "the authors" is not that notice, so it
    // says so, and the run fails — a licence file that looks complete and is
    // not is worse than one that admits it is missing a line.
    licence =
      `NOTICE NOT REPRODUCED FOR ${family}.\n` +
      `The upstream licence file for this family could not be fetched, so its\n` +
      `copyright notice is missing from this file. Fetch it and re-run this\n` +
      `tool before distributing the package.\n\n` +
      `This Font Software is licensed under the SIL Open Font License, Version 1.1.\n` +
      `The licence text below governs it.`;
    unresolved.push(family);
  }
  // The copyright notice is the part that is specific to this family; the
  // licence body is the same for every one of them and is written once.
  const marker = licence.indexOf("This Font Software is licensed under");
  const head = (marker > 0 ? licence.slice(0, marker) : licence).trim();
  const body = marker > 0 ? licence.slice(marker).trim() : "";
  parts.push({ family, head, body });
  console.log(`${family.padEnd(22)} ${head.split("\n")[0].slice(0, 70)}`);
}

const out = [
  `ui-moods · the licence of the typefaces in this directory
 *
 * Every file in fonts/ is under the SIL Open Font License, Version 1.1.
 * The copyright notice of each family is reproduced below, followed by the
 * licence itself.
 *
 * Generated by tools/fetch-font-licenses.mjs. The faces came from Google's
 * mirror of these font projects; the notices are read from the
 * \`@fontsource\` mirror of the same projects on npm.
 *
 * The families:
 *
${manifest.families.map((f) => ` *   ${f.family} — ${f.moods.join(", ")}`).join("\n")}
`,
];

for (const p of parts) {
  out.push(`\n${"=".repeat(72)}\n${p.family}\n${"=".repeat(72)}\n\n${p.head}\n`);
}

const body = parts.find((p) => p.body)?.body ?? "";
if (body) {
  out.push(`\n${"=".repeat(72)}\nTHE SIL OPEN FONT LICENSE, VERSION 1.1\n${"=".repeat(72)}\n\n${body}\n`);
}

writeFileSync(join(root, "fonts", "OFL.txt"), out.join("\n"), "utf8");
console.log(`\nfonts/OFL.txt written: ${parts.length} families`);

if (unresolved.length) {
  console.error(
    `\n${unresolved.length} 个族的版权行没有取到：${unresolved.join(", ")}\n` +
      "它们的段落里写着 NOTICE NOT REPRODUCED —— 在重新取到之前不要分发这个包。",
  );
  process.exitCode = 1;
}

try {
  rmSync(work, { recursive: true, force: true });
} catch {}
