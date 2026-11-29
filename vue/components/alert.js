// ui-moods · Alert
//
// An alert is six elements: the icon, the glyph disc, the mark chip, the body,
// the title and the description — and, when the alert can be closed, the close
// button.
//
// The icon, the glyph disc and the close button are in the markup either way,
// and the classes are what show them: the stylesheet decides what a panel
// carries, so a host that writes the markup by hand gets the same alert the
// wrapper draws. The glyph disc shows itself when something is in it — the
// wrapper writes it empty when the caller has no mark to give.

import { defineComponent, h } from "vue";

export const UMAlert = defineComponent({
  name: "UMAlert",
  example: "variants",
  props: {
    variant: { type: String, default: "primary" },
    center: { type: Boolean, default: false },
    closable: { type: Boolean, default: false },
    showIcon: { type: Boolean, default: false },
    effect: { type: String, default: "light" },
  },
  emits: ["close"],
  setup(props, { slots, emit }) {
    return () =>
      h(
        "div",
        {
          class: [
            "um-alert",
            `um-alert--${props.variant}`,
            props.center ? "um-alert--center" : null,
            props.closable ? "um-alert--closable" : null,
            props.showIcon ? "um-alert--show-icon" : null,
            // The light surface is the base class on its own; the other two
            // are the runs that paint the panel itself.
            props.effect === "dark" ? "um-alert--effect-dark" : null,
            props.effect === "plain" ? "um-alert--effect-plain" : null,
          ],
        },
        [
          h("span", { class: "um-alert__icon" }),
          h("span", { class: "um-alert__glyph" }, slots.glyph ? slots.glyph() : []),
          h("span", { class: "um-alert__mark" }, slots.mark ? slots.mark() : []),
          h("div", { class: "um-alert__body" }, [
            h("span", { class: "um-alert__title" }, slots.title ? slots.title() : []),
            h("span", { class: "um-alert__description" }, slots.default ? slots.default() : []),
          ]),
          // The button is real, so it is in the tab order. What closing the
          // alert means is the host's business: the wrapper only reports it.
          h("button", {
            class: "um-alert__close",
            type: "button",
            "aria-label": "Close",
            onClick: () => emit("close"),
          }),
        ],
      );
  },
});
