#!/usr/bin/env node
// ui-moods serve — minimal local gallery.
// Sources: moods.json (index) + moods/<id>/specimen.html + tokens.json.
// No build step, no external dependencies.

import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] || process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".md": "text/markdown; charset=utf-8",
};

function resolveFile(pathname) {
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

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const pathname = decodeURIComponent(url.pathname);
  const filePath = resolveFile(pathname);

  if (!filePath || !existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }

  let data;
  try {
    data = readFileSync(filePath);
  } catch (err) {
    // A file that vanished between the check and the read — the build rewrites
    // these constantly — is a 404, not a crash.
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }

  res.writeHead(200, {
    "Content-Type": MIME[extname(filePath)] || "application/octet-stream",
    // A local preview of files that are rebuilt constantly: a cached copy is
    // a stale copy, and measuring one is worse than not measuring at all.
    "Cache-Control": "no-store",
  });
  res.end(data);
}).listen(port, () => {
  console.log(`ui-moods gallery: http://localhost:${port}`);
});
