// ui-moods · the paths the preview server can serve.
//
// The preview server (tools/serve.mjs) and the link check
// (tools/preview-links-check.mjs) must agree on one thing: which path serves
// which file. If they disagree, the check passes a link the server will not
// answer — so the rule lives here and both sides use it.

import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

/**
 * The file behind a served path, or null when the server would answer 404.
 *
 * The rules are the server's rules: `/` and `/index.html` are the library
 * home, `/gallery.html` is the mood gallery, and the built surfaces —
 * specimens, app screens, the documentation site, the reports — are served
 * from the repository root, exactly as a consumer would link them.
 */
export function resolveServedPath(root, pathname) {
  if (pathname === "/") pathname = "/index.html";
  let filePath;
  if (pathname === "/index.html") {
    filePath = join(root, "tools", "index.html");
  } else if (pathname === "/gallery.html") {
    filePath = join(root, "tools", "gallery.html");
  } else if (pathname === "/moods.json") {
    filePath = join(root, "moods.json");
  } else if (pathname === "/apps.json") {
    filePath = join(root, "apps.json");
  } else if (pathname.startsWith("/lib/")) {
    // The gallery imports the artwork generator as an ES module, so the
    // thumbnails it draws come from the same code the app screens use.
    filePath = join(root, "tools", pathname.replace(/^\/lib\//, "lib/"));
  } else if (pathname.startsWith("/probe/")) {
    // The measuring instruments: a contrast probe and a geometry probe, both
    // of which need the component layer and the themes served from the root.
    filePath = join(root, "tools", pathname.replace(/^\/probe\//, "probe/"));
  } else if (
    pathname.startsWith("/moods/") ||
    pathname.startsWith("/apps/") ||
    // The reports: the standalone pages a review reads in a browser.
    pathname.startsWith("/reports/") ||
    // The component library, its theme packages and the documentation site
    // are served from the repository root, exactly as a consumer would link
    // them. `css/` is the same stylesheet cut into pieces — the shared layer
    // and one file per component — and a host links it the same way.
    pathname.startsWith("/components/") ||
    pathname.startsWith("/css/") ||
    pathname.startsWith("/themes/") ||
    // The typefaces the moods declare, self-hosted. A page that paints a
    // mood needs the face behind it, and the face is a file in the
    // repository like any other.
    pathname.startsWith("/fonts/") ||
    pathname.startsWith("/tokens/") ||
    pathname.startsWith("/site/") ||
    pathname.startsWith("/types/")
  ) {
    filePath = join(root, pathname);
  } else {
    return null;
  }
  const resolved = normalize(filePath);
  const rootResolved = normalize(root);
  if (!resolved.startsWith(rootResolved)) return null;
  if (!existsSync(resolved)) return null;

  // A directory is a request for its index, not a request for a file. Reading
  // one throws EISDIR, and an unhandled throw inside the request handler
  // takes the whole server down — so a stray `/site/` would stop the preview
  // for everything else too.
  if (statSync(resolved).isDirectory()) {
    const index = join(resolved, "index.html");
    if (!existsSync(index)) return null;
    return index;
  }
  return resolved;
}

/**
 * The pages a reader walks through, with the path each one is served at.
 *
 * A link is only a link if the page it sits on knows where it is. So the
 * check needs both halves: the file that holds the link, and the path that
 * file is served at — the base a relative link is resolved against.
 */
export function previewSurfaces(root, readdirSync) {
  const surfaces = [
    { file: "tools/index.html", url: "/", scope: "all" },
    { file: "tools/gallery.html", url: "/gallery.html", scope: "all" },
    { file: "site/index.html", url: "/site/index.html", scope: "all" },
  ];
  for (const name of readdirSync(join(root, "site", "component"))) {
    if (!name.endsWith(".html")) continue;
    surfaces.push({ file: `site/component/${name}`, url: `/site/component/${name}`, scope: "all" });
  }
  for (const name of readdirSync(join(root, "moods"))) {
    const file = `moods/${name}/specimen.html`;
    if (!existsSync(join(root, file))) continue;
    // A specimen shows a fictional product: its footer, its pricing page and
    // its documentation are drawings of links, not links of the library. What
    // the library owns there is the nav at the top of the page.
    surfaces.push({ file, url: `/moods/${name}/specimen.html`, scope: "nav" });
  }
  return surfaces;
}
