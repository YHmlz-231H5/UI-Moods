// ui-moods · Color Picker
//
// The chips are a real radio group, so the palette is a choice the browser
// owns: the arrow keys move between the colours and the browser announces the
// picked one. The chip's colour is data — the host's palette, not a theme
// value — so it arrives as a custom property the stylesheet reads.
//
// It answers to `v-model` as well as to `value`: a host that binds the colour
// gets it back from every part that carries it, and a host that writes
// `:value` gets exactly what it got before.

import { defineComponent, h, useId } from "vue";
import { modelValue, eventValue } from "../lib/model.mjs";

/**
 * The palette, as a list of `{ name, colour }`.
 *
 * The entries are written as "name #rrggbb", because a chip is a painted
 * colour and a painted colour carries no text: the name is what the radio
 * announces, the colour is what the chip paints.
 */
function parsePalette(palette) {
  return palette
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const at = entry.lastIndexOf(" ");
      return at === -1
        ? { name: entry, colour: entry }
        : { name: entry.slice(0, at), colour: entry.slice(at + 1) };
    });
}

export const UMColorPicker = defineComponent({
  name: "UMColorPicker",
  example: "basic",
  props: {
    value: { type: String, default: "#2f6feb" },
    palette: {
      type: String,
      default: "Blue #2f6feb,Green #12b886,Amber #f59f00,Red #e03131,Violet #7048e8",
    },
    label: { type: String, default: "" },
    hexLabel: { type: String, default: "" },
    paletteLabel: { type: String, default: "Palette" },
    disabled: { type: Boolean, default: false },
    variant: { type: String, default: "inline" },
    size: { type: String, default: "md" },
    modelValue: { type: String, default: undefined },
    clearable: { type: Boolean, default: false },
    showAlpha: { type: Boolean, default: false },
    alpha: { type: Number, default: 100 },
  },
  emits: ["input", "change", "update:modelValue", "clear", "alpha"],
  setup(props, { emit }) {
    // The radios share a name, so it has to be this instance's own — two
    // pickers on one page may not steal each other's palette.
    const groupName = `um-color-picker-${useId()}`;

    return () => {
      const variant = props.variant === "stacked" ? "stacked" : "inline";
      const colours = parsePalette(props.palette);
      // The colour in the control: the binding when the host bound one, the
      // `value` prop when it did not.
      const value = modelValue(props, props.value);

      return h(
        "div",
        {
          class: [
            "um-color-picker",
            `um-color-picker--${variant}`,
            props.size === "sm"
              ? "um-color-picker--sm"
              : props.size === "lg"
                ? "um-color-picker--lg"
                : null,
            props.clearable ? "um-color-picker--clearable" : null,
            props.showAlpha ? "um-color-picker--show-alpha" : null,
          ],
        },
        [
          h("input", {
            class: "um-color-picker__swatch",
            type: "color",
            value: value || undefined,
            disabled: props.disabled,
            "aria-label": props.label || undefined,
            onInput: (e) => {
              emit("update:modelValue", eventValue(e));
              emit("input", e);
            },
            onChange: (e) => {
              emit("update:modelValue", eventValue(e));
              emit("change", e);
            },
          }),
          h(
            "div",
            {
              class: "um-color-picker__presets",
              role: "group",
              "aria-label": props.paletteLabel || undefined,
            },
            colours.map((entry) =>
              h(
                "label",
                { class: "um-color-picker__preset" },
                [
                  h("input", {
                    class: "um-color-picker__radio",
                    type: "radio",
                    name: groupName,
                    value: entry.colour,
                    // The chip the colour in force names is the picked one.
                    checked: entry.colour === value,
                    disabled: props.disabled,
                    "aria-label": entry.name,
                    onChange: (e) => {
                      emit("update:modelValue", eventValue(e));
                      emit("change", e);
                    },
                  }),
                  h("span", {
                    class: "um-color-picker__chip",
                    style: { "--um-color-picker-preset": entry.colour },
                  }),
                ],
              ),
            ),
          ),
          h("input", {
            class: "um-color-picker__hex",
            type: "text",
            value: value || undefined,
            maxlength: 7,
            spellcheck: false,
            disabled: props.disabled,
            "aria-label": props.hexLabel || undefined,
            onInput: (e) => {
              emit("update:modelValue", eventValue(e));
              emit("input", e);
            },
            onChange: (e) => {
              emit("update:modelValue", eventValue(e));
              emit("change", e);
            },
          }),
          // The opacity slider. The library has no colour maths, so the slider
          // carries the opacity on its own and the host writes the colour it
          // wants into the value.
          h("input", {
            class: "um-color-picker__alpha",
            type: "range",
            min: 0,
            max: 100,
            value: props.alpha,
            disabled: props.disabled,
            "aria-label": "Opacity",
            onInput: (e) => emit("alpha", Number(eventValue(e))),
          }),
          // The clear mark is a real button, so the keyboard can reach it.
          h("button", {
            class: "um-color-picker__clear",
            type: "button",
            "aria-label": "Clear the colour",
            onClick: () => {
              emit("update:modelValue", "");
              emit("clear");
            },
          }),
        ],
      );
    };
  },
});
