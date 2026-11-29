// ui-moods · Dropdown
//
// The panel is a <details>, so the browser owns the open and closed state and
// the toggle event is the browser's own. The items are the default slot:
// they are the documented markup, and the wrapper keeps the shell around
// them.

import { defineComponent, h } from "vue";

export const UMDropdown = defineComponent({
  name: "UMDropdown",
  example: "basic",
  props: {
    placement: { type: String, default: "start" },
    label: { type: String, default: "" },
    size: { type: String, default: "md" },
    disabled: { type: Boolean, default: false },
    divided: { type: Boolean, default: false },
    effect: { type: String, default: "light" },
    showArrow: { type: Boolean, default: false },
    splitButton: { type: Boolean, default: false },
    type: { type: String, default: "default" },
  },
  emits: ["toggle"],
  setup(props, { slots, emit }) {
    // The tones the trigger can take. The default one is the trigger on its
    // own, so it needs no class.
    const TONES = ["primary", "text", "success", "warning", "danger", "info"];

    return () =>
      h(
        "details",
        {
          class: [
            "um-dropdown",
            props.placement === "end" ? "um-dropdown--end" : null,
            props.size !== "md" ? `um-dropdown--${props.size}` : null,
            props.disabled ? "um-dropdown--disabled" : null,
            props.divided ? "um-dropdown--divided" : null,
            TONES.includes(props.type) ? `um-dropdown--${props.type}` : null,
            // The light surface is the base class on its own; the other two
            // are the runs that paint the menu itself.
            props.effect === "dark" ? "um-dropdown--effect-dark" : null,
            props.effect === "plain" ? "um-dropdown--effect-plain" : null,
            props.showArrow ? "um-dropdown--show-arrow" : null,
            props.splitButton ? "um-dropdown--split-button" : null,
          ],
          onToggle: (e) => emit("toggle", e),
        },
        [
          h(
            "summary",
            { class: "um-dropdown__trigger" },
            // The split button is two parts of one control: the label and the
            // caret. Pressing either of them opens the menu.
            props.splitButton
              ? [
                  h("span", { class: "um-dropdown__button" }, slots.trigger ? slots.trigger() : props.label),
                  h("span", { class: "um-dropdown__caret", "aria-hidden": "true" }),
                ]
              : slots.trigger
                ? slots.trigger()
                : props.label,
          ),
          h(
            "div",
            { class: "um-dropdown__menu" },
            slots.dropdown
              ? slots.dropdown()
              : slots.default
                ? slots.default()
                : fallbackMenu(),
          ),
        ],
      );
  },
});

/**
 * The panel with nothing in it.
 *
 * The menu is hidden until the trigger is pressed, so the shape of the panel
 * is all that is visible — and it is the shape the stylesheet paints.
 */
function fallbackMenu() {
  return [
    h("button", { class: "um-dropdown__item", type: "button" }),
    h("button", { class: "um-dropdown__item", type: "button" }),
    h("hr", { class: "um-dropdown__divider" }),
    h("button", { class: "um-dropdown__item", type: "button" }),
  ];
}
