// The links in the shipped documents, seen from the package.
//
// The doc-links gate asks one question: does this link point at something
// that is there? This gate asks the other one: is that something in the
// package?
//
// The two questions are not the same, and the difference is where a host
// stands. A document that ships with the package and points at a file the
// package does not carry is a promise the host cannot keep: the reader
// follows the link inside node_modules and lands on nothing, and there is no
// clone beside it to look in. The package carried README.md and
// docs/host-guide.md, and both of them pointed at ./AGENTS.md and
// ./reports/m3 — two files the package did not carry. In the repository the
// links resolved, so every gate was quiet; in an installed copy they did not.
//
// Build output is the exception, and it is an exception on purpose. The
// specimen pages, the app screens and the documentation site are products,
// not sources: the package does not carry them, and it carries the tools
// that make them. A link to one of those is a promise the host can keep —
// the copy builds them in place and the link resolves — so it is allowed.
//
// What is not allowed is a link to a file that is neither shipped nor built.
// That is a dead end the host cannot get out of.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { shippedDocuments, linksIn } from "./doc-links.mjs";

/** npm always ships these, whatever the `files` list says. */
const ALWAYS_SHIPPED = new Set(["package.json", "README.md", "LICENSE", "LICENCE"]);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * One entry of the package's `files` list, as a test for a path.
 *
 * A directory entry covers everything under it. An entry with a `*` covers
 * one segment — the same shape the list already uses for the mood files.
 */
function toMatcher(entry) {
  const clean = entry.replace(/^\.\//, "").replace(/\/+$/, "");
  if (!clean.includes("*")) {
    return (p) => p === clean || p.startsWith(`${clean}/`);
  }
  const pattern = clean
    .split("/")
    .map((segment) =>
      segment
        .split("*")
        .map(escapeRe)
        .join("[^/]*"),
    )
    .join("/");
  const re = new RegExp(`^${pattern}$`);
  return (p) => re.test(p);
}

/**
 * The build products: the files the package's own tools make, in the places
 * they make them.
 */
export function isBuildProduct(path) {
  if (/^moods\/[^/]+\/specimen\.html$/.test(path)) return true;
  if (/^apps\/[^/]+\/screens\//.test(path)) return true;
  if (path.startsWith("site/")) return true;
  return false;
}

/**
 * The `.npmignore` files inside the package.
 *
 * npm reads them, so a directory entry in `files` is not the whole story:
 * `examples/` is in the list, and `examples/vue-app/.npmignore` keeps that
 * example project's own `node_modules` and `dist` out. A link into one of
 * those is a link to nothing, and the gate has to say so.
 *
 * The patterns are read the way npm reads them — a name covers the file or
 * the directory and everything under it, and `*` stands for one segment.
 */
function isIgnored(root, relPath) {
  const segments = relPath.split("/");
  for (let depth = 0; depth < segments.length; depth++) {
    const dir = segments.slice(0, depth).join("/");
    const ignoreFile = join(root, dir, ".npmignore");
    if (!existsSync(ignoreFile)) continue;
    const patterns = readFileSync(ignoreFile, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));
    const rest = segments.slice(depth).join("/");
    for (const pattern of patterns) {
      const clean = pattern.replace(/^\//, "").replace(/\/+$/, "");
      if (!clean) continue;
      if (clean.includes("*")) {
        const re = new RegExp(`^${clean.split("*").map(escapeRe).join("[^/]*")}$`);
        if (re.test(rest.split("/")[0]) || re.test(rest)) return true;
      } else if (rest === clean || rest.startsWith(`${clean}/`)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * The check: every relative link in a shipped document points at a file the
 * package carries, or at a file the package's tools can make.
 */
export function checkPackageLinks(root) {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const matchers = (pkg.files || []).map(toMatcher);
  const ships = (path) => ALWAYS_SHIPPED.has(path) || matchers.some((m) => m(path));

  const problems = [];
  let checked = 0;
  let shipped = 0;
  let build = 0;

  for (const file of shippedDocuments(root)) {
    const markdown = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    for (const target of linksIn(markdown)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      if (target.startsWith("//")) continue;
      if (target.startsWith("#")) continue;
      const path = target.split("#")[0];
      if (!path) continue;
      const resolved = join(dirname(file), path);
      // A link to nothing at all is the doc-links gate's business, not this
      // gate's: this one only judges files that are there.
      if (!existsSync(resolved)) continue;
      const rel = relative(root, resolved).replace(/\\/g, "/");
      if (rel.startsWith("..")) continue;
      checked++;
      if (ships(rel) && !isIgnored(root, rel)) {
        shipped++;
        continue;
      }
      if (isBuildProduct(rel)) {
        build++;
        continue;
      }
      problems.push(
        `${relative(root, file).replace(/\\/g, "/")} points at ${target}, ` +
          `which the package does not ship`,
      );
    }
  }

  return { problems, checked, shipped, build };
}
