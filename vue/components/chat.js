// ui-moods · Chat
//
// A conversation is a list of messages, and the messages are the caller's own
// elements: the wrapper puts the message's class on each li, the way the list
// puts the row's class on each of the caller's rows. What is inside a message
// is the caller's too — the bubble, the words and the time.
//
// The three props describe the one message the wrapper writes when the caller
// wrote none, so that a chat with nothing in it still shows the shape the
// documentation shows. The `mine` prop says that this message is the reader's
// own: it stands at the end of the line and it takes the brand fill.

import { defineComponent, cloneVNode, h } from "vue";

export const UMChat = defineComponent({
  name: "UMChat",
  example: "conversation",
  props: {
    text: { type: String, default: "" },
    time: { type: String, default: "" },
    mine: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      const messages = slots.default ? slots.default() : [];
      return h(
        "ul",
        { class: "um-chat" },
        messages.length ? messages.map(paint) : [ownMessage(props)],
      );
    };
  },
});

/**
 * The class a message carries.
 *
 * A message is an li, so the wrapper knows which of the caller's elements are
 * messages without being told. The caller's own class travels with it — the
 * wrapper adds the message's class and leaves everything else alone, so a
 * message of the reader's own can say so with `um-chat__item--mine`.
 */
function paint(vnode) {
  if (!vnode || typeof vnode !== "object") return vnode;
  if (vnode.type !== "li") return vnode;
  return cloneVNode(vnode, { class: "um-chat__item" });
}

/**
 * The one message the wrapper writes when the caller wrote none.
 *
 * It is the shape the documentation shows: the bubble, the words in it and
 * the time under them.
 */
function ownMessage(props) {
  return h(
    "li",
    { class: ["um-chat__item", props.mine ? "um-chat__item--mine" : null] },
    [
      h("div", { class: "um-chat__bubble" }, [
        h("span", { class: "um-chat__text" }, props.text),
        h("time", { class: "um-chat__time", datetime: machineTime(props.time) }, props.time),
      ]),
    ],
  );
}

/**
 * The machine-readable form of a timestamp.
 *
 * The written time and the machine-readable one travel together in the `time`
 * element, so the attribute is only written when the value is one the
 * browser can read.
 */
function machineTime(timestamp) {
  return /^\d{4}-\d{2}-\d{2}/.test(timestamp) ? timestamp : undefined;
}
