// ui-moods · Image
//
// The frame holds the space the picture will take, so the wrapper draws the
// frame, the picture and the caption, and the picture is always there — an
// <img> with no source is still an <img> — so the stylesheet can decide
// whether the placeholder stands in for it. The picture that failed is taken
// out of the frame by a class the caller puts on it.
//
// The picture is the caller's: the wrapper takes the source and the alt text
// and puts them on the <img>, so the reader gets the text when the picture is
// the content and nothing when it is only decoration. A caller who brings a
// picture of its own hands it over in the default slot, and the class goes on
// it here.
//
// A picture that is drawn rather than loaded comes in the figure slot: an
// inline vector, a chart, a drawing the host made. The frame cannot tell it
// from a loaded picture, and neither does the wrapper.
//
// The placeholder and the error content are the two things that can stand in
// for a picture. The placeholder is drawn by the stylesheet and carries no
// text of its own; the error content is the caller's, and it is only shown
// when there is something in it.

import { defineComponent, cloneVNode, h } from "vue";

// The ways a picture can fill the frame. Each one is a modifier of its own, so
// the host can write the class directly.
const FIT_CLASS = {
  cover: "um-image--cover",
  contain: "um-image--contain",
  fill: "um-image--fill",
  none: "um-image--none",
  "scale-down": "um-image--scale-down",
};

export const UMImage = defineComponent({
  name: "UMImage",
  example: "picture",
  props: {
    src: { type: String, default: "" },
    alt: { type: String, default: "" },
    caption: { type: String, default: "" },
    fit: { type: String, default: "cover" },
    shape: { type: String, default: "square" },
    bordered: { type: Boolean, default: false },
    error: { type: Boolean, default: false },
    size: { type: String, default: "md" },
    loading: { type: String, default: "eager" },
    fluid: { type: Boolean, default: false },
    surface: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      const picture = slots.default ? slots.default() : [];
      const figure = slots.figure ? slots.figure() : [];
      const errorContent = slots.error ? slots.error() : [];
      const placeholder = slots.placeholder ? slots.placeholder() : [];
      // A picture that was drawn rather than loaded is a picture too, so the
      // frame takes one or the other, never both.
      const drawn = figure.length > 0;

      return h(
        "figure",
        {
          class: [
            "um-image",
            FIT_CLASS[props.fit] ?? null,
            props.shape === "rounded"
              ? "um-image--rounded"
              : props.shape === "circle"
                ? "um-image--circle"
                : null,
            props.bordered ? "um-image--bordered" : null,
            props.size === "sm"
              ? "um-image--sm"
              : props.size === "lg"
                ? "um-image--lg"
                : null,
            props.fluid ? "um-image--fluid" : null,
            props.surface ? "um-image--surface" : null,
          ],
        },
        [
          h("div", { class: "um-image__frame" }, [
            // The picture is the caller's own img element; the class is added
            // here so the caller does not have to repeat it.
            drawn
              ? null
              : picture.length
                ? cloneVNode(picture[0], {
                    class: props.error
                      ? "um-image__image um-image__image--error"
                      : "um-image__image",
                    ...(props.src && !picture[0].props?.src ? { src: props.src } : {}),
                    ...(props.alt && !picture[0].props?.alt ? { alt: props.alt } : {}),
                    ...(picture[0].props?.loading ? {} : { loading: props.loading }),
                  })
                : h("img", {
                    class: props.error
                      ? "um-image__image um-image__image--error"
                      : "um-image__image",
                    src: props.src || undefined,
                    alt: props.alt,
                    // The native loading attribute: the browser decides when to
                    // fetch the picture.
                    loading: props.loading,
                  }),
            // A picture that was drawn rather than loaded is a picture too: it
            // goes in the figure part, and the frame treats it the same way.
            // The part is written out either way — an empty one takes no
            // space, and the stylesheet says so.
            drawn
              ? cloneVNode(figure[0], { class: "um-image__figure" })
              : h("span", { class: "um-image__figure" }),
            h(
              "span",
              { class: "um-image__error", hidden: !hasContent(errorContent) },
              errorContent,
            ),
            h(
              "span",
              {
                class: "um-image__placeholder",
                // A placeholder the caller filled is content, and the reader
                // is told about it; one the stylesheet drew is not.
                "aria-hidden": hasContent(placeholder) ? undefined : "true",
              },
              placeholder,
            ),
          ]),
          h("figcaption", { class: "um-image__caption" }, props.caption),
        ],
      );
    };
  },
});

/** Whether a slot carries anything at all. */
function hasContent(content) {
  if (typeof content === "string") return content !== "";
  if (Array.isArray(content)) return content.length > 0;
  return Boolean(content);
}
