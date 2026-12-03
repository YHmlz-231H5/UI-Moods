// ui-moods · Date strip
//
// A week of days you can pick from. The strip is a group of radios, so the
// browser keeps exactly one of them picked and the arrow keys move the
// selection along the row: the wrapper draws the days, each one a label
// wrapping the real radio, and the radio is hidden by size and opacity rather
// than removed — so the group stays operable by keyboard.
//
// The wrapper draws the week it is given: the seven dates from the first day
// of the week onwards, and the seven names the host wrote for them. The
// markers are the wrapper's own. It knows which date is today, which dates
// cannot be picked and which days are not free, so it writes the state on the
// day instead of leaving that to the caller.
//
// The library ships no words, so the weekday names are written out rather than
// derived: a week can start on Monday or on Sunday, and a host can name the
// days in its own language.

import { defineComponent, h } from "vue";
import { modelValue } from "../lib/model.mjs";
import { pickedValue } from "../lib/group.mjs";

/** Seven days to a week. */
const WEEK = 7;

export const UMDateStrip = defineComponent({
  name: "UMDateStrip",
  example: "week",
  props: {
    name: { type: String, default: "" },
    value: { type: String, default: "" },
    modelValue: { type: String, default: undefined },
    week: { type: String, default: "2026-11-09" },
    weekdays: { type: String, default: "Mon,Tue,Wed,Thu,Fri,Sat,Sun" },
    today: { type: String, default: "2026-11-10" },
    disabled: { type: String, default: "" },
    marked: { type: String, default: "" },
    size: { type: String, default: "md" },
    label: { type: String, default: "" },
  },
  emits: ["change", "update:modelValue"],
  setup(props, { slots, emit }) {
    return () => {
      const names = props.weekdays
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
      const blocked = dates(props.disabled);
      const marked = dates(props.marked);
      // The date in force: the binding wins when it is there, and the older
      // `value` prop keeps working when it is not.
      const picked = modelValue(props, props.value);

      return h(
        "div",
        {
          class: [
            "um-date-strip",
            props.size === "sm"
              ? "um-date-strip--sm"
              : props.size === "lg"
                ? "um-date-strip--lg"
                : null,
          ],
          role: "radiogroup",
          "aria-label": props.label || undefined,
          // The change event bubbles out of the radio, so the handler sits on
          // the strip: it fires for every day alike. The radio that changed is
          // the event's own target, so the date it carries is the date the
          // strip now holds. The binding comes first, so a host that listens
          // to both sees them in the order it expects.
          onChange: (e) => {
            emit("update:modelValue", pickedValue(e));
            emit("change", e);
          },
        },
        weekOf(props.week).map((date, index) =>
          day(date, names[index] ?? "", props, blocked, marked, picked, slots.day),
        ),
      );
    };
  },
});

/**
 * A list of dates, written as YYYY-MM-DD and separated by commas.
 *
 * @param {string} list the list
 * @returns {Set<string>} the dates in it
 */
function dates(list) {
  return new Set(
    String(list ?? "")
      .split(",")
      .map((date) => date.trim())
      .filter(Boolean),
  );
}

/**
 * The seven dates of the week, from the first day of it onwards.
 *
 * The dates are strings, so a date the caller wrote can be compared with a
 * date the strip worked out. The week may cross a month, so the dates are
 * worked out with the calendar rather than by counting the days on.
 */
function weekOf(week) {
  const [year, mon, day] = String(week ?? "")
    .split("-")
    .map(Number);
  const out = [];
  for (let i = 0; i < WEEK; i++) {
    const date = new Date(year, mon - 1, day + i);
    out.push(`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`);
  }
  return out;
}

/** `11` → `11`, `3` → `03`. */
function pad(value) {
  return String(value).padStart(2, "0");
}

/**
 * One day of the strip, with the markers it carries.
 *
 * The day is a label wrapping the radio, so clicking it ticks the radio it
 * points at, and the radio is the real control: the browser keeps the
 * exclusivity of the group and the arrow keys move the selection along it.
 */
function day(date, name, props, blocked, marked, picked, daySlot) {
  const classes = ["um-date-strip__day"];
  if (date === props.today) classes.push("um-date-strip__day--today");
  if (marked.has(date)) classes.push("um-date-strip__day--marked");

  return h("label", { class: classes }, [
    h("input", {
      class: "um-date-strip__input",
      type: "radio",
      name: props.name || undefined,
      value: date,
      checked: Boolean(picked) && picked === date,
      disabled: blocked.has(date),
    }),
    h("span", { class: "um-date-strip__label" }, name),
    // The day of the month, unless the caller wrote something else in it.
    h(
      "span",
      { class: "um-date-strip__number" },
      daySlot ? daySlot({ date }) : String(Number(date.slice(-2))),
    ),
    // The mark under the date. It is written out on every day and shown only
    // on the days that carry it, so a day without one leaves no gap behind.
    h("span", { class: "um-date-strip__dot" }),
  ]);
}
