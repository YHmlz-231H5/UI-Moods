// ui-moods · Progress
//
// The value is data, not a class, so it goes in the inline style of the
// container — the one place the manifest allows a number to live. The shape
// decides what to do with it: the bar takes it as a width, the ring as an
// angle. The ARIA values sit on the same container, because the painted bar
// carries no value of its own.
//
// The indeterminate run has no value to write at all, so the container
// carries none and the stylesheet moves the fill along the groove instead.

import { defineComponent, h } from "vue";

/** The tones the fill can take; without one it is the brand colour. */
const VARIANTS = ["success", "warning", "danger"];

/** The shapes the progress can be drawn in. */
const TYPES = ["line", "circle"];

export const UMProgress = defineComponent({
  name: "UMProgress",
  example: "variants",
  props: {
    variant: { type: String, default: "" },
    type: { type: String, default: "line" },
    value: { type: Number, default: 0 },
    label: { type: String, default: "" },
    status: { type: String, default: "" },
    indeterminate: { type: Boolean, default: false },
    showText: { type: Boolean, default: false },
    striped: { type: Boolean, default: false },
    stripedFlow: { type: Boolean, default: false },
    textInside: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      // The status prop is the short way of naming the tone; the variant is
      // the fallback when it is left out.
      const tone = props.status || props.variant;
      const label = slots.label
        ? slots.label()
        : props.label || (props.showText || props.textInside ? `${props.value}%` : "");

      // The word inside the bar sits in the bar, so the two are one thing: it
      // is the fill that says how much, and the word says how much of it.
      const word = h("span", { class: "um-progress__label" }, label);

      return h(
        "div",
        {
          class: [
            "um-progress",
            VARIANTS.includes(tone) ? `um-progress--${tone}` : null,
            // The bar is the base class on its own; the ring is a shape of
            // its own and says so.
            TYPES.includes(props.type) && props.type !== "line"
              ? `um-progress--${props.type}`
              : null,
            props.indeterminate ? "um-progress--indeterminate" : null,
            props.showText ? "um-progress--show-text" : null,
            props.textInside ? "um-progress--text-inside" : null,
            // The flowing run is a striped run that moves.
            props.striped || props.stripedFlow ? "um-progress--striped" : null,
            props.stripedFlow ? "um-progress--striped-flow" : null,
          ],
          role: "progressbar",
          // A bar that does not know how much is done has no value to report.
          "aria-valuenow": props.indeterminate ? undefined : props.value,
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          // The number the fill is drawn from. It is a number and not a
          // percentage, because the ring wants it as an angle.
          style: props.indeterminate ? null : { "--um-progress-value": String(props.value) },
        },
        [
          h("div", { class: "um-progress__track" }, [
            h(
              "div",
              {
                class: "um-progress__bar",
              },
              [
                ...(props.textInside ? [word] : []),
                ...(slots.default ? slots.default() : []),
              ],
            ),
          ]),
          ...(props.textInside ? [] : [word]),
        ],
      );
    };
  },
});
