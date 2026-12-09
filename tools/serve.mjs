#!/usr/bin/env node
// ui-moods serve — minimal local gallery.
// Sources: moods.json (index) + moods/<id>/specimen.html + tokens.json.
// No build step, no external dependencies.

import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveServedPath } from "./lib/serve-paths.mjs";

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
  return resolveServedPath(root, pathname);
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
