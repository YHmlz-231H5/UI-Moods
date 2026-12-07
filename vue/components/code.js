// ui-moods · Code
//
// The lines of a program are the caller's own elements: the wrapper puts the
// line's class on each one, the way the chat puts the message's class on each
// of the caller's messages. The kind of a line — a keyword, a string, a
// comment — travels with the caller's own class, so a line can be a keyword
// and still say something else about itself.
//
// The frame is the library's: the border, the radius, the type and the colour
// of the words. The program is the caller's, because the library ships no
// program.

import { defineComponent, h, cloneVNode } from "vue";

export const UMCode = defineComponent({
  name: "UMCode",
  example: "a-block",
  setup(props, { slots }) {
    return () => {
      const lines = slots.default ? slots.default() : [];
      return h("div", { class: "um-code" }, lines.length ? lines.map(paint) : [ownLine()]);
    };
  },
});

/**
 * The class a line carries.
 *
 * A line is a div, so the wrapper knows which of the caller's elements are
 * lines without being told. The caller's own class travels with it — the
 * wrapper adds the line's class and leaves everything else alone, so a line
 * that is a keyword can say so with `um-code__line--keyword`.
 */
function paint(vnode) {
  if (!vnode || typeof vnode !== "object") return vnode;
  if (vnode.type !== "div") return vnode;
  return cloneVNode(vnode, { class: "um-code__line" });
}

/**
 * The one line the wrapper writes when the caller wrote none, so that a block
 * with nothing in it still shows the shape the documentation shows.
 */
function ownLine() {
  return h("div", { class: "um-code__line" });
}
