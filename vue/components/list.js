// ui-moods · List
//
// The list is a real ul and the rows are real li, so the reader is told how
// many rows there are and can step from one to the next. The wrapper owns the
// frame and the rule between the rows; the rows themselves are the caller's
// own elements, and the wrapper puts um-list__item on each of them.
//
// The named slots fill the one row the wrapper writes when the caller wrote
// no rows of their own. It is the shape the documentation shows, so a caller
// who wants to see the primitive can write four slots and get a whole row,
// and a caller with rows of their own is not given an extra one.

import { defineComponent, cloneVNode, h } from "vue";

/** The three forms the list can take; the plain one is the base class. */
const VARIANTS = ["plain", "inset", "bordered"];

/** The sizes the list can take; the medium one is the base class. */
const SIZES = ["sm", "md", "lg"];

export const UMList = defineComponent({
  name: "UMList",
  example: "rows",
  props: {
    variant: { type: String, default: "plain" },
    size: { type: String, default: "md" },
    split: { type: Boolean, default: true },
    hoverable: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      const rows = slots.default ? slots.default() : [];
      return h(
        "ul",
        {
          class: [
            "um-list",
            VARIANTS.includes(props.variant) ? `um-list--${props.variant}` : null,
            SIZES.includes(props.size) && props.size !== "md"
              ? `um-list--${props.size}`
              : null,
            // The divider is on by default — the base class on its own — so
            // taking it away is the thing that needs saying.
            props.split ? null : "um-list--no-split",
            props.hoverable ? "um-list--hoverable" : null,
          ],
        },
        rows.length ? rows.map((row) => paint(row)) : [fallbackRow(slots)],
      );
    };
  },
});

/**
 * The class a row carries.
 *
 * A row is an li, so the wrapper knows which of the caller's elements are
 * rows without being told. The caller's own class travels with it: the
 * wrapper adds the row's class and leaves everything else alone.
 */
function paint(vnode) {
  if (!vnode || typeof vnode !== "object") return vnode;
  if (vnode.type !== "li") return vnode;
  return cloneVNode(vnode, { class: "um-list__item" });
}

/**
 * The list with nothing in it.
 *
 * The one row the wrapper writes is the shape the documentation shows: the
 * leading part, the body with the title and the description under it, and
 * the trailing part. A part with nothing in it takes no room — the
 * stylesheet says so — so an empty row is an empty row and not a row with
 * three gaps in it.
 */
function fallbackRow(slots) {
  return h("li", { class: "um-list__item" }, [
    h("span", { class: "um-list__leading" }, slots.leading ? slots.leading() : []),
    h("div", { class: "um-list__body" }, [
      h("span", { class: "um-list__title" }, slots.title ? slots.title() : []),
      h("span", { class: "um-list__description" }, slots.description ? slots.description() : []),
    ]),
    h("span", { class: "um-list__meta" }, slots.meta ? slots.meta() : []),
  ]);
}
