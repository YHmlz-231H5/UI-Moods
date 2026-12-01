// ui-moods · the accessibility measurement, as a module.
//
//   measureA11y(root, label)
//
// The checks are the ones a stylesheet cannot make and a component can still
// get wrong:
//
// 1. A reference that points at nothing. `aria-labelledby` names an element by
//    its id, and if the id is not on the page the browser ignores the whole
//    attribute — so the thing it was meant to name ends up with no name at
//    all. `aria-describedby`, `aria-controls`, `aria-owns`,
//    `aria-activedescendant`, a label's `for` and a table's `headers` work
//    the same way.
//
// 2. A reference that points at something the reader cannot see. The id is
//    there and the name is still empty, because the browser computes a name
//    from what it can see.
//
//    Only one of the references is like that. A name is read off the page, so
//    `aria-labelledby` has to point at something the reader can see. The
//    others are not names: a `aria-describedby` pointing at a tooltip that is
//    closed, an `aria-controls` pointing at a panel that is not open, a
//    label's `for` pointing at a radio that is hidden behind the stars it
//    draws — those are how those things are written down, and the reader is
//    not missing anything the reference was meant to give them.
//
// 3. An id written down twice. The second one wins, so the first element that
//    pointed at it points at the wrong thing — and on a page of examples, two
//    examples that both wrote `id="title"` are two elements with one name.
//
// 4. A role the reader's software does not know. The element is announced
//    with no role at all, which is a quieter failure than a wrong one.
//
// 5. A control the keyboard can reach inside an `aria-hidden` tree. It is
//    focusable and it is invisible to the reader: the keyboard walks into
//    something the screen reader has never heard of.
//
// 6. A role that has to be named and is not. A dialog with no name is a
//    dialog the reader cannot tell apart from the page behind it.
//
// What it does not check is everything a full audit would: colour contrast is
// the contrast probe's, the keyboard is the keyboard probe's, and the name of
// a control is the keyboard probe's. This is the part that is the markup's
// own — the part a stylesheet can never be blamed for and never fixed by.

/** The roles, as ARIA 1.2 has them. */
const ROLES = new Set([
  "alert", "alertdialog", "application", "article", "banner", "blockquote",
  "button", "caption", "cell", "checkbox", "code", "columnheader", "combobox",
  "complementary", "contentinfo", "definition", "deletion", "dialog",
  "directory", "document", "emphasis", "feed", "figure", "form", "generic",
  "grid", "gridcell", "group", "heading", "img", "insertion", "link", "list",
  "listbox", "listitem", "log", "main", "marquee", "math", "menu", "menubar",
  "menuitem", "menuitemcheckbox", "menuitemradio", "meter", "navigation",
  "none", "note", "option", "paragraph", "presentation", "progressbar", "radio",
  "radiogroup", "region", "row", "rowgroup", "rowheader", "scrollbar", "search",
  "searchbox", "separator", "slider", "spinbutton", "status", "strong",
  "subscript", "suggestion", "superscript", "switch", "tab", "table",
  "tablist", "tabpanel", "term", "textbox", "time", "timer", "toolbar",
  "tooltip", "tree", "treegrid", "treeitem",
]);

/** The attributes that name something else by its id. */
const REFERENCES = [
  "aria-labelledby",
  "aria-describedby",
  "aria-controls",
  "aria-owns",
  "aria-activedescendant",
  "aria-errormessage",
  "aria-details",
  "aria-flowto",
  "for",
  "headers",
  "list",
];

/** The roles a reader has to be able to tell apart, so they have to be named. */
const NAME_ROLES = new Set(["dialog", "alertdialog", "progressbar", "meter"]);

/**
 * The roles whose name may be their own text.
 *
 * A tooltip says what it says: the words in the bubble are the name, and
 * ARIA says so — the name of a tooltip may come from its contents. The one
 * catch is that the bubble is hidden until the pointer asks for it, which is
 * not the same as having no name.
 */
const CONTENT_NAME_ROLES = new Set(["tooltip"]);

/**
 * The references whose target has to be visible.
 *
 * A name is computed from what the reader can see, so a `aria-labelledby`
 * that points at something hidden gives an empty name. Every other reference
 * only has to point at something that is there.
 */
