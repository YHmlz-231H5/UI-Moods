// The links in the shipped documents.
//
// A document that points at a file that is not there is a broken promise:
// the reader follows the link and lands on nothing. The documents ship with
// the package, so their links are part of what a host gets.
//
// The check is narrow on purpose: relative links inside the repository's own
// documents have to resolve to a file that exists. Absolute URLs, anchors
// inside the same file and links to a heading are left alone — they are not
// claims about a file.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

/**
 * The documents a host receives.
 *
 * The package carries the README, AGENTS.md, everything under `docs/` and
 * everything under `examples/` — so the links in all of them are part of
 * what the host gets. A document that ships but is not checked is a place
 * where a dead link can live, which is how the examples' own links went
 * unchecked for as long as they were there.
 */
export function shippedDocuments(root) {
  const files = [join(root, "README.md"), join(root, "AGENTS.md")];
  const docsDir = join(root, "docs");
  if (existsSync(docsDir)) {
    for (const name of readdirSync(docsDir).sort()) {
      if (name.endsWith(".md")) files.push(join(docsDir, name));
    }
  }
  const examplesDir = join(root, "examples");
  if (existsSync(examplesDir)) {
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        const p = join(dir, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.name.endsWith(".md")) files.push(p);
      }
    };
    walk(examplesDir);
  }
  return files.filter((f) => existsSync(f));
}

/** The links in a markdown document: `[text](target)`. */
export function linksIn(markdown) {
  const out = [];
  const re = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const m of markdown.matchAll(re)) out.push(m[1]);
  return out;
}

/**
 * The check: every relative link in every shipped document resolves.
 */
export function checkDocLinks(root) {
  const problems = [];
  let checked = 0;

  for (const file of shippedDocuments(root)) {
    const markdown = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    for (const target of linksIn(markdown)) {
      // Not a claim about a file: an absolute URL, a mail address, an anchor
      // inside the same document, or a protocol-relative address.
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      if (target.startsWith("//")) continue;
      if (target.startsWith("#")) continue;
      checked++;
      const path = target.split("#")[0];
      if (!path) continue;
      const resolved = join(dirname(file), path);
      if (!existsSync(resolved)) {
        problems.push(
          `${relative(root, file)} points at ${target}, which is not there`,
        );
      }
    }
  }

  return { problems, checked, documents: shippedDocuments(root).length };
}
