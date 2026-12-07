// UI Moods · Block renderer for app reference screens.
//
// An app screen is declared as data: an ordered list of blocks, each with a
// `type` and type-specific props. This module turns that data into HTML.
//
// The renderer never emits a color, radius, shadow or font of its own — it
// only references var(--mood-*) custom properties, so any screen inherits the
// full visual language of whichever mood it is rendered with.

import { icon, escapeAttr } from "./icons.mjs";
import { renderArtwork, tokenPalette } from "./artwork.mjs";

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/* ---------------------------------------------------- generated artwork */

// The library ships no raster images. "Pictures" are drawn from the mood's own
// tokens by tools/lib/artwork.mjs — deterministic, seeded, token-only.
const PALETTE = tokenPalette();

/** Height classes available to the artwork block (all in the px allowlist). */
const ART_HEIGHTS = [120, 144, 160, 180, 200, 240];

/**
 * A generated picture.
 *
 * The picture is the library's image: the frame that holds it, the shape and
 * the rule around it, and the fill under it. What is left to the pack is the
 * size — how big a picture stands on a screen is the screen's own business.
 *
 * `rounded` and `bordered` say which shape the frame takes. A picture that
 * fills a card's cover takes neither: the card's own edge is the shape, and
 * the frame around it would only draw a second one a pixel or two inside it.
 *
 * @param {string} seed    decides the composition, so the same screen always
 *                         renders the same picture
 * @param {string} variant the composition to draw
 * @param {number} width   the picture's own width
 * @param {number} height  the picture's own height
 */
function art(seed, variant, width, height, options = {}) {
  const { rounded = true, bordered = true, extraClass = "" } = options;
  const classes = ["um-image", "um-image--fluid", "um-image--surface"];
  if (rounded) classes.push("um-image--rounded");
  if (bordered) classes.push("um-image--bordered");
  if (extraClass) classes.push(extraClass);

  return (
    `<figure class="${classes.join(" ")}">` +
    `<div class="um-image__frame">` +
    renderArtwork(PALETTE, seed ?? "art", { width, height, variant, className: "um-image__figure" }) +
    `</div></figure>`
  );
}

/* ------------------------------------------------------------ helpers */

// A screen's controls need ids that are unique inside it — the label points at
// the control by its id, and the radios of one group share a name. The ids are
// counted rather than made up, so the same screen builds to the same file every
// time: a screen that changed its ids on every build would never be reviewable.
function uid(prefix, ctx) {
  ctx.n = (ctx.n ?? 0) + 1;
  return `${prefix}-${ctx.n}`;
}

// Tones are semantic, never literal colors: the stylesheet maps each tone
// name onto var(--mood-colors-*) so a screen keeps the mood's palette.
const TONES = ["ok", "warn", "danger", "accent", "up", "down"];

function toneClass(tone) {
  return tone && TONES.includes(tone) ? ` ${tone}` : "";
}

// The pack's tone names are its own; the library's alert says the same four
// things under other names. "info" and "accent" both meant the brand-coloured
// panel in the pack, and the brand colour is the library's primary.
const ALERT_TONES = {
  ok: "success",
  warn: "warning",
  danger: "danger",
  accent: "primary",
  info: "primary",
};

// The progress bar's tones are the library's: a bar that says how much of
// something is done is either on track or in trouble, and the brand colour
// is what it is otherwise.
const PROGRESS_TONES = {
  ok: "success",
  warn: "warning",
  danger: "danger",
};

// The chip is the library's badge: the filled member of the chip family, the
// one that carries a state. The pack's tone names are its own — "accent" was
// the brand fill and "ok" the green one — and the library says the same things
// as primary, success, warning and danger. "up" and "down" are the pack's
// delta tones: the pack already paints them green and red everywhere else, so
// a chip that says "up" says it in the library's green.
const BADGE_TONES = {
  accent: "primary",
  ok: "success",
  warn: "warning",
  danger: "danger",
  up: "success",
  down: "danger",
};

/**
 * One state chip, in the library's badge.
 *
 * @param {string} tone the pack's tone name
 * @param {string} label the words on the chip
 */
function badgeChip(tone, label) {
  const variant = BADGE_TONES[tone];
  return `<span class="um-badge${variant ? ` um-badge--${variant}` : ""}">${esc(label)}</span>`;
}

// The field's states are the library's too: a field that is wrong says so, and
// a field that is right says so. The pack wrote them as "err" and "ok".
const FIELD_STATES = {
  err: "error",
  ok: "success",
};

// The pack's step states are the library's: a step that is done, a step that
// is being worked on, and a step that is waiting for its turn.
const STEP_STATES = {
  done: " um-steps__item--success",
  active: " um-steps__item--active",
};

// The pack's timeline states are the library's too: a thing that has happened,
// a thing that has not, and a thing that went wrong. A thing that has not
// happened yet is the hollow run — the ring rather than the dot.
const TIMELINE_STATES = {
  done: " um-timeline__item--success",
  pending: " um-timeline__item--hollow",
  danger: " um-timeline__item--danger",
};

// The pack's kinds of word in a program are the library's: a keyword, a
// string and a comment. The frame around them is the library's code block.
const CODE_KINDS = {
  key: "keyword",
  str: "string",
  cmt: "comment",
};

/**
 * The rows of a description list.
 *
 * The library's rows form: the label names the row, the value states it and
 * stands at the end of the row, and a rule runs between two rows.
 */
function descriptionRows(items) {
  return (
    `<dl class="um-descriptions um-descriptions--rows">` +
    (items ?? [])
      .map(
        (it) =>
          `<div class="um-descriptions__item">` +
          `<dt class="um-descriptions__label">${esc(it.label ?? "")}</dt>` +
          `<dd class="um-descriptions__content">${esc(it.value ?? "")}</dd>` +
          `</div>`,
      )
      .join("") +
    `</dl>`
  );
}

/**
 * The same rows, with the tone of a row written on its label.
 *
 * A price panel says some of its lines in the muted colour and the line that
 * carries the total in the strong one. Which row matters is the host's
 * decision, so the tone is the pack's own — the library paints the label and
 * the value, and the pack says which of them the reader came for.
 */
