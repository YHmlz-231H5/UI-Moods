// ui-moods · Card
//
// The parts are the cover, the header, the body, the actions and the footer.
// Each one is optional on its own, so the wrapper writes them all out and
// lets the stylesheet hide the ones that carry nothing — a cover with no
// picture in it takes no space, and neither does a row of actions with
// nothing in it.
//
// The header prop is the title, the header slot is what stands in the strip
// beside it, and the footer prop is the footer's text while the footer slot
// is what the footer holds. They are four different things and the library
// keeps them apart.

import { defineComponent, h } from "vue";

export const UMCard = defineComponent({
  name: "UMCard",
  example: "card",
  props: {
    variant: { type: String, default: "" },
    header: { type: String, default: "" },
    footer: { type: String, default: "" },
    shadow: { type: String, default: "always" },
  },
  setup(props, { slots }) {
    return () => {
      // The parts are all written out, and the stylesheet hides the ones that
      // carry nothing: a cover with no picture in it takes no space, and
      // neither does a row of actions with nothing in it. A part that is
      // written out empty has to be *empty* for that rule to reach it, and an
      // empty string is still a child node — so the footer is written out with
      // nothing in it rather than with an empty word.
      const footer = slots.footer ? slots.footer() : props.footer;

      return h(
        "div",
        {
          class: [
            "um-card",
            props.variant ? `um-card--${props.variant}` : null,
            // The always run is the base class; the modifier would only
            // repeat it.
            props.shadow === "never"
              ? "um-card--shadow-never"
              : props.shadow === "hover"
                ? "um-card--shadow-hover"
                : null,
          ],
        },
        [
          h("div", { class: "um-card__cover" }, slots.cover ? slots.cover() : []),
          h("div", { class: "um-card__header" }, [
            h("h3", { class: "um-card__title" }, slots.title ? slots.title() : props.header),
            ...(slots.header ? slots.header() : []),
          ]),
          h("div", { class: "um-card__body" }, [
            h("span", { class: "um-card__description" }, slots.description ? slots.description() : []),
            ...(slots.default ? slots.default() : []),
          ]),
          h("div", { class: "um-card__actions" }, slots.actions ? slots.actions() : []),
          h("div", { class: "um-card__footer" }, footer ? [footer] : []),
        ],
      );
    };
  },
});
