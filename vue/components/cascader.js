// ui-moods · Cascader
//
// A level is a disclosure, not a menu: the browser owns the open state, so
// the branch stays open across a reload and the reader gets the collapsed and
// expanded announcement for free. The open prop is the native open attribute
// on the details, and the toggle event is the browser's own.
//
// The wrapper draws one level — the panel, the option, its text and the mark
// that says a level hangs below it — and the children slot is where the level
// below goes, written as the panel markup the example shows.
//
// The field above the levels holds what the Element Plus API calls the input:
// the prefix, the chips that show the choice, the filter and the clear mark.
// Each of them is drawn only when its own class is on, so an empty field
// takes no room at all.
//
// The chosen path is an array, one value per level. A level knows how deep it
// is because the level above publishes itself to the level below, so a nested
// cascader reads its own value out of the path rather than out of a binding of
// its own — and the option the path names at that depth is the one marked as
// chosen.

import { defineComponent, h, inject, provide } from "vue";
import { modelValue } from "../lib/model.mjs";

/** The key a level publishes itself under, so the level below knows its depth. */
const LEVEL = Symbol("um.cascader.level");

/** The chip colours the stylesheet paints. */
const TAG_TYPES = ["success", "warning", "danger", "info"];

export const UMCascader = defineComponent({
  name: "UMCascader",
  example: "inline",
  props: {
    open: { type: Boolean, default: false },
    layout: { type: String, default: "inline" },
    size: { type: String, default: "md" },
    label: { type: String, default: "" },
    disabled: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    collapseTags: { type: Boolean, default: false },
    effect: { type: String, default: "light" },
    filterable: { type: Boolean, default: false },
    fitInputWidth: { type: Boolean, default: false },
    placeholder: { type: String, default: "" },
    tagType: { type: String, default: "primary" },
    tagEffect: { type: String, default: "light" },
    virtualScroll: { type: Boolean, default: false },
    modelValue: { type: Array, default: undefined },
    showAllLevels: { type: Boolean, default: true },
  },
  emits: ["toggle", "clear", "update:modelValue"],
  setup(props, { slots, emit }) {
    // The level above publishes its own depth and the path it knows. A level
    // that is not inside another one is the first one, so it is at depth zero.
    const parent = inject(LEVEL, null);
    const depth = parent ? parent.depth : 0;

    /** The path in force: the binding, or the path the level above knows. */
    const path = () => {
      const bound = modelValue(props, undefined);
      if (Array.isArray(bound)) return bound;
      return parent?.path ?? [];
    };

    // The level below finds this level through the same key.
    provide(LEVEL, {
      get depth() {
        return depth + 1;
      },
      get path() {
        return path();
      },
    });

    return () => {
      const chosen = path();
      // What this level holds in the path: the value at this depth.
      const mine = chosen[depth];
      // The option is the chosen one when the path names it at this depth.
      const selected = mine !== undefined && mine === props.label;

      // The chip holds the path, one level at a time. The stylesheet shows the
      // last of them, and the show-all-levels class asks for the whole path.
      const levels = chosen.length
        ? chosen.map((value, i) =>
            h("span", { class: "um-cascader__level", key: i }, String(value)),
          )
        : [h("span", { class: "um-cascader__level" }, props.label)];

      return h(
        "div",
        {
          class: [
            "um-cascader",
            props.layout === "flyout" ? "um-cascader--flyout" : "um-cascader--inline",
            props.size === "sm"
              ? "um-cascader--sm"
              : props.size === "lg"
                ? "um-cascader--lg"
                : null,
            props.disabled ? "um-cascader--disabled" : null,
            props.clearable ? "um-cascader--clearable" : null,
            props.collapseTags ? "um-cascader--collapse-tags" : null,
            props.effect === "dark" ? "um-cascader--effect-dark" : null,
            props.effect === "plain" ? "um-cascader--effect-plain" : null,
            props.filterable ? "um-cascader--filterable" : null,
            props.fitInputWidth ? "um-cascader--fit-input-width" : null,
            props.tagType !== "primary" && TAG_TYPES.includes(props.tagType)
              ? `um-cascader--tag-${props.tagType}`
              : null,
            props.tagEffect === "dark" ? "um-cascader--tag-effect-dark" : null,
            props.tagEffect === "plain" ? "um-cascader--tag-effect-plain" : null,
            props.virtualScroll ? "um-cascader--virtual-scroll" : null,
            props.showAllLevels ? "um-cascader--show-all-levels" : null,
          ],
          // A level is a disclosure rather than a form control, so it cannot
          // carry the disabled attribute itself.
          "aria-disabled": props.disabled ? "true" : undefined,
        },
        [
          h("div", { class: "um-cascader__field" }, [
            // The prefix is in the markup either way: an empty one is not
            // drawn.
            h(
              "span",
              { class: "um-cascader__prefix", "aria-hidden": "true" },
              slots.prefix ? slots.prefix() : [],
            ),
            h("div", { class: "um-cascader__tags" }, [
              h(
                "span",
                { class: "um-cascader__tag" },
                slots.tag ? slots.tag({ label: props.label, index: 0 }) : levels,
              ),
            ]),
            h("input", {
              class: "um-cascader__filter",
              type: "search",
              placeholder: props.placeholder || undefined,
              "aria-label": props.placeholder || "Filter the levels",
            }),
            h("button", {
              class: "um-cascader__clear",
              type: "button",
              "aria-label": "Clear the choice",
              onClick: () => emit("clear"),
            }),
          ]),
          h("div", { class: "um-cascader__header" }, slots.header ? slots.header() : []),
          h(
            "details",
            {
              class: "um-cascader__panel",
              open: props.open,
              onToggle: (e) => emit("toggle", e),
            },
            [
              h(
                "summary",
                {
                  class: [
                    "um-cascader__option",
                    selected ? "um-cascader__option--selected" : null,
                  ],
                  // The option on the chosen path is the one the reader is on
                  // in the list of options, so it says so.
                  "aria-current": selected ? "true" : undefined,
                  onClick: () => {
                    // Picking an option publishes the path up to this level:
                    // the levels above it and this one.
                    if (!props.label) return;
                    emit("update:modelValue", [...chosen.slice(0, depth), props.label]);
                  },
                },
                slots.option
                  ? slots.option({ label: props.label, open: props.open })
                  : slots.default
                    ? slots.default({ label: props.label, open: props.open })
                    : [
                        h("span", { class: "um-cascader__label" }, props.label),
                        h("span", { class: "um-cascader__arrow", "aria-hidden": "true" }),
                      ],
              ),
              h(
                "div",
                { class: "um-cascader__children" },
                [
                  slots.children
                    ? slots.children({ label: props.label, open: props.open })
                    : [],
                  h(
                    "div",
                    { class: "um-cascader__empty" },
                    slots.empty ? slots.empty() : [],
                  ),
                ],
              ),
            ],
          ),
          h("div", { class: "um-cascader__footer" }, slots.footer ? slots.footer() : []),
        ],
      );
    };
  },
});
