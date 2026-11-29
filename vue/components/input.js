// ui-moods · Input / Textarea / Select
//
// The three controls are three classes rather than three variants of one
// class, so the `control` prop picks the element and the class together. The
// events are the browser's own; the wrapper only says which of them it
// forwards.
//
// The value answers to `v-model` as well: a host that binds the control gets
// the value back, and a host that does not gets exactly what it got before.
//
// The autosize run belongs to the textarea alone — a single-line field has no
// text to grow with — so the wrapper writes it only where it means something.
//
// A control with marks around it — a prefix, a suffix, a button that empties
// it — sits in a field: a box that owns the border and the fill, with the
// control inside it giving up its own frame, so the two read as one field. A
// control on its own keeps its own frame, and the wrapper writes the bare
// control when there is nothing around it.

import { defineComponent, h, ref } from "vue";
import { modelValue, eventValue } from "../lib/model.mjs";

/** Which class each member of the family carries. */
const CONTROL_CLASS = {
  input: "um-input",
  textarea: "um-textarea",
  select: "um-select",
};

export const UMInput = defineComponent({
  name: "UMInput",
  example: "controls",
  props: {
    control: { type: String, default: "input" },
    placeholder: { type: String, default: "" },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    modelValue: { type: String, default: undefined },
    size: { type: String, default: "md" },
    autosize: { type: Boolean, default: false },
    effect: { type: String, default: "light" },
    type: { type: String, default: "text" },
    form: { type: String, default: "" },
    showArrow: { type: Boolean, default: true },
    clearable: { type: Boolean, default: false },
    showPassword: { type: Boolean, default: false },
    showWordLimit: { type: Boolean, default: false },
  },
  emits: ["input", "change", "focus", "blur", "update:modelValue", "clear"],
  setup(props, { slots, emit }) {
    // Whether the password is showing. The wrapper keeps it, because the
    // button that shows it is the wrapper's own.
    const shown = ref(false);

    return () => {
      const control = props.control in CONTROL_CLASS ? props.control : "input";
      const value = modelValue(props, undefined);
      const common = {
        // The medium size is the base class itself, so it needs no modifier —
        // a class the stylesheet does not have paints nothing.
        class: [
          CONTROL_CLASS[control],
          props.size !== "md" ? `um-input--${props.size}` : null,
          // The light surface is the base class on its own; the filled one is
          // the run that sits on a recessed surface.
          props.effect === "filled" ? "um-input--filled" : props.effect === "dark" ? "um-input--dark" : null,
          // The autosize run belongs to the textarea: a single-line field has
          // no text to grow with.
          control === "textarea" && props.autosize ? "um-input--autosize" : null,
          // The select's arrow is drawn by default; the run that takes it
          // away is the one that says it is not wanted.
          props.showArrow ? null : "um-input--no-arrow",
          props.clearable ? "um-input--clearable" : null,
          props.showPassword ? "um-input--show-password" : null,
          props.showWordLimit ? "um-input--show-word-limit" : null,
        ],
        disabled: props.disabled,
        value,
        form: props.form || undefined,
        onInput: (e) => {
          emit("update:modelValue", eventValue(e));
          emit("input", e);
        },
        onChange: (e) => {
          emit("update:modelValue", eventValue(e));
          emit("change", e);
        },
        onFocus: (e) => emit("focus", e),
        onBlur: (e) => emit("blur", e),
      };

      let node;
      if (control === "select") {
        node = h("select", common, slots.default ? slots.default() : []);
      } else {
        // The placeholder and the read-only state belong to the two text
        // controls; the select has neither. The type is the input's own: the
        // browser brings the keyboard and the validation that go with it.
        const text = {
          ...common,
          type: control === "textarea" ? undefined : props.type || "text",
          placeholder: props.placeholder || undefined,
          readonly: props.readonly,
          rows: control === "textarea" ? 3 : undefined,
        };
        node = control === "textarea" ? h("textarea", text) : h("input", text);
      }

      // The marks around the control. A slot is asked once, and what it gave
      // back is both the length that is checked and the content that is
      // written.
      const mark = (name) => (slots[name] ? slots[name]() : []);
      const prepend = mark("prepend");
      const prefix = mark("prefix");
      const suffix = mark("suffix");
      const append = mark("append");

      const hasMarks =
        props.clearable ||
        props.showPassword ||
        props.showWordLimit ||
        prepend.length > 0 ||
        prefix.length > 0 ||
        suffix.length > 0 ||
        append.length > 0;

      // A control with nothing around it keeps its own frame.
      if (!hasMarks) return node;

      // The password is hidden until the reader asks to see it. The field's
      // own type is the input's, so the button only has to switch between
      // the two the browser knows.
      const controlNode =
        control === "input" && props.type === "password"
          ? h("input", {
              ...common,
              type: shown.value ? "text" : "password",
              placeholder: props.placeholder || undefined,
              readonly: props.readonly,
            })
          : node;

      return h("span", { class: "um-input__field" }, [
        h("span", { class: "um-input__prepend" }, prepend),
        h("span", { class: "um-input__prefix" }, prefix),
        controlNode,
        h("span", { class: "um-input__suffix" }, suffix),
        h("span", { class: "um-input__append" }, append),
        h("button", {
          class: "um-input__clear",
          type: "button",
          "aria-label": "Clear the field",
          onClick: () => {
            // The field is empty now, so the field says so: the value that
            // follows is the empty one.
            emit("clear");
            emit("update:modelValue", "");
          },
        }),
        h("button", {
          class: "um-input__password",
          type: "button",
          "aria-label": shown.value ? "Hide the password" : "Show the password",
          onClick: () => {
            shown.value = !shown.value;
          },
        }),
        // The count is the host's own text: a class cannot count characters,
        // so the part stays empty until the caller writes the number into it.
        h("span", { class: "um-input__count" }, slots.count ? slots.count() : []),
      ]);
    };
  },
});
