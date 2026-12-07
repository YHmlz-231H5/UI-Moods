// ============================================================================
// ui-moods · the plain-JavaScript entry
//
// A host that is not using Vue still needs two things from the package: the
// stylesheets, and a way to put a mood on the document. This file is the
// second one.
//
// It is an ES module, so a bundler can take it. The switcher itself stays a
// plain script — the documentation site and every script-tag host load it that
// way, and a classic script carrying an export is a syntax error there — so
// this file imports it for what it does and hands its API on.
//
// Everything here is safe to import where there is no document: the switcher
// steps aside, and the functions answer with nothing instead of throwing.
//
//   import { setTheme } from "ui-moods";
//   setTheme("night");
// ============================================================================

import "./themes/switcher.js";

/**
 * The switcher's own API, when there is a document to change.
 *
 * Null on the server: there is nothing to put a mood on yet.
 */
export const UMTheme = globalThis.UMTheme ?? null;

/** The attribute the mood is written to. */
export const themeAttribute = UMTheme ? UMTheme.attribute : "data-um-theme";

/** Where the remembered mood is kept. */
export const themeStorageKey = UMTheme ? UMTheme.storageKey : "um-theme";

/**
 * Put a mood on the document.
 *
 * @param {string} id a mood id; one that does not exist is refused
 * @returns {string | null} the mood in force afterwards
 */
export function setTheme(id) {
  return UMTheme ? UMTheme.set(id) : null;
}

/**
 * The mood in force right now.
 *
 * @returns {string | null}
 */
export function getTheme() {
  return UMTheme ? UMTheme.get() : null;
}

/**
 * Every mood the library ships.
 *
 * @returns {Promise<{ all: string[], light: string[], dark: string[] }>}
 */
export function listThemes() {
  return UMTheme ? UMTheme.list() : Promise.resolve({ all: [], light: [], dark: [] });
}

/**
 * Step to the next mood.
 *
 * @returns {Promise<string | null>}
 */
export function cycleTheme() {
  return UMTheme ? UMTheme.cycle() : Promise.resolve(null);
}
