// ui-moods · the keyboard measurement, as a module.
//
// The probe is a measuring instrument, not a page anybody looks at. It asks
// one question of every control the library ships: can a reader who never
// touches a mouse find it, name it, and see where they are?
//
// Three of the other instruments in this repository look at the picture, and
// the picture can be perfect while the keyboard is useless:
//
//   - the contrast probe says the colours are right;
//   - the geometry probe says the boxes are where they were asked to be;
//   - the state probe says the selected thing looks different from the
//     unselected one.
//
// None of them notices that the focus ring is never painted, that the
// button's accessible name is an empty string, or that a control announces
// itself as a button and sits outside the tab order so the keyboard can
// never reach it. A reader with a keyboard would call all three libraries
// unusable, and every other instrument would say they were fine.
//
// So this one asks three separate questions of every focusable thing:
//
//   1. Is it named?      — can a screen reader say what it is?
//   2. Is it reachable?  — can the Tab key get there at all?
//   3. Is it visible?    — when it has the focus, can the reader see it?
//
// And then it asks the follow-up question that matters most: the focus
// indicator is a coloured shape, so it has to be readable against whatever it
// sits on. WCAG 2.2 asks 3:1 of a non-text indicator, and a focus ring is a
// non-text indicator.
//
// The measurement itself is not re-implemented here — it is the focus
// measurement, imported. The same module measures the app packs, so the two
// probes cannot disagree about what "a control the keyboard can use" means.
//
// One thing has to be true before any of this can be measured, and it is not
// a property of the library: the browser has to be in *keyboard* mode. The
// browser only paints a `:focus-visible` ring when the reader's last
// interaction was a keypress, and a probe that focuses things with a script
// is asking the browser a question it will answer "no" to. So the driver
// presses a real Tab key before the page measures anything, and the page
// waits for that to have happened.
//
// And when the browser will not play along — the page was opened by hand and
// nobody pressed a key — the probe does not blame the library. It falls back
// to the stylesheet: a control that no `:focus-visible` rule can reach has no
// ring of its own, whatever the browser feels like doing. That reading does
// not need keyboard mode, so it is always available.

import { loadStyles, hex } from "./contrast-measure.js";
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
 * interaction was a keypress. A probe that focuses with a script is asking
 * the browser a question it will answer "no" to, so the driver presses a
 * real Tab first and says so here. When the page is opened by hand and
 * nobody pressed a key, the wait runs out and the probe falls back to the
 * stylesheet rather than blaming the library.
 */
async function waitForKeyboard(timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (window.__UM_KEYBOARD__) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

export async function measureKeyboard() {
  await loadStyles("whole");

  const keyboard = await waitForKeyboard();

  const catalogue = await fetch("/components/index.json").then((r) => r.json());
  const themeIndex = await fetch("/themes/index.json").then((r) => r.json());

  // Every component's live examples, lifted out of its documentation page.
  const chunks = [];
  for (const c of catalogue.components) {
    const html = await fetch(`/site/component/${c.id}.html`).then((r) => r.text());
    const doc = new DOMParser().parseFromString(html, "text/html");
    const section = document.createElement("section");
    section.dataset.component = c.id;
    for (const demo of doc.querySelectorAll(".example__demo")) {
      const box = document.createElement("div");
      box.className = "probe__demo";
      box.append(...demo.cloneNode(true).childNodes);
      section.append(box);
    }
    chunks.push(section);
  }

  const stage = document.getElementById("stage");
  const rules = focusRules();

  const rows = [];

  let measurements = 0;
  let focusables = 0;
  let focusVisible = 0;
  let named = 0;

  for (const theme of themeIndex.themes) {
    document.documentElement.setAttribute("data-um-theme", theme.id);
    // The attribute write is synchronous for the cascade, but the browser may
    // still be holding the old computed values; a forced layout settles it.
    void document.body.offsetHeight;

    for (const section of chunks) {
      stage.replaceChildren(section);
      const id = section.dataset.component;

      for (const el of section.querySelectorAll("*")) {
        if (el.tagName === "INPUT" && el.type === "hidden") continue;

        const role = (el.getAttribute("role") ?? "").toLowerCase();
        const mustReach = LEAF_ROLES.has(role);
        const tabbable = el.tabIndex >= 0;
        if (!tabbable && !mustReach) continue;

        if (!isRendered(el)) continue;
        if (isDisabled(el)) continue;
        if (isHiddenFromReader(el)) continue;

        // --- can the reader reach it? ---------------------------------------
        if (mustReach && !tabbable) {
          measurements++;
          rows.push({
            theme: theme.id,
            component: id,
            check: "role-unreachable",
            element: labelOf(el),
            detail: `it says role="${role}", but the keyboard cannot reach it`,
          });
          continue;
        }

        if (!tabbable) continue;

        focusables++;

        // --- can the reader name it? -----------------------------------------
        measurements++;
        const name = accessibleName(el);
        if (name) {
          named++;
        } else {
          rows.push({
            theme: theme.id,
            component: id,
            check: "no-accessible-name",
            element: labelOf(el),
            detail: "nothing names it: no aria-label, no label, no title, no text",
          });
        }

        // --- does the library paint a ring for it? --------------------------
        const group = focusGroup(el);
        const ruled = hasFocusRule(group, rules);

        if (!ruled) {
          measurements++;
          rows.push({
            theme: theme.id,
            component: id,
            check: "focus-no-rule",
            element: labelOf(el),
            detail: "no rule in the library reaches it when it has the focus",
          });
          continue;
        }

        // --- can the reader see it? ------------------------------------------
        const m = measureFocus(el);
        if (m.visible) focusVisible++;

        if (!m.focused) {
          rows.push({
            theme: theme.id,
            component: id,
            check: "focus-refused",
            element: labelOf(el),
            detail: "it is in the tab order, but focusing it does nothing",
          });
          continue;
        }

        if (!m.changedCount) {
          rows.push({
            theme: theme.id,
            component: id,
            check: "focus-invisible",
            element: labelOf(el),
            detail: `focusing it changes nothing the reader can see — ${m.diffs.join(" | ") || "nothing visible changed"}`,
          });
          continue;
        }

        // --- can the reader read the ring? -----------------------------------
        if (!m.indicator || !m.indicator.color) continue;
        const fg = m.indicator.fg;
        const behind = m.indicator.bg;
        const r = m.indicator.ratio;
        measurements++;
        if (r < 3) {
          rows.push({
            theme: theme.id,
            component: id,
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
    }
  }

  stage.replaceChildren();

  return {
    measurements,
    failures: rows.length,
    focusables,
    focusVisible,
    named,
    keyboard,
    rows,
  };
}
