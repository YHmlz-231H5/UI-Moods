// ui-moods · the app packs, by keyboard.
//
// The app packs are the library's sharpest test, and the keyboard is the one
// thing about them that no instrument looked at. The contrast probe asked
// what the screen looked like; the geometry probe asked where its boxes were;
// nothing asked whether a reader who never touches a mouse could reach the
// controls at all.
//
// That question got sharper as the packs moved onto the component layer. The
// chrome alone put three hundred and ninety-five real controls on the sixty
// screens — real buttons, real links, real checkboxes — and a real control
// that cannot be reached, or cannot be named, or cannot be seen when it has
// the focus, is worse than the span it replaced: the span at least made no
// promise.
//
// So this measures the same three questions the component layer's own
// keyboard probe asks, on the screens themselves:
//
//   1. Is it named?      — can a screen reader say what it is?
//   2. Is it reachable?  — can the Tab key get there at all?
//   3. Is it visible?    — when it has the focus, can the reader see it?
//
// And then the follow-up question that matters most: the focus indicator is a
// coloured shape, so it has to be readable against whatever it sits on.
// WCAG 2.2 asks 3:1 of a non-text indicator, and a focus ring is one.
//
// The screen is the page being measured — not a copy of it in a frame — so
// the browser is in keyboard mode in the very document a reader would meet,
// and the ring the reader would see is the ring this measures.
//
// The measurement is the focus measurement, imported: one implementation of
// what "a control the keyboard can use" means, so the two probes cannot
// disagree about it.

import { hex } from "./contrast-measure.js";
import {
  LEAF_ROLES,
  accessibleName,
  focusGroup,
  focusRules,
  hasFocusRule,
  isDisabled,
  isHiddenFromReader,
  isRendered,
  labelOf,
  measureFocus,
} from "./focus-measure.js";

/**
 * Wait for the driver to put the browser in keyboard mode.
 *
 * The browser paints a `:focus-visible` ring only when the reader's last
 * interaction was a keypress, so the driver presses a real Tab before the
 * screen is measured. The wait is what keeps the measurement from running
 * before that has happened — a reading taken too early would find no rings
 * anywhere and call every control on the screen broken.
 */
async function waitForKeyboard(timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (window.__UM_KEYBOARD__) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

/**
 * Measure one screen.
 *
 * @param {string} app    the app pack the screen belongs to
 * @param {string} screen the screen's own name
 */
export async function measureAppKeyboard(app, screen) {
  const keyboard = await waitForKeyboard();

  const rules = focusRules();

  const rows = [];

  /** The controls that change something when focused, but paint no shape. */
  const noIndicator = [];

  let measurements = 0;
  let focusables = 0;
  let focusVisible = 0;
  let named = 0;

  for (const el of document.querySelectorAll("*")) {
    if (el.tagName === "INPUT" && el.type === "hidden") continue;

    const role = (el.getAttribute("role") ?? "").toLowerCase();
    const mustReach = LEAF_ROLES.has(role);
    const tabbable = el.tabIndex >= 0;
    if (!tabbable && !mustReach) continue;

    if (!isRendered(el)) continue;
    if (isDisabled(el)) continue;
    if (isHiddenFromReader(el)) continue;

    const where = { app, screen: `${app}/${screen}` };

    // --- can the reader reach it? -----------------------------------------
    if (mustReach && !tabbable) {
      measurements++;
      rows.push({
        ...where,
        check: "role-unreachable",
        element: labelOf(el),
        detail: `it says role="${role}", but the keyboard cannot reach it`,
      });
      continue;
    }

    if (!tabbable) continue;

    focusables++;

    // --- can the reader name it? -------------------------------------------
    measurements++;
    const name = accessibleName(el);
    if (name) {
      named++;
    } else {
      rows.push({
        ...where,
        check: "no-accessible-name",
        element: labelOf(el),
        detail: "nothing names it: no aria-label, no label, no title, no text",
      });
    }

    // --- does any rule paint a ring for it? -------------------------------
    const group = focusGroup(el);
    const ruled = hasFocusRule(group, rules);

    if (!ruled) {
      measurements++;
      rows.push({
        ...where,
        check: "focus-no-rule",
        element: labelOf(el),
        detail: "no rule in the page's stylesheets reaches it when it has the focus",
      });
      continue;
    }

    // --- can the reader see it? --------------------------------------------
    const m = measureFocus(el);
    if (m.visible) focusVisible++;

    if (!m.focused) {
      rows.push({
        ...where,
        check: "focus-refused",
        element: labelOf(el),
        detail: "it is in the tab order, but focusing it does nothing",
      });
      continue;
    }

    if (!m.changedCount) {
      rows.push({
        ...where,
        check: "focus-invisible",
        element: labelOf(el),
        detail: `focusing it changes nothing the reader can see — ${m.diffs.join(" | ") || "nothing visible changed"}`,
      });
      continue;
    }

    // --- can the reader read the ring? -------------------------------------
    //
    // The control changed when it took the focus, but what changed is not a
    // shape: no outline, no shadow, no border that moved colour. A colour of
    // its own is not a focus indicator — WCAG asks for something the reader
    // can point at.
    if (!m.indicator || !m.indicator.color) {
      noIndicator.push({
        ...where,
        element: labelOf(el),
        detail: `it changes when focused, but it paints no shape — ${m.diffs.join(" | ") || "nothing visible changed"}`,
      });
      continue;
    }
    const fg = m.indicator.fg;
    const behind = m.indicator.bg;
    const r = m.indicator.ratio;
    measurements++;
    if (r < 3) {
      rows.push({
        ...where,
        check: "focus-contrast",
        element: labelOf(el),
        fg: hex(fg),
        bg: hex(behind),
        ratio: Number(r.toFixed(2)),
        need: 3,
        detail: `the ${m.indicator.kind} that shows the focus does not read against what it sits on — ${m.diffs.join(" | ") || "nothing visible changed"}`,
      });
    }
  }

  return {
    measurements,
    failures: rows.length,
    focusables,
    focusVisible,
    named,
    keyboard,
    noIndicator,
    rows,
  };
}
