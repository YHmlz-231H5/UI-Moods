// ui-moods · Tag
//
// The neutral tag is the base class on its own, so the variant stays empty
// until the caller asks for a colour.
//
// The close mark is a real button, so the keyboard reaches it and the wrapper
// can report that it was pressed. The disabled state is told twice: the class
// paints it and aria-disabled says it, so a reader is told about it too.
//
// A checkable tag is a chip you can tick, and it is the one form of the tag
// that is a control rather than a piece of text: the root becomes a real
// label around a real checkbox, so the browser keeps the state, the value
// submits with the form and the keyboard reaches it.

import { defineComponent, h } from "vue";

export const UMTag = defineComponent({
  name: "UMTag",
  example: "checkable",
  props: {
    variant: { type: String, default: "" },
    size: { type: String, default: "md" },
    effect: { type: String, default: "light" },
    closable: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    hit: { type: Boolean, default: false },
    round: { type: Boolean, default: false },
    checkable: { type: Boolean, default: false },
    checked: { type: Boolean, default: false },
    name: { type: String, default: "" },
    value: { type: String, default: "" },
  },
  emits: ["close", "change", "update:checked"],
  setup(props, { slots, emit }) {
    return () => {
      const classes = [
        "um-tag",
        props.variant ? `um-tag--${props.variant}` : null,
        // The medium tag is the base class; the modifier would only
        // repeat it.
        props.size !== "md" ? `um-tag--${props.size}` : null,
        props.effect === "plain"
          ? "um-tag--plain"
          : props.effect === "dark"
            ? "um-tag--dark"
            : null,
        props.closable ? "um-tag--closable" : null,
        props.disabled ? "um-tag--disabled" : null,
        props.hit ? "um-tag--hit" : null,
        props.round ? "um-tag--round" : null,
        props.checkable ? "um-tag--checkable" : null,
      ];

      // The checkbox comes first, so the label's own text follows it.
      const input = props.checkable
        ? h("input", {
            class: "um-tag__input",
            type: "checkbox",
            checked: props.checked,
            disabled: props.disabled,
            name: props.name || undefined,
            value: props.value || undefined,
            onChange: (e) => {
              emit("update:checked", e.target.checked);
              emit("change", e);
            },
          })
        : null;

      const close = props.closable
        ? h(
            "button",
            {
              type: "button",
              class: "um-tag__close",
              "aria-label": "Close",
              onClick: () => emit("close"),
            },
          )
        : null;

      const children = [input, slots.default ? slots.default() : [], close];

      // A tag you can tick is a label, because a label is what gives the
      // checkbox its name.
      return props.checkable
        ? h("label", { class: classes }, children)
        : h(
            "span",
            {
              class: classes,
              "aria-disabled": props.disabled ? "true" : undefined,
            },
            children,
          );
    };
  },
});