function tonedDescriptionRows(items) {
  return (
    `<dl class="um-descriptions um-descriptions--rows">` +
    (items ?? [])
      .map((it) => {
        const tone = it.total ? " pr-total" : it.muted ? "" : " pr-label";
        return (
          `<div class="um-descriptions__item">` +
          `<dt class="um-descriptions__label${tone}">${esc(it.label ?? "")}</dt>` +
          `<dd class="um-descriptions__content">${esc(it.value ?? "")}</dd>` +
          `</div>`
        );
      })
      .join("") +
    `</dl>`
  );
}

/* -------------------------------------------------------------- blocks */

const BLOCKS = {
  /* --- app chrome --- */

  // The bar a phone wears at the top of a screen is the library's: the band,
  // the two places the words go, and the frames the device's own marks stand
  // in. The time and the marks are the pack's own, because the library ships
  // no clock and no marks.
  statusbar: (b) => {
    const time = esc(b.time ?? "9:41");
    const marks = ["signal", "wifi", "battery"]
      .map((name) => `<span class="um-icon um-icon--lg">${icon(name)}</span>`)
      .join("");
    return (
      `<div class="um-status-bar">` +
      `<span class="um-status-bar__clock">${time}</span>` +
      `<span class="um-status-bar__icons">${marks}</span>` +
      `</div>`
    );
  },

  // The app bar's frame and its title are the pack's own: a bar across the
  // top of a screen is the phone's furniture. The two controls in it are the
  // library's — the mark in front is a real button, and the action at the end
  // is the library's primary button, the filled one the pack drew by hand.
  navbar: (b) => {
    const mark = b.back
      ? `<button type="button" class="um-button um-button--default um-button--sm um-button--circle" aria-label="返回">${icon("chevronLeft")}</button>`
      : b.icon
        ? `<button type="button" class="um-button um-button--default um-button--sm um-button--circle"${b.title ? ` aria-label="${esc(b.title)}"` : ""}>${icon(b.icon)}</button>`
        : "";
    const sub = b.subtitle ? `<span class="nav-sub">${esc(b.subtitle)}</span>` : "";
    const action = b.action
      ? `<button type="button" class="um-button um-button--primary um-button--sm">${esc(b.action)}</button>`
      : "";
    return (
      `<div class="navbar">${mark}` +
      `<span class="nav-title">${esc(b.title ?? "")}${sub}</span>${action}</div>`
    );
  },

  // The bar of glyphs at the bottom of a screen is the library's menu: the
  // entries are links, the way a navigation bar is, and the one that is the
  // current page is the library's active entry. The menu is stacked, so the
  // glyph stands above the word. The bar that holds them is the pack's own —
  // a strip pinned to the bottom of the phone's frame is the phone's — and
  // so is the count that stands on a glyph, except that the count itself is
  // the library's badge.
  tabbar: (b) => {
    const items = (b.items ?? [])
      .map((it) => {
        const badge = it.badge
          ? `<span class="um-badge um-badge--sm um-badge--danger tb-badge">${esc(it.badge)}</span>`
          : "";
        return (
          `<li class="um-menu__item${it.active ? " um-menu__active" : ""}">` +
          `<a class="um-menu__link" href="#">` +
          `<span class="um-menu__icon tb-icon">${icon(it.icon ?? "circle")}${badge}</span>` +
          `<span class="tb-label">${esc(it.label ?? "")}</span>` +
          `</a></li>`
        );
      })
      .join("");
    return (
      `<div class="tabbar">` +
      `<ul class="um-menu um-menu--horizontal um-menu--stacked">${items}</ul>` +
      `</div>`
    );
  },

  /* --- headings --- */

  // The page's own heading is the library's page header at its large size:
  // the title on the theme's display type, the line under it, and the chips
  // under that line. The chips are the library's badge — the filled chip that
  // carries a state — and the row they stand in is the pack's own, because the
  // library's actions area stands beside the title and these belong under it.
  header: (b) => {
    const meta = (b.meta ?? [])
      .map((m) => badgeChip(m.tone, m.label))
      .join("");
    return (
      `<div class="um-page-header um-page-header--lg">` +
      `<div class="um-page-header__content">` +
      `<h1 class="um-page-header__title">${esc(b.title ?? "")}</h1>` +
      (b.subtitle ? `<p class="um-page-header__subtitle">${esc(b.subtitle)}</p>` : "") +
      (meta ? `<div class="um-page-header__main"><span class="hdr-meta">${meta}</span></div>` : "") +
      `</div></div>`
    );
  },

  // The section heading is the library's page header at its small size: the
  // row, the title, and the place the trailing action stands. The title is a
  // real heading at the level the page asks for — the pack's was a span, so
  // the document had no outline at all — and the action is a real link, so a
  // reader can reach it with the keyboard. An action that is not an action
  // (a countdown, a note) says so in the data and stays plain text.
  sectionHead: (b) =>
    `<div class="um-page-header um-page-header--sm">` +
    `<div class="um-page-header__content">` +
    `<h2 class="um-page-header__title">${esc(b.title ?? "")}</h2>` +
    `</div>` +
    (b.action
      ? `<div class="um-page-header__actions">` +
        (b.actionStatic
          ? `<span class="sh-action">${esc(b.action)}</span>`
          : `<a class="um-link um-link--primary um-link--sm" href="#">${esc(b.action)}</a>`) +
        `</div>`
      : "") +
    `</div>`,

  /* --- content --- */

  // The card is the component layer's `card`: the frame, the picture at the
  // top of it, the title and the line under it, and the row of actions at
  // the end. The chip on it is the library's badge and the picture is the
  // library's image. What is *inside* the parts stays the app pack's own —
  // the price, the tag over the picture — because the library ships no
  // numbers. The buttons are the library's own: they were spans that only
  // looked like buttons.
  card: (b) => {
    const cover = b.media
      ? `<div class="um-card__cover">` +
        art(b.artSeed ?? b.title ?? "card", b.artVariant, 360, 132, {
          rounded: false,
          bordered: false,
        }) +
        (b.mediaTag ? `<span class="cm-tag">${esc(b.mediaTag)}</span>` : "") +
        `</div>`
      : "";
    const badge = b.badge ? badgeChip(b.badgeTone, b.badge) : "";
    const title = b.title ? `<span class="um-card__title">${esc(b.title)}</span>` : "";
    const description = b.sub ? `<span class="um-card__description">${esc(b.sub)}</span>` : "";
    const body = b.body ? `<span class="um-card__description">${esc(b.body)}</span>` : "";
    const price = b.price ? `<span class="card-price">${esc(b.price)}</span>` : "";
    const inner =
      title || description || body || badge || price
        ? `<div class="um-card__body">${title}${description}${body}${price}${badge}</div>`
        : "";
    const actions = b.actions
      ? `<div class="um-card__actions">` +
        b.actions
          .map(
            (a) =>
              `<button type="button" class="um-button um-button--${a.primary ? "primary" : "default"}">${esc(a.label)}</button>`,
          )
          .join("") +
        `</div>`
      : "";
    const cls =
      `um-card` +
      (b.tint ? " um-card--container" : "") +
      (b.flat ? " um-card--shadow-never" : "");
    return `<div class="${cls}">${cover}${inner}${actions}</div>`;
  },

  // The row layout is the component layer's `list`: the frame, the row, and
  // the three parts of a row — the leading mark, the body, the trailing
  // block. The chip at the end of a row is the library's badge, and the
  // picture that leads a row is the library's image. What is *inside* the
  // parts stays the host's: the glyph, the value and its tone are the app
  // pack's own, because the library ships no glyphs and no numbers.
  list: (b) => {
    const items = (b.items ?? [])
      .map((it) => {
        const lead = it.art
          ? `<span class="um-list__leading"><span class="li-thumb">${art(it.art, it.artVariant, 44, 44, { bordered: false })}</span></span>`
          : it.icon
            ? `<span class="um-list__leading li-icon">${icon(it.icon)}</span>`
            : it.avatar
              ? `<span class="um-list__leading"><span class="um-avatar um-avatar--sm um-avatar--brand">${esc(it.avatar)}</span></span>`
              : "";
        const body =
          `<span class="um-list__body">` +
          `<span class="um-list__title">${esc(it.title ?? "")}</span>` +
          (it.sub ? `<span class="um-list__description">${esc(it.sub)}</span>` : "") +
          `</span>`;
        const trail =
          it.value || it.chev || it.badge
            ? `<span class="um-list__meta">` +
              (it.badge ? badgeChip(it.badgeTone, it.badge) : "") +
              (it.value ? `<span class="li-value${toneClass(it.valueTone)}">${esc(it.value)}</span>` : "") +
              (it.chev ? `<span class="li-chev">${icon("chevronRight")}</span>` : "") +
              `</span>`
            : "";
        return `<li class="um-list__item">${lead}${body}${trail}</li>`;
      })
      .join("");
    return `<ul class="um-list um-list--bordered">${items}</ul>`;
  },

  // The figure on a tile is the library's statistic: the name of what it
  // counts and the number itself, at the small size — the display size is a
  // number a dashboard leads with, and this is a number on a tile. The tile
  // around it is the app's own: a card that fits three across a phone is not
  // the library's card. The delta under it is the pack's own too, because it
  // is a figure with a tone, and the library ships no numbers.
  statGrid: (b) => {
    const cells = (b.items ?? [])
      .map(
        (it) =>
          `<div class="stat">` +
          `<div class="um-statistic um-statistic--sm">` +
          `<span class="um-statistic__title">${esc(it.label ?? "")}</span>` +
          `<span class="um-statistic__content">` +
          `<span class="um-statistic__value">${esc(it.value ?? "")}</span>` +
          `</span></div>` +
          (it.delta
            ? `<span class="stat-delta${toneClass(it.deltaTone)}">${esc(it.delta)}</span>`
            : "") +
          `</div>`,
      )
      .join("");
    return `<div class="stat-grid${b.cols === 3 ? " cols-3" : ""}">${cells}</div>`;
  },

  // The chart is the pack's own: a chart is data, and drawing it is the
  // host's. The frame around it is the library's — the same card every other
  // card in a pack is, and the same typography for the title and the line
  // under it — so a chart panel and a plain card are the same panel.
  bars: (b) => {
    const max = Math.max(...(b.items ?? []).map((i) => Number(i.value) || 0), 1);
    const cols = (b.items ?? [])
      .map(
        (it) =>
          `<div class="col${it.alt ? " alt" : ""}">` +
          `<i style="height:${Math.round(((Number(it.value) || 0) / max) * 100)}%"></i>` +
          `<em>${esc(it.label ?? "")}</em></div>`,
      )
      .join("");
    const legend = b.legend
      ? `<div class="chart-legend">${b.legend
          .map(
            (l) =>
              `<span class="lg${l.alt ? " alt" : toneClass(l.tone)}"><i></i>${esc(l.label)}</span>`,
          )
          .join("")}</div>`
      : "";
    return (
      `<div class="um-card"><div class="um-card__body">` +
      `<div><div class="um-typography um-typography__title">${esc(b.title ?? "")}</div>` +
      (b.sub ? `<div class="um-typography um-typography__extra">${esc(b.sub)}</div>` : "") + `</div>` +
      `<div class="chart-bars">${cols}</div>${legend}</div></div>`
    );
  },

  donut: (b) => {
    const R = 34;
    const C = 2 * Math.PI * R;
    const total = (b.segments ?? []).reduce((s, x) => s + (Number(x.value) || 0), 0) || 1;
    const tones = { ok: "var(--mood-colors-ok)", warn: "var(--mood-colors-warn)", danger: "var(--mood-colors-danger)" };
    let offset = 0;
    const arcs = (b.segments ?? [])
      .map((s) => {
        const frac = (Number(s.value) || 0) / total;
        const dash = `${(frac * C).toFixed(2)} ${(C - frac * C).toFixed(2)}`;
        const color = s.tone && tones[s.tone] ? tones[s.tone] : "var(--mood-colors-accent)";
        const seg = `<circle cx="40" cy="40" r="${R}" fill="none" stroke="${color}" stroke-width="12" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset * C).toFixed(2)}" transform="rotate(-90 40 40)"/>`;
        offset += frac;
        return seg;
      })
      .join("");
    const legend = (b.segments ?? [])
      .map(
        (s) =>
          `<span class="dl"><span>${esc(s.label ?? "")}</span><b>${esc(String(s.value ?? ""))}</b></span>`,
      )
      .join("");
    return (
      `<div class="um-card"><div class="um-card__body">` +
      `<div><div class="um-typography um-typography__title">${esc(b.title ?? "")}</div>` +
      (b.sub ? `<div class="um-typography um-typography__extra">${esc(b.sub)}</div>` : "") + `</div>` +
      `<div class="chart-donut"><svg class="donut" width="80" height="80" viewBox="0 0 80 80">${arcs}</svg>` +
      `<span class="dlegend">${legend}</span></div></div></div>`
    );
  },

  // The frame is the library's card and the bar is the library's progress.
  // The label and the figure over it are the pack's own — they are the
  // numbers, and the library ships no numbers.
  progress: (b) => {
    const pct = Math.max(0, Math.min(100, Number(b.pct) || 0));
    const variant = PROGRESS_TONES[b.tone];
    return (
      `<div class="um-card um-card--container um-card--shadow-never">` +
      `<div class="um-card__body">` +
      `<div class="progress-row"><span>${esc(b.label ?? "")}</span><b>${esc(b.value ?? "")}</b></div>` +
      `<div class="um-progress${variant ? ` um-progress--${variant}` : ""}" style="--um-progress-value:${pct}">` +
      `<div class="um-progress__track"><div class="um-progress__bar"></div></div>` +
      `</div></div></div>`
    );
  },

  /* --- forms --- */

  // Container block: groups nested blocks into a form flow.
  // The column of fields is the library's space: a run of things with the same
  // space between them, standing down rather than across, and taking the
  // width of its parent rather than hugging its content. The fields inside it
  // are the library's own fields. The `<form>` element is still the pack's —
  // a stylesheet cannot make one — so the column is a div.
  form: (b, ctx) =>
    `<div class="um-space um-space--vertical um-space--block">${(b.blocks ?? [])
      .map((x) => `<div class="um-space__item">${renderBlocks([x], ctx)}</div>`)
      .join("")}</div>`,

  // The label, the control and the line of help text are the library's field.
  // The control inside it is the library's own input, textarea or select — a
  // real element the reader can type into, not a span that looks like one.
  //
  // `type` selects the block; `input` selects the HTML input kind.
  field: (b, ctx) => {
    const id = uid("um-f", ctx);
    const state = FIELD_STATES[b.state] ? ` um-field--${FIELD_STATES[b.state]}` : "";
    const label = `<label class="um-field__label" for="${id}">${esc(b.label ?? "")}</label>`;
    const message = b.help ? `<span class="um-field__message">${esc(b.help)}</span>` : "";
    if (b.input === "textarea") {
      return (
        `<div class="um-field${state}">${label}` +
        `<textarea class="um-textarea" id="${id}" rows="${b.rows ?? 4}" placeholder="${escapeAttr(b.placeholder ?? "")}">${esc(b.value ?? "")}</textarea>` +
        `${message}</div>`
      );
    }
    if (b.input === "select") {
      const opts = (b.options ?? [])
        .map((o) => `<option${o === b.value ? " selected" : ""}>${esc(o)}</option>`)
        .join("");
      return (
        `<div class="um-field${state}">${label}` +
        `<select class="um-select" id="${id}">${opts}</select>` +
        `${message}</div>`
      );
    }
    return (
      `<div class="um-field${state}">${label}` +
      `<input class="um-input" id="${id}" type="${esc(b.input ?? "text")}" placeholder="${escapeAttr(b.placeholder ?? "")}" value="${escapeAttr(b.value ?? "")}"${b.readonly ? " readonly" : ""}>` +
      `${message}</div>`
    );
  },

  // Each row of a group is the library's field, laid out inline: the label
  // beside the control instead of above it. The control is the library's own —
  // a switch, a radio, a checkbox, a number field — so the row is something the
  // reader can press, and the radios of one group share a name so the browser
  // keeps them to one choice.
  //
  // The group around the rows and the mark in front of a row are the pack's own.
  formGroup: (b, ctx) => {
    const group = uid("um-rg", ctx);
    const rows = (b.rows ?? [])
      .map((r) => {
        const lead = r.icon ? `<span class="li-icon">${icon(r.icon)}</span>` : "";
        const id = uid("um-c", ctx);
        let control = "";
        let points = "";
        if (r.type === "switch") {
          control =
            `<label class="um-switch">` +
            `<input class="um-switch__input" type="checkbox" id="${id}"${r.on ? " checked" : ""}>` +
            `<span class="um-switch__track"><span class="um-switch__thumb"></span></span>` +
            `</label>`;
          points = id;
        } else if (r.type === "checkbox") {
          control =
            `<label class="um-checkbox">` +
            `<input class="um-checkbox__input" type="checkbox" id="${id}"${r.checked ? " checked" : ""}>` +
            `<span class="um-checkbox__box"></span>` +
            `</label>`;
          points = id;
        } else if (r.type === "radio") {
          control =
            `<label class="um-radio">` +
            `<input class="um-radio__input" type="radio" name="${group}" id="${id}"${r.checked ? " checked" : ""}>` +
            `<span class="um-radio__dot"></span>` +
            `</label>`;
          points = id;
        } else if (r.type === "qty") {
          control =
            `<div class="um-input-number">` +
            `<div class="um-input-number__wrapper">` +
            `<input class="um-input-number__input" id="${id}" type="number" value="${escapeAttr(r.value ?? "1")}" min="1" step="1">` +
            `<span class="um-input-number__controls">` +
            `<button class="um-input-number__increase" type="button" aria-label="增加"></button>` +
            `<button class="um-input-number__decrease" type="button" aria-label="减少"></button>` +
            `</span></div></div>`;
          points = id;
        } else if (r.value) {
          control = `<span class="fr-value">${esc(r.value)}</span>`;
        }
        // A row with a control points its label at that control, so the reader
        // can press the text to work the control. A row that only carries a
        // value has no control to point at, so its label is a word and not a
        // label.
        const label = points
          ? `<label class="um-field__label fr-label" for="${points}">${esc(r.label ?? "")}</label>`
          : `<span class="um-field__label fr-label">${esc(r.label ?? "")}</span>`;
        const hint = r.hint ? `<span class="um-field__message fr-hint">${esc(r.hint)}</span>` : "";
        return (
          `<div class="um-field um-field--inline form-row">${lead}` +
          `${label}${hint}${control}</div>`
        );
      })
      .join("");
    return (
      `<div class="form-group">` +
      (b.label ? `<div class="fg-label">${esc(b.label)}</div>` : "") +
      `${rows}</div>`
    );
  },

  // The search bar is the library's input field with the pack's glyph in
  // front of it: a real field the reader can type into, where the pack's was
  // a row of words that only looked like one.
  //
  // The field is named, because a placeholder is a hint and not a name: the
  // name says what the control is, and the placeholder says what to look for
  // in it. The name is the pack's own word.
  search: (b, ctx) => {
    const id = uid("um-s", ctx);
    return (
      `<div class="um-input__field search">` +
      `<span class="um-input__prefix">${icon("search")}</span>` +
      `<input class="um-input" id="${id}" type="search" aria-label="${esc(b.label ?? "搜索")}" placeholder="${escapeAttr(b.placeholder ?? "搜索")}">` +
      `</div>`
    );
  },

  // The chip is the library's tag in its checkable form: a real label with a
  // real checkbox inside it, so the keyboard reaches it, the browser keeps the
  // state and the value submits with the form. The row that holds them is the
  // pack's own — a strip that scrolls sideways is a layout, and the library's
  // group is a form field with a panel and a legend.
  chips: (b) =>
    `<div class="chips">${(b.items ?? [])
      .map(
        (it) =>
          `<label class="um-tag um-tag--checkable">` +
          `<input class="um-tag__input" type="checkbox"${it.active ? " checked" : ""} />` +
          `${esc(it.label ?? "")}</label>`,
      )
      .join("")}</div>`,

  // The row of segments is the library's segmented: a group of radios, so the
  // browser keeps exactly one of them picked and the arrow keys move along the
  // row. The pack's was a row of spans that only looked like one.
  segmented: (b, ctx) => {
    const name = uid("um-seg", ctx);
    return (
      `<div class="um-segmented um-segmented--block" role="radiogroup">` +
      (b.items ?? [])
        .map(
          (it) =>
            `<label class="um-segmented__option">` +
            `<input class="um-segmented__input" type="radio" name="${name}"${it.active ? " checked" : ""}>` +
            `<span class="um-segmented__label">${esc(it.label ?? "")}</span>` +
            `</label>`,
        )
        .join("") +
      `</div>`
    );
  },

  // The strip of tabs is the library's tabs: the header is a group of radios
  // and the indicator under the picked one is drawn by the stylesheet.
  tabs: (b, ctx) => {
    const name = uid("um-tabs", ctx);
    return (
      `<div class="um-tabs">` +
      `<div class="um-tabs__header" role="radiogroup">` +
      (b.items ?? [])
        .map((it, i) => {
          const id = `${name}-${i + 1}`;
          return (
            `<label class="um-tabs__item" for="${id}">` +
            `<input class="um-tabs__radio" type="radio" name="${name}" id="${id}"${it.active ? " checked" : ""}>` +
            `<span class="um-tabs__label">${esc(it.label ?? "")}</span>` +
            `<span class="um-tabs__indicator" aria-hidden="true"></span>` +
            `</label>`
          );
        })
        .join("") +
      `</div></div>`
    );
  },

  // The filter row is the component layer's `button`: the frame, the height and
  // the row that stands in it are the library's, and the button is a real one —
  // so the keyboard reaches it and the browser draws its focus ring. The mark
  // in front of the row and the value at the end of it are the pack's own: the
  // library ships no glyph and no values.
  filterbar: (b) =>
    `<button type="button" class="um-button um-button--default um-button--sm um-button--block">` +
    `<span class="fb-icon">${icon(b.icon ?? "filter")}</span>` +
    `<span>${esc(b.label ?? "")}</span>` +
    (b.value ? `<span class="fb-val">${esc(b.value)}</span>` : "") + `</button>`,

  /* --- promotion --- */

  // The banner is the library's: the band, the words on it and the frame the
  // picture stands in are the library's banner, and the picture inside that
  // frame is the library's image with the pack's own drawing in it.
  //
  // The picture stands beside the words rather than under them. That is not a
  // taste: a decoration painted over a fill changes that fill, so words drawn
  // on a picture are standing on a colour nobody derived for them. The
  // camera in this repository measured it — a banner whose picture sat under
  // its words read at 2.73:1, where the fill's own contract promised 7:1.
  //
  // The action is a real button now. It was a span that only looked like
  // one, so the reader could not press it and the keyboard could not reach
  // it.
  banner: (b) =>
    `<div class="um-banner">` +
    `<div class="um-banner__content">` +
    `<h2 class="um-banner__title">${esc(b.title ?? "")}</h2>` +
    (b.sub ? `<p class="um-banner__subtitle">${esc(b.sub)}</p>` : "") +
    (b.cta ? `<button type="button" class="um-banner__action">${esc(b.cta)}</button>` : "") +
    `</div>` +
    (b.art
      ? `<div class="um-banner__figure">` +
        art(b.art, b.artVariant, 360, 220, { rounded: false, bordered: false }) +
        `</div>`
      : "") +
    `</div>`,

  // The promo is the component layer's `alert` too: the panel, the disc in front
  // of it and the two lines of text behind it all come from the library. The
  // disc is the alert's glyph slot and the mark inside it is the pack's own —
  // the library ships no glyph, so the pack brings one and the library holds
  // it. The title and the line under it are the alert's own title and
  // description, the same two parts the notice uses.
  promo: (b) =>
    `<div class="um-alert um-alert--primary">` +
    `<span class="um-alert__glyph">${icon(b.icon ?? "bolt")}</span>` +
    `<div class="um-alert__body">` +
    `<span class="um-alert__title">${esc(b.title ?? "")}</span>` +
    `<span class="um-alert__description">${esc(b.sub ?? "")}</span>` +
    `</div></div>`,

  // The notice is the component layer's `alert`: the panel, the state chip in
  // front of it and the message behind it all come from the library. The chip
  // is the alert's mark and the message is its body — the same two parts, in
  // the same order, and the tone the pack named is the alert's variant.
  notice: (b) => {
    const variant = ALERT_TONES[b.tone] ?? "info";
    return (
      `<div class="um-alert um-alert--${variant}">` +
      `<span class="um-alert__mark">${esc(b.mark ?? "INFO")}</span>` +
      `<div class="um-alert__body">${esc(b.text ?? "")}</div>` +
      `</div>`
    );
  },

  /* --- media --- */

  // A standalone generated picture — the block that replaces stock photography.
  // The picture is the library's image; the height it stands at is the
  // block's own, because the library's image takes the size of a control and
  // a picture on a page is not a control.
  artwork: (b) => {
    const h = ART_HEIGHTS.includes(Number(b.height)) ? Number(b.height) : 160;
    return art(b.seed ?? "art", b.variant, 360, h, {
      extraClass: `art-frame art-h${h}`,
    });
  },

  // The cell is the library's card: the picture at the top of it, the caption
  // and the line under it — the same three parts the card in a card block is
  // made of, so a cell in a grid reads the same way as a card on a page. The
  // grid that holds the cells is the pack's own: two columns across, or three,
  // is a layout. The mark that stands on the picture is the pack's own too,
  // because the library ships no glyph.
  mediaGrid: (b) =>
    `<div class="media-grid${b.cols === 3 ? " cols-3" : ""}">${(b.items ?? [])
      .map(
        (it) =>
          `<div class="um-card"><div class="um-card__cover">` +
          art(it.art ?? it.title ?? "media", it.artVariant, 168, 96, {
            rounded: false,
            bordered: false,
          }) +
          (it.icon ? `<span class="mt-icon">${icon(it.icon)}</span>` : "") +
          `</div><div class="um-card__body">` +
          `<span class="um-card__title">${esc(it.title ?? "")}</span>` +
          (it.sub ? `<span class="um-card__description">${esc(it.sub)}</span>` : "") +
          `</div></div>`,
      )
      .join("")}</div>`,

  // The slides are the library's cards. The frame that holds them and moves
  // them along is still the pack's own: it is a scroll strip, and the
  // library's carousel moves its slides by anchor.
  //
  // The strip scrolls sideways, so it has to be reachable: a region a reader
  // cannot focus is a region a reader cannot scroll. tabindex makes it one
  // stop in the tab order, and role plus a name says what it is when the
  // reader arrives there.
  carousel: (b) =>
    `<div class="carousel" role="region" tabindex="0" aria-label="${escapeAttr(b.title ?? "横向卡片")}">${(b.items ?? [])
      .map(
        (it) =>
          `<div class="slide"><div class="um-card"><div class="um-card__cover">` +
          art(it.art ?? it.title ?? "slide", it.artVariant, 264, 132, {
            rounded: false,
            bordered: false,
          }) +
          (it.tag ? `<span class="cm-tag">${esc(it.tag)}</span>` : "") +
          `</div><div class="um-card__body"><span class="um-card__title">${esc(it.title ?? "")}</span>` +
          `<span class="um-card__description">${esc(it.sub ?? "")}</span></div></div></div>`,
      )
      .join("")}</div>`,

  /* --- people --- */

  // The faces are the library's avatar: the box, the fill and the initials in
  // it. The row they stand in is the pack's own — a row of faces is the app's
  // arrangement — and the ring and the overlap that tell the row from a crowd
  // are the library's grouped form.
  avatars: (b) =>
    `<div class="avatar-group">${(b.items ?? [])
      .map(
        (it) =>
          `<span class="um-avatar um-avatar--sm um-avatar--brand um-avatar--grouped">${esc(it.initials ?? it.label ?? "")}</span>`,
      )
      .join("")}</div>`,

  // The score is the library's rate in its read-only form: the stars are the
  // library's own drawn shapes, and the group is a figure the reader reads
  // rather than a control they work — so it keeps its colour and leaves the
  // tab order. The words beside the stars are the app's own.
  rating: (b, ctx) => {
    const full = Math.max(0, Math.min(5, Math.round(Number(b.value) || 0)));
    const id = uid("um-r", ctx);
    const stars = Array.from({ length: 5 }, (_, i) => {
      const n = i + 1;
      return (
        `<input class="um-rate__input" type="radio" name="${id}" id="${id}-${n}" value="${n}"${n === full ? " checked" : ""}>` +
        `<label class="um-rate__item" for="${id}-${n}"><span class="um-rate__icon"></span><span class="um-rate__active"></span></label>`
      );
    }).join("");
    return (
      `<div class="um-rate um-rate--readonly um-rate--small um-rate--warning um-rate--show-text" role="group" aria-label="${full} 星，满分 5 星">` +
      stars +
      (b.count ? `<span class="um-rate__text">(${esc(b.count)})</span>` : "") +
      `</div>`
    );
  },

  profile: (b) =>
    `<div class="profile-head"><span class="um-avatar um-avatar--xl um-avatar--brand">${esc(b.initials ?? "")}</span>` +
    `<span class="pf-body">` +
    `<span class="pf-name">${esc(b.name ?? "")}</span>` +
    `<span class="pf-meta">${esc(b.meta ?? "")}</span>` +
    (b.tags
      ? `<span class="pf-tags">${b.tags.map((t) => badgeChip(null, t)).join("")}</span>`
      : "") +
    `</span></div>`,

  /* --- flows --- */

  // The timeline is the library's: the node, the rail under it and the column
  // the text stands in. The pack's drew the same picture from its own classes.
  // The text beside it is the pack's own — the library ships no words.
  timeline: (b) =>
    `<ol class="um-timeline">${(b.items ?? [])
      .map(
        (it) =>
          `<li class="um-timeline__item${TIMELINE_STATES[it.state] ?? ""}">` +
          `<span class="um-timeline__node" aria-hidden="true"></span>` +
          `<span class="um-timeline__tail" aria-hidden="true"></span>` +
          `<div class="um-timeline__wrapper">` +
          `<span class="tl-title">${esc(it.title ?? "")}</span>` +
          (it.sub ? `<span class="tl-sub">${esc(it.sub)}</span>` : "") +
          (it.time ? `<span class="tl-time">${esc(it.time)}</span>` : "") +
          `</div></li>`,
      )
      .join("")}</ol>`,

  // The run of steps is the library's: a number in a round slot above its
  // title, centred — the run Element Plus calls `align-center`. The pack's
  // was the same picture drawn by hand, and the line between two steps is
  // left out, because the pack's had none.
  steps: (b) =>
    `<ol class="um-steps um-steps--align-center um-steps--simple">${(b.items ?? [])
      .map(
        (it) =>
          `<li class="um-steps__item${STEP_STATES[it.state] ?? ""}">` +
          `<span class="um-steps__icon">${esc(it.n ?? "")}</span>` +
          `<span class="um-steps__content">` +
          `<span class="um-steps__title">${esc(it.label ?? "")}</span>` +
          `</span></li>`,
      )
      .join("")}</ol>`,

  // The board scrolls sideways too, so it is reachable the same way the
  // carousel is: one stop in the tab order, and a name when the reader lands.
  //
  // Every card on the board is the library's card — the frame, the title and
  // the line under it, the same three parts a card on a page is made of, so a
  // card in a column reads the same way as a card anywhere else. The board
  // itself is the pack's own: a row of columns that scrolls sideways is a
  // layout, and the library has no board.
  kanban: (b) =>
    `<div class="kanban" role="region" tabindex="0" aria-label="${escapeAttr(b.title ?? "看板")}">${(b.columns ?? [])
      .map(
        (col) =>
          `<div class="kb-col"><div class="kb-head">${esc(col.head ?? "")}</div>` +
          (col.cards ?? [])
            .map(
              (c) =>
                `<div class="um-card"><div class="um-card__body">` +
                `<span class="um-card__title">${esc(c.title ?? "")}</span>` +
                (c.meta ? `<span class="um-card__description">${esc(c.meta)}</span>` : "") +
                `</div></div>`,
            )
            .join("") +
          `</div>`,
      )
      .join("")}</div>`,

  // A list of files is not a tree. The library's tree is a disclosure — a
  // branch that opens and closes, and the browser keeps its state — and this
  // is a flat list of files with a mark and a note beside each. So it is the
  // library's list: the row, the leading part the mark stands in, the body the
  // name stands in, the trailing part the note stands in, and the rule between
  // two rows. What is left is the pack's own glyph and the size it is drawn
  // at, because the library ships no glyph.
  tree: (b) =>
    `<ul class="um-list">${(b.items ?? [])
      .map(
        (it) =>
          `<li class="um-list__item">` +
          `<span class="um-list__leading tr-icon">${icon(it.icon ?? "file")}</span>` +
          `<span class="um-list__body"><span class="um-list__title">${esc(it.name ?? "")}</span></span>` +
          (it.meta ? `<span class="um-list__meta">${esc(it.meta)}</span>` : "") +
          `</li>`,
      )
      .join("")}</ul>`,

  // A conversation is the library's chat now: the column of messages, the
  // bubble each one stands in, the words in it and the time under them. The
  // message of the reader's own says so on itself, and the time is written
  // out whether it has anything in it or not — an empty time takes no room.
  chat: (b) =>
    `<ul class="um-chat">${(b.messages ?? [])
      .map(
        (m) =>
          `<li class="um-chat__item${m.out ? " um-chat__item--mine" : ""}">` +
          `<div class="um-chat__bubble">` +
          `<span class="um-chat__text">${esc(m.text ?? "")}</span>` +
          `<time class="um-chat__time">${esc(m.time ?? "")}</time>` +
          `</div></li>`,
      )
      .join("")}</ul>`,

  // The block of code is the library's: the frame, the type and the colour of
  // each kind of word in it. The program itself is the pack's own, because the
  // library ships no program — the lines are the pack's words, and the kind
  // each line carries is the library's modifier.
  code: (b) =>
    `<div class="um-code">${(b.lines ?? [])
      .map((l) => {
        const kind = CODE_KINDS[l.kind];
        return `<div class="um-code__line${kind ? ` um-code__line--${kind}` : ""}">${esc(l.text ?? "")}</div>`;
      })
      .join("")}</div>`,

  // The frame is the library's card, the status chip in the head is the
  // library's badge, and the rows in it are the library's description list in
  // its rows form. The head's own text and the foot are the pack's own.
  order: (b) =>
    `<div class="um-card">` +
    `<div class="order-head"><span class="oh-title">${esc(b.title ?? "")}</span>` +
    (b.status ? badgeChip(b.statusTone, b.status) : "") +
    `</div><div class="order-body">` +
    descriptionRows(b.body ?? []) +
    `</div>` +
    (b.foot
      ? `<div class="order-foot"><span>${esc(b.foot.text ?? "")}</span>` +
        (b.foot.action ? `<span class="nav-action">${esc(b.foot.action)}</span>` : "") + `</div>`
      : "") +
    `</div>`,

  // The frame is the library's card; the rows inside are the library's
  // description list in its rows form.
  prices: (b) =>
    `<div class="um-card um-card--container um-card--shadow-never"><div class="um-card__body">` +
    tonedDescriptionRows(b.items ?? []) +
    `</div></div>`,

  // The label and the value are the library's description list, in its rows
  // form: the label names the row, the value states it and stands at the end
  // of the row, and a rule runs between two rows.
  kv: (b) => descriptionRows(b.items ?? []),

  /* --- feedback --- */

  // The empty state is the library's: the frame, the mark and the title. The
  // mark inside it is the pack's own glyph — the library ships no glyphs.
  empty: (b) =>
    `<div class="um-empty">` +
    `<span class="um-empty__art e-art">${icon(b.icon ?? "inbox")}</span>` +
    `<span class="um-empty__title">${esc(b.title ?? "")}</span>` +
    (b.sub ? `<span>${esc(b.sub)}</span>` : "") +
    `</div>`,

  // The bars are the library's skeleton; how wide each line is, is the pack's
  // own — it is the shape of the content that is still on its way.
  skeleton: (b) => {
    const rows = b.rows ?? 3;
    return (
      `<div class="skeleton-row">` +
      Array.from({ length: rows }, (_, i) =>
        `<div class="um-skeleton um-skeleton--text" style="width:${i === rows - 1 ? 60 : i % 2 ? 80 : 40}%"></div>`,
      ).join("") +
      `</div>`
    );
  },

  // The toast is the component layer's message: the bar, the mark in front of
  // it and the shadow under it. The mark is the message's own — drawn in CSS,
  // one for each kind of message — and the words are the pack's.
  toast: (b) => {
    const variant = b.icon === "check" ? "success" : "info";
    return (
      `<div class="um-message um-message--${variant} um-message--sm">` +
      `<span class="um-message__icon" aria-hidden="true"></span>` +
      `<div class="um-message__content">${esc(b.text ?? "")}</div>` +
      `</div>`
    );
  },

  // The floating button is the component layer's now: a real button the
  // keyboard reaches, in the library's disc, the library's brand fill and the
  // library's elevation. The place it stands in and the mark inside it are the
  // pack's own — and so is its name, because the library ships no words and a
  // disc with a mark in it says nothing to a reader who cannot see the mark.
  fab: (b) =>
    `<button type="button" class="um-button um-button--primary um-button--circle um-button--lg um-button--floating fab" aria-label="${esc(b.label ?? "新建")}">${icon(b.icon ?? "plus")}</button>`,

  // The sheet is the library's drawer in its sheet form: the panel measures
  // itself, it is framed and rounded on every side, and it carries the grip
  // the library draws at the top of it. The title is the drawer's title, and
  // the rows are the library's list — what is in them is the pack's own,
  // because the library ships no glyphs and no words.
  sheet: (b, ctx) => {
    const id = uid("um-sheet", ctx);
    const head = b.title
      ? `<div class="um-drawer__header"><h2 class="um-drawer__title" id="${id}-title">${esc(b.title)}</h2></div>`
      : "";
    const items = (b.items ?? [])
      .map(
        (it) =>
          `<li class="um-list__item${it.danger ? " sh-danger" : ""}">` +
          `<span class="um-list__leading sh-icon">${icon(it.icon ?? "chevronRight")}</span>` +
          `<span class="um-list__body">${esc(it.label ?? "")}</span></li>`,
      )
      .join("");
    return (
      `<aside class="um-drawer um-drawer--sheet um-drawer--inline"` +
      (b.title ? ` aria-labelledby="${id}-title"` : "") +
      `>${head}` +
      `<div class="um-drawer__body"><ul class="um-list um-list--inset">${items}</ul></div>` +
      `</aside>`
    );
  },

  /* --- misc --- */

  // A map is a picture of a place with a pin on it, and the picture is the
  // library's image: the frame that holds it, the shape and the rule around
  // it, and the fill under it. The pin is the library's avatar in its brand
  // fill — the disc, the colour of the disc and the foreground on it — with
  // the pack's own glyph in the icon slot, because the library ships no
  // glyph. The words on the map are the library's typography in its extra
  // run, and they stand where the pack puts them, the way a price stands over
  // a card's picture.
  //
  // What is left is the pack's: the height the map stands at, the mark that
  // says what the picture is, and where the pin and the words stand.
  map: (b) =>
    `<figure class="um-image um-image--fluid um-image--surface um-image--rounded um-image--bordered map">` +
    `<div class="um-image__frame">` +
    `<span class="map-mark" aria-hidden="true">${icon(b.icon ?? "location")}</span>` +
    (b.pin
      ? `<span class="um-avatar um-avatar--sm um-avatar--brand map-pin">` +
        `<span class="um-avatar__icon" aria-hidden="true">${icon("location")}</span>` +
        `</span>`
      : "") +
    (b.label
      ? `<span class="um-typography um-typography__extra map-label">${esc(b.label)}</span>`
      : "") +
    `</div></figure>`,

  // The week of days is the library's date strip: a group of radios, so the
  // browser keeps exactly one of them picked and the arrow keys move the
  // selection along the row. The pack's was a row of spans that only looked
  // like one and could not be picked at all.
  //
  // The names, the dates and the mark under them are the pack's own, because
  // the library ships no words and no numbers. The name of the row is the
  // pack's too: a row of days with nothing to call it says nothing to a
  // reader who cannot see it.
  calendar: (b, ctx) => {
    const name = uid("um-ds", ctx);
    return (
      `<div class="um-date-strip" role="radiogroup" aria-label="${escapeAttr(b.label ?? "选择日期")}">` +
      (b.days ?? [])
        .map(
          (d) =>
            `<label class="um-date-strip__day${d.dot ? " um-date-strip__day--marked" : ""}">` +
            `<input class="um-date-strip__input" type="radio" name="${name}" value="${escapeAttr(String(d.n ?? ""))}"${d.active ? " checked" : ""}>` +
            `<span class="um-date-strip__label">${esc(d.label ?? "")}</span>` +
            `<span class="um-date-strip__number">${esc(String(d.n ?? ""))}</span>` +
            `<span class="um-date-strip__dot"></span>` +
            `</label>`,
        )
        .join("") +
      `</div>`
    );
  },

  // The slider is the library's: a real range input the reader can drag. The
  // two ends under it are the pack's own — they are the figures the track
  // runs between, and the library ships no numbers.
  slider: (b) => {
    const pct = Math.max(0, Math.min(100, Number(b.pct) || 0));
    const ends = [b.min, b.max].filter(Boolean).join(" 至 ");
    return (
      `<div class="slider">` +
      `<input class="um-slider" type="range" min="0" max="100" step="1" value="${pct}"` +
      (ends ? ` aria-label="${escapeAttr(ends)}"` : "") +
      `>` +
      `<div class="sl-ends"><span>${esc(b.min ?? "")}</span><span>${esc(b.max ?? "")}</span></div>` +
      `</div>`
    );
  },

  // The ring is the library's progress in its circle form: the library draws
  // the band and the sweep, and the number in the middle of it and the word
  // under it are the pack's own — the library ships no numbers.
  scoreRing: (b) => {
    const pct = Math.max(0, Math.min(100, Number(b.pct) || 0));
    const label = b.label ?? "";
    return (
      `<div class="score-ring">` +
      `<div class="um-progress um-progress--circle" style="--um-progress-value:${pct}" role="progressbar" ` +
      `aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"` +
      (label ? ` aria-label="${escapeAttr(label)}"` : "") +
      `>` +
      `<div class="um-progress__track"><div class="um-progress__bar"></div></div>` +
      `</div><span class="score-ring-body">` +
      `<span class="sr-num">${esc(b.value ?? "")}</span>` +
      `<span class="sr-label">${esc(label)}</span></span></div>`
    );
  },

  // The foot of a page is the library's footer: the panel, the rule above it
  // and the three places the words go. The brand, the links and the small
  // print are the pack's own, because the library ships no words. The links
  // are real links now — the pack's were spans that only looked like one.
  footer: (b) =>
    `<footer class="um-footer">` +
    `<div class="um-footer__brand">${icon("layers")}${esc(b.brand ?? "")}</div>` +
    `<nav class="um-footer__links">${(b.links ?? [])
      .map((l) => `<a href="#">${esc(l)}</a>`)
      .join("")}</nav>` +
    (b.copy ? `<div class="um-footer__copy">${esc(b.copy)}</div>` : "") +
    `</footer>`,
};

/* -------------------------------------------------------------- render */

/**
 * Render a list of block descriptors to HTML.
 *
 * `ctx` is the screen being rendered: the counters the ids come from live in
 * it, so two controls in one screen never share an id and the same screen
 * builds to the same file every time.
 *
 * @param {Array<object>} blocks
 * @param {{n: number}} [ctx]
 */
export function renderBlocks(blocks, ctx = { n: 0 }) {
  return (blocks ?? [])
    .map((b) => {
      const fn = BLOCKS[b.type];
      if (!fn) {
        throw new Error(`unknown block type "${b.type}"`);
      }
      return fn(b, ctx);
    })
    .join("\n");
}

export const BLOCK_TYPES = Object.keys(BLOCKS);
