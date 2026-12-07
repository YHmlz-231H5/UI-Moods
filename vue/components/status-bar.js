// ui-moods · StatusBar
//
// The bar a phone wears at the top of a screen. The library paints the bar
// and the two places the words go; the time and the marks are the caller's,
// because the library ships no clock and no marks.
//
// The time is a prop, so a caller that only wants the clock can say so; the
// marks are a slot, because they are the caller's own drawings in the
// library's icon frames.

import { defineComponent, h } from "vue";

export const UMStatusBar = defineComponent({
  name: "UMStatusBar",
  example: "the-bar",
  props: {
    time: { type: String, default: "" },
  },
  setup(props, { slots }) {
    return () =>
      h("div", { class: "um-status-bar" }, [
        h(
          "span",
          { class: "um-status-bar__clock" },
          slots.clock ? slots.clock() : props.time,
        ),
        h("span", { class: "um-status-bar__icons" }, slots.icons ? slots.icons() : []),
      ]);
  },
});
