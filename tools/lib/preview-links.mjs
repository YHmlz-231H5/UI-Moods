// ui-moods · the preview's own links, as a check.
//
// The preview is the only place a reader can walk the library: the registry
// home, the mood gallery, the component documentation, the thirty-two
// specimens. A link that leads nowhere is not a small thing there — it is
// the whole journey stopping.
//
// So every `href` and `src` on every preview page is resolved the way the
// browser resolves it — against the path the page is *served* at, not the
// path it sits at on disk — and the target has to be a file the preview
// server can answer with. The pages and their served paths come from the
// same rule the server uses (tools/lib/serve-paths.mjs), so the check cannot
// pass a link the server would answer with 404.
//
// The gallery and the registry home build their cards from JSON at runtime,
// so those links are not in any HTML file — they are checked against the two
// registry indices instead.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { previewSurfaces, resolveServedPath } from "./serve-paths.mjs";

/** The attributes that point somewhere. */
const ATTRS = /(?:href|src)\s*=\s*"([^"]*)"/gi;

/** Links that leave the preview on purpose. */
function isExternal(value) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value);
}

/**
 * The links a page owns.
 *
 * A specimen draws a whole product — its footer links to a pricing page, its
 * nav links to a documentation page — and those are drawings, not journeys.
 * The library's own journey on that page is the nav bar at the top, so only
 * that bar is checked there.
 */
function linksOf(html, scope) {
  if (scope !== "nav") return html;
  const start = html.indexOf('<nav class="s-nav"');
  if (start < 0) return "";
  const end = html.indexOf("</nav>", start);
  if (end < 0) return "";
  return html.slice(start, end);
}

/**
 * The two registries, each with the path its entries must have.
 *
 * A mood without a specimen page, or an app pack without its screen gallery,
 * is a card that leads nowhere.
 */
const REGISTRIES = [
  { file: "moods.json", key: "moods", target: (id) => `/moods/${id}/specimen.html` },
  { file: "apps.json", key: "apps", target: (id) => `/apps/${id}/screens/index.html` },
];

export function checkPreviewLinks(root) {
  const surfaces = previewSurfaces(root, readdirSync);
  const dead = [];
  let checked = 0;

  for (const surface of surfaces) {
    const file = join(root, surface.file);
    if (!existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const base = `http://preview${surface.url}`;
    for (const m of linksOf(html, surface.scope).matchAll(ATTRS)) {
      const value = m[1].trim();
      if (!value || isExternal(value)) continue;
      let url;
      try {
        url = new URL(value, base);
      } catch {
        dead.push({ page: surface.file, href: value, why: "not a URL" });
        continue;
      }
      if (url.origin !== "http://preview") continue;
      checked++;
      if (!resolveServedPath(root, url.pathname)) {
        dead.push({
          page: surface.file,
          href: value,
          why: `nothing is served at ${url.pathname}`,
        });
      }
    }
  }

  for (const registry of REGISTRIES) {
    const path = join(root, registry.file);
    if (!existsSync(path)) {
      dead.push({ page: registry.file, href: "(file)", why: "the registry index is missing" });
      continue;
    }
    const index = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    for (const item of index[registry.key] ?? []) {
      checked++;
      if (!resolveServedPath(root, registry.target(item.id))) {
        dead.push({
          page: registry.file,
          href: registry.target(item.id),
          why: `the registry names "${item.id}", but nothing is served there`,
        });
      }
    }
  }

  return { checked, dead, pages: surfaces.length };
}
