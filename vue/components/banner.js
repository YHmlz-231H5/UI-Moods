// ui-moods · Banner
//
// The band is the brand fill and the words are the foreground that was
// derived for it, so the promise about contrast holds in every mood.
//
// The picture stands beside the words in the library's image frame, and the
// host brings the drawing: the frame is the library's, the picture is the
// host's. The title prop is the headline and the title slot is what stands
// in it; the same for the subtitle. The action prop is the button's label
// and the action slot is what stands in for the button.

import { defineComponent, h } from "vue";

export const UMBanner = defineComponent({
  name: "UMBanner",
  example: "basic",
  props: {
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    action: { type: String, default: "" },
    variant: { type: String, default: "" },
  },
  setup(props, { slots }) {
    return () =>
      h(
        "div",
        {
          class: ["um-banner", props.variant ? `um-banner--${props.variant}` : null],
        },
        [
          h("div", { class: "um-banner__content" }, [
            h("h2", { class: "um-banner__title" }, slots.title ? slots.title() : props.title),
            h(
              "p",
              { class: "um-banner__subtitle" },
              slots.subtitle ? slots.subtitle() : props.subtitle,
            ),
            h(
              "button",
              { type: "button", class: "um-banner__action" },
              slots.action ? slots.action() : props.action,
            ),
          ]),
          h(
            "div",
            { class: "um-banner__figure" },
            slots.figure ? slots.figure() : [],
          ),
        ],
      );
  },
});