const MUST_BE_VISIBLE = new Set(["aria-labelledby"]);

/** The elements the keyboard can reach. */
const FOCUSABLE = "a[href], area[href], button, input, select, textarea, iframe, [tabindex]";

/**
 * The measurement.
 *
 * @param {Element} root the tree to check
 * @param {string} label what to call it in a report
 */
export function measureA11y(root, label) {
  const rows = [];
  let measurements = 0;
  const doc = root.ownerDocument ?? document;

  const fail = (element, check, detail) => {
    rows.push({ group: label, element: describe(element), check, detail });
  };

  // --- 1 and 2: the references ---------------------------------------------
  for (const el of root.querySelectorAll(REFERENCES.map((a) => `[${a}]`).join(","))) {
    for (const attr of REFERENCES) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      for (const id of value.trim().split(/\s+/).filter(Boolean)) {
        measurements++;
        const target = doc.getElementById(id);
        if (!target) {
          fail(el, "reference", `${attr}="${id}" points at nothing`);
        } else if (MUST_BE_VISIBLE.has(attr) && !visible(target)) {
          fail(el, "reference", `${attr}="${id}" points at something the reader cannot see`);
        }
      }
    }
  }

  // --- 3: the ids written down more than once ------------------------------
  const ids = new Map();
  for (const el of root.querySelectorAll("[id]")) {
    if (!el.id) continue;
    if (!ids.has(el.id)) ids.set(el.id, []);
    ids.get(el.id).push(el);
  }
  for (const [id, els] of ids) {
    if (els.length < 2) continue;
    measurements++;
    fail(els[1], "id", `id="${id}" is written down ${els.length} times`);
  }

  // --- 4 and 6: the roles --------------------------------------------------
  for (const el of root.querySelectorAll("[role]")) {
    const value = (el.getAttribute("role") ?? "").trim();
    if (!value) continue;
    // A role attribute may hold a fallback list; the first one is the role.
    const role = value.split(/\s+/)[0];
    measurements++;
    if (!ROLES.has(role)) {
      fail(el, "role", `role="${role}" is not a role`);
      continue;
    }
    if (NAME_ROLES.has(role) && !named(el)) {
      fail(el, "name", `role="${role}" has no name`);
    } else if (CONTENT_NAME_ROLES.has(role) && !named(el) && !contentNamed(el)) {
      fail(el, "name", `role="${role}" has no name`);
    }
  }

  // --- 5: a control inside an aria-hidden tree ------------------------------
  for (const el of root.querySelectorAll("[aria-hidden='true'], [aria-hidden='True']")) {
    for (const focusable of [el, ...el.querySelectorAll(FOCUSABLE)]) {
      if (!focusable.matches(FOCUSABLE)) continue;
      measurements++;
      fail(focusable, "aria-hidden", "a control the keyboard can reach is inside aria-hidden");
    }
  }

  return { measurements, failures: rows.length, rows };
}

/** Whether the reader can see this at all. */
function visible(el) {
  if (el.hasAttribute("hidden")) return false;
  const s = getComputedStyle(el);
  return s.display !== "none" && s.visibility !== "hidden";
}

/**
 * Whether the element is named by something the browser can use.
 *
 * A name for a dialog or a progress bar has to be written down: its own text
 * is the content, not the name.
 */
function named(el) {
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const targets = labelledby
      .trim()
      .split(/\s+/)
      .map((id) => el.ownerDocument.getElementById(id))
      .filter(Boolean);
    if (targets.length) return true;
  }
  if ((el.getAttribute("aria-label") ?? "").trim()) return true;
  if ((el.getAttribute("title") ?? "").trim()) return true;
  return false;
}

/**
 * Whether the element's own words are enough to name it.
 *
 * This is the name-from-contents case: a tooltip is named by what it says.
 */
function contentNamed(el) {
  return ((el.textContent ?? "").trim().length ?? 0) > 0;
}

/** How an element is written in a report. */
function describe(el) {
  const cls = (el.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean).join(".");
  return el.tagName.toLowerCase() + (cls ? `.${cls}` : "");
}
