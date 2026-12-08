# CSS Variable Mapping Convention

Status: v1.1 (sectioned specimen + app layer). Reference:
`UI-Moods-前置规划-v0.2.html` §6.2/§6.4 and Cursor review R01 (M1/M4).

## 1. Algorithm

Tokens path → CSS custom property:

```
--mood- + <group> + "-" + <field in kebab-case>
```

camelCase fields are converted to kebab-case (one `-` per uppercase letter).

| tokens path | CSS custom property |
| --- | --- |
| `colors.textStrong` | `--mood-colors-text-strong` |
| `effects.backdropFilter` | `--mood-effects-backdrop-filter` |
| `typography.bodySize` | `--mood-typography-body-size` |
| `radii.card` | `--mood-radii-card` |
| `spacing.section` | `--mood-spacing-section` |
| `shadows.card` | `--mood-shadows-card` |

## 2. Mapped groups

`colors`, `typography` (`family` / `displaySize` / `titleSize` / `bodySize` /
`labelSize`), `radii`, `borders`, `effects`, `shadows`, `spacing`, `motion`.

## 3. Exception list — token fields NOT injected into CSS

`build-specimen` skips these; agents still consume them from `tokens.json`.

| tokens path | Reason |
| --- | --- |
| `id`, `version` | metadata, not visual |
| `meta.*` | metadata (name/keywords/fonts are used for hero text, not CSS vars) |
| `typography.weights` | specimens hardcode weights; agents read weights from tokens |
| `effects.panelOpacity` | semantic "panel fill opacity" — compose it into `background-color` alpha (rgba), **never** the CSS `opacity` property (it would fade children, breaking frosted-glass panels) |

`components.*` is **no longer** an exception: since v1.1 the semantic layer is
injected as `--mood-components-*` (see §3.1).

## 3.0 Derived variables — declared by nobody

Some variables are not in `tokens.json` at all, because they are **derived**
rather than declared. There are nine today:

| variable | what it is |
| --- | --- |
| `--mood-colors-text-secondary` | the mood's own muted colour, moved toward its text colour until it reads as text |
| `--mood-colors-accent-text` | the accent, moved toward the text colour until it reads as text |
| `--mood-colors-ok-text` | the ok colour, as text |
| `--mood-colors-warn-text` | the warn colour, as text |
| `--mood-colors-danger-text` | the danger colour, as text |
| `--mood-colors-text-disabled` | the label of a disabled control — faded toward the control's own fill as far as 2:1 allows |
| `--mood-colors-focus` | the accent, moved toward the text colour until a focus ring reads as a graphic (3:1) |
| `--mood-colors-surface-flat` | the surface, flattened over the page — the same colour, in one layer |
| `--mood-colors-panel-flat` | the panel, flattened over the page — the same colour, in one layer |

A mood owns a muted colour chosen for looks, and in twenty of the thirty-two
moods that colour is below 4.5:1 as text — it is a tint, not a reading
colour. The component layer already solved this in its own role
(`text-secondary`): it moves the muted colour toward the text colour just far
enough to read, and it leaves the mood alone. The app packs and the specimens
draw the mood's own tokens, so they need the same move under the same rule,
and they get it at build time.

The status colours are the same case: a brand colour is a **fill**. The accent
of the brutal mood is a bright yellow — readable as a badge, unreadable as a
price — and the accent of the sakura mood is a soft rose that disappears
entirely as text on the social app's cards. The component layer has
`color-*-text` roles for this; the mood layer has the same four, derived by
the same rule.

The label of a disabled control is the same case, one step further. A disabled
control is not dimmed with `opacity`: opacity is not a colour, so nothing about
it can be measured, and a label dropped to 40% falls under the floor in one
mood and over it in the next — the specimen's disabled button read 1.88:1 in
aurora before the probe could see the opacity at all. The component layer has
the role (`text-disabled`); the mood layer has the same one, derived by the
same rule: the secondary text colour faded toward the control's own fill as
far as 2:1 allows, and moved *away* from it when fading cannot make it read at
all. The surfaces it holds on are the control's fill and the page — a disabled
button sits on the fill, a disabled tab on the page.

### What the colour is measured against

The rule is the one the component layer uses, down to the margin: the colour
clears 4.5:1 on every surface it can land on, with 0.05 of headroom, because a
colour derived to sit exactly on the line lands a hundredth under it once the
browser has composited the stack itself.

"The surfaces it can land on" is the part that is easy to get wrong. A
translucent fill over the page is a colour no token names; a second
translucent fill over *that* is another one. The frosted moods — glass, neon,
vaporwave, aurora — are the only ones where this shows, and there the stack
under a card was three layers deep, in a lightness range so wide that no
single colour can serve it: a caption that clears 4.5:1 on both the page and
the third layer is white, and a caption brighter than the body text is not a
caption.

So the templates keep the stack at **two** layers, and the derived colour is
measured against every stack of one and two layers over the page — the page,
the panel, the surface, and the three composites of a panel and a surface over
each other. Two layers is what the templates produce once the section
container paints a *flattened* surface: `--mood-colors-surface-flat` is the
surface the reader sees, in one layer, and the stack stops there. It is the
component layer's `surface-panel` role, brought to the mood layer — the
library paints the flattened colour for the same reason.

### A card that holds a word paints one layer

Flattening is also what keeps a word readable where a **decoration** is
painted underneath it. The hero's accent glow is a radial gradient over the
visual, and the frosted card, the chips beside it and the player's bar are
translucent fills over that gradient — so a secondary word on them was
standing on the *glow*, not on the card. Nineteen of those words could not be
read: the glass card's title in aurora read 1.18:1 against the glow behind
it, the chips 3.59:1, the player's time 3.37:1.

A card that holds a word therefore paints the **flattened** colour of its own
surface — `--mood-colors-surface-flat` for the frosted card,
`--mood-colors-panel-flat` for the chips and the player's bar — in one layer.
The glow cannot come through, and the word stands on the card again.

The alternative was measured, not argued about: fourteen repairs were run
through the specimen probe on all thirty-two moods, and only this one reaches
zero failures. Quieting the glow leaves fifteen to eighteen failures; moving
it leaves thirty-three; painting the card in its *own* flattened colour
leaves none. Leaving the card partly translucent is worse than leaving it
alone — at fifteen per cent the glow still puts the caption under the line.

The cost is one thing, and it is the thing the glass moods are named for: the
glow no longer shows through the card. It still shows around it.

The four moods whose surfaces are translucent pay for this: their secondary
text moves a few steps lighter than the mood's own muted colour, because the
card it lands on is lighter than the page. That is the price of reading, and
it is smaller than the alternative: the alternative was a caption brighter
than the body text.

### A fill takes its own on-colour; a border is not text

Two rules govern how the templates use these variables, and they are the same
two the component layer follows:

- **Text painted on a solid fill** reads with that fill's own on-colour:
  `on-accent-solid`, `on-ok-solid`, `on-warn-solid`, `on-danger-solid`. These
  are declared by every mood and measured to clear 4.5:1 on the fill they
  belong to. `on-accent` is the foreground for a *soft* accent tint and is not
  a substitute.
- **A border that belongs to an element with that same solid fill** is the
  fill's edge, not a separate graphic, so it takes the raw fill colour. A
  border that stands on its own, on a surface, is a graphic and keeps the
  readable state colour.

Nothing is declared twice: `colors.muted` and the status colours stay exactly
as the mood wrote them, and the derived variables are what the specimens and
the app packs draw their text with. A **fill** still takes the raw colour —
the background of a badge is the accent, not the accent-as-text.

Both layers are measured by the probes: `audit-render moods` for the
specimens, `audit-render apps` for the app packs.

## 3.1 Component semantic layer (v1.1)

`tokens.components` is the agent-facing layer: it names the *states* a product
needs (badge, alert) and the values each state is painted with. It maps to one
custom property per leaf:

```
--mood-components-<component>-<state>-<slot>
```

| tokens path | CSS custom property |
| --- | --- |
| `components.badge.ok.bg` | `--mood-components-badge-ok-bg` |
| `components.badge.ok.fg` | `--mood-components-badge-ok-fg` |
| `components.badge.ok.border` | `--mood-components-badge-ok-border` |
| `components.badge.ok.radius` | `--mood-components-badge-ok-radius` |
| `components.alert.warn.bg` | `--mood-components-alert-warn-bg` |

The values stay **references**, not literals: `components.badge.ok.bg` is
`{colors.ok}`, so the emitted property is
`--mood-components-badge-ok-bg: var(--mood-colors-ok)`. Colours remain owned by
`colors`; the component layer only names them. `buildCssVars` in
`tools/lib/mapping.mjs` emits the block, and both `build-specimen` and
`build-apps` use it, so the two layers cannot drift.

**States.** `badge` and `alert` each declare five states: `neutral`,
`accent`, `ok`, `warn`, `danger`. The class vocabulary follows the same names
— `.badge` (neutral), `.badge.accent`, `.badge.ok`, `.badge.warn`,
`.badge.danger`, and the matching `.alert.*` in the specimen / `.notice.*` in
the app layer. `.badge.live` is kept as an alias of `.badge.accent` so markup
copied from an earlier specimen still paints the same chip.

**The app packs do not paint it any more.** Their chips are the component
layer's `um-badge` — the filled member of the chip family — and that badge
reads `--um-color-primary`, `--um-color-success`, `--um-color-warning` and
`--um-color-danger`, which the theme files derive from the very same mood
colours (`colors.accent`, `colors.ok`, `colors.warn`, `colors.danger`) and
their solid on-colours. The two layers therefore agree on every mood: the
audit in `tools/` compares them role by role and finds them equal in 32 of 32.
What is left of `--mood-components-badge-*` is the specimens' own layer, and
the app packs keep declaring it because the mood declares it.

**Foreground derivation.** A solid state fill needs a foreground that is
readable on it, and a mood's own palette may not contain one — a light amber
`warn` with a white `onAccent` is unreadable. `tools/lib/state-colors.mjs`
derives one per state and stores it as a colour token:

| token | foreground for |
| --- | --- |
| `colors.onAccentSolid` | the `accent` fill |
| `colors.onOkSolid` | the `ok` fill |
| `colors.onWarnSolid` | the `warn` fill |
| `colors.onDangerSolid` | the `danger` fill |

The derivation is mechanical: take the mood's opaque palette as candidates,
keep the best contrast against the fill, and if that still misses the bar,
move it toward black or white until it passes. It aims at **4.6:1** while the
contract requires **4.5:1**, so the shipped pairs keep a margin — with one
exception that is a hard mathematical limit, not a defect: `forest`'s `danger`
(`#b05f47`, relative luminance 0.179) cannot reach 4.6 on *any* foreground,
because pure black gives 4.574 and pure white 4.591. Its shipped pair sits at
4.591, the ceiling of that fill.

`validate` enforces the contract: every state must exist, its references must
resolve, and its foreground must reach 4.5:1 against its fill.

`validate` also checks the **rendered** artifact — it resolves the generated
CSS the way a browser does (merged selector lists, `border` shorthand vs
`border-color`, later rule wins) and requires that each state is painted by
its own variables. A template that binds `.badge.warn` to the accent
variables would otherwise ship unnoticed: the tokens stay valid, the contrast
assertions stay green, and the page paints the wrong state. See
`tools/lib/render-check.mjs`.

## 3.2 Component layer — `--um-*` (v1.1)

The component library has its own vocabulary, and it is deliberately separate
from the mood's. The component CSS reads `var(--um-*)` and never
`var(--mood-*)`; a theme file translates one into the other.

The contract lives in **`tokens/roles.json`**:

| Key | What it holds |
| --- | --- |
| `roles` | 102 roles: how to read them from the mood (`from`), how to derive them (`derive`), what operation produces them (`op`), and what each one is for (`doc`) |
| `pairs` | 77 contrast guarantees, each a foreground role, a background role and a minimum ratio |
| `componentConstants` | the 12 shape and layout constants the component layer declares itself |
| `optional` | roles a mood may leave out (`glow`, `backdrop`) |

### How a role is derived

| Op | Meaning |
| --- | --- |
| `from` | take the mood's value directly (`colors.textStrong` → `text-primary`) |
| `derive` | a fixed blend: `mix(base, bg-page, N/10)` for `soft-N`, `mix(base, text-primary, 0.2)` for `strong` |
| `contrast` | move the base toward `toward` **just far enough** to reach `target` against `against`. `against` may name several surfaces, and the result has to satisfy all of them |
| `fade` | the faintest a role may get while still reading: fade toward the surface, or — if fading cannot work — move away from it |
| `flatten` | composite a stack of translucent layers into the one opaque colour they actually paint |
| `on` | a foreground that reads on a fill, derived from the theme's own text colours |
| `weaken` | reduce a shadow's alpha, leaving its geometry alone |
| `veil` | the curtain behind a floating layer: the base colour scaled down by `factor` and written out with an `alpha`, so it can be painted *over* the page instead of replacing it |

Two details are worth stating outright, because both were found by measuring
rather than by reading:

- **The blend direction can be reversed.** A bright brand colour on a dark
  page has to get *darker* to read, and the only darker direction is away from
  the text colour. `contrast` therefore searches both directions and keeps the
  smaller move.
- **The test runs on the quantised colour.** A blend that measures 4.503 in
  floating point can come out as 4.496 once rounded to an 8-bit hex — and the
  hex is what the browser paints. Nine roles sat exactly on that knife edge
  before the check was moved.

### The shape vocabulary

Five roles carry the corner radii, and they are mapped by **what the thing
is** — the mood's own vocabulary, not a new one:

| Role | The mood's own | Who takes it |
| --- | --- | --- |
| `--um-radius-small` | `radii.input` | inputs, chips |
| `--um-radius-button` | `radii.button` | buttons |
| `--um-radius-base` | `radii.block` | panels, menus, dropdowns, alerts |
| `--um-radius-large` | `radii.card` | cards, dialogs |
| `--um-radius-round` | `radii.badge` | badges, tags, the round button |

The order matters, and it is the mood's order: in all thirty-two moods
`radii.card` is at least `radii.block`, and `radii.badge` is the pill. So
the ladder the library walks — small, button, base, large, round — never
goes backwards.

Two of the five were wrong when this table was written, and the way they were
wrong is the reason the table exists:

- `radius-base` was reading `radii.card` and `radius-large` was reading
  `radii.block`. The role named "large" was therefore **never larger** than
  the one named "base" — in 32 of 32 moods — and the library's card was drawn
  with a *smaller* radius than the library's own dropdown. The moods' own
  specimens and the app packs draw their cards with `radii.card`; the
  component layer did not agree with them.
- `radii.button` had **no consumer at all**. Nine of the thirty-two moods
  draw their buttons as pills — the README has called clay "pill buttons"
  since the first release — and the library was drawing them all with the
  same rounded rectangle.

### The curtain, and the modal that stands on it

A modal wants a curtain between it and the page. The library paints no mask
of its own — a `<dialog>` opened with `showModal()` is in the top layer, and the
browser paints a backdrop behind it — so the curtain is that backdrop, dressed
in the `bg-scrim` role.

The curtain is the one role that has to carry an **alpha**, because it is
painted over the page rather than replacing it, and the only way to get an
alpha out of the colour engine is to write the value out with one. That is
what the `veil` op is for:

```json
"bg-scrim": { "op": "veil", "base": "bg-page", "factor": 0, "alpha": 0.55 }
```

`factor` is how much of the base colour the curtain keeps: 0 is a neutral
black veil, and a factor above 0 keeps the mood’s own hue by scaling the
page colour down. **The shipped value is 0**, and that is a decision rather
than an omission:

- A curtain that never changes is the largest patch of the interface that does
  not belong to the mood — it is the biggest area on screen when a modal is
  open.
- But a *tinted* curtain either needs a value per mood (32 hand-picked ones:
  brutal wants pure black, clay wants a warm brown, aurora wants a deep
  teal, and no single rule produces all three) or it needs a formula — and
  the formula’s hue shift lands at 4–9 of 255. **Invisible.** A mechanism
  nobody can see is not worth its price.
- Measured at equal dimming, a neutral veil separates the modal *better* than
  a tinted one: the tinted veil is lighter at the same alpha, so the modal
  against it lands at 3.39:1 where the neutral one reaches 3.56:1.

Element Plus ships the same three neutral weights (0.5, 0.7 and 0.8 of
black) for the same reason. The weight here is 0.55: at 0.45 several light
moods leave the modal under 3:1, and at 0.65 the page is dimmed harder than
it has to be.

### A modal stands on the curtain, so its surface is opaque

The curtain changed what a floating surface sits on, and the instrument found
the collision: **luxury’s floating surface is `transparent`** — on purpose,
and everywhere: its cards, its nav and its table rows all paint nothing and
let the border do the work. A transparent panel over a dimmed page is a panel
whose copy sits on the dim, and luxury’s body copy fell from 12.1:1 to
**2.7:1**.

The fix is not to change the mood — its transparent surface reaches through the
whole specimen, and that is its character. The fix is that a modal’s
surface is not a floating surface: it is the floating surface **flattened onto
the page**, which is opaque by construction.

```json
"bg-modal": { "op": "flatten", "stack": ["bg-overlay", "bg-page"] }
```

On the page the two are the same colour, so nothing moves. Over the curtain
only the flat one holds, and luxury’s copy is back at 13.1:1. Element Plus
and Arco do the same thing — their overlay surfaces are opaque.

### The tenth instrument: the curtain

`tools/audit-scrim.mjs` measures all of this: the modal against the dim, the
copy on the modal, and how much the page was dimmed at all. The gate is
narrow on purpose — a light mood’s modal has to separate from the dim, and
every mood’s copy has to stay readable. A dark mood’s modal is a glass panel
on a page that is already black: the curtain cannot help there, and
pretending otherwise would be a gate failing for a reason the curtain is not
responsible for. `validate` runs the same check.

### The effective surface

A translucent fill over a translucent container is a colour that **neither
token names**: the fill says "8% white", the container says "4% white", and
the text on both is sitting on something neither of them describes. Measured
against the fill alone, a disabled label in the frosted themes is at 1.56:1.

Two roles exist to name that surface:

- `surface-control` — `fill-base` over `bg-container` over `bg-page`
- `surface-input` — `fill-blank` over `bg-container` over `bg-page`

Both are flattened to one opaque colour, and the muted roles are derived
against them.

### The theme's scope, and why it has two selectors

Each theme file declares its variables under three selectors:

```css
:root,
:root[data-um-theme="anime"],
[data-um-theme="anime"] { … }
```

The three do three different jobs.

- `:root` is the **fallback**: a page that links exactly one theme file and
  names nothing still gets that mood.
- `:root[data-um-theme="anime"]` is the **document scope**, and it is one
  step more specific than `:root` on purpose. That single step is what lets
  several theme files sit on one page: the file whose id matches the
  attribute wins the cascade outright, whatever order the files were linked
  in, and the `:root` part of the other thirty-one cannot take it back.
- `[data-um-theme="anime"]` is the **subtree scope**: an element that claims
  a mood gets that mood's variables, and its own declarations beat the ones
  it would otherwise inherit.

The old version wrote `:root, [data-um-theme="anime"]` — one rule, both
selectors at the same specificity. It worked for one theme per page and
**could not** work for several: every theme file claimed `:root` equally, so
the last file linked won and no attribute could override it. Runtime
switching was therefore impossible without swapping a stylesheet, which costs
a network request.

With the scope one step more specific, `themes/all.css` can carry all 32
moods at once, and switching is an attribute write: a median of 1.4 ms over
96 switches, with no request at all.

### An optional role is still declared

`glow` and `backdrop` are optional — a mood may have no glow. But the theme
file still writes them, with the value the contract declares for an absent
optional role (`none`). A role that is simply missing from a declaration list
is a role that inherits from whichever theme file was linked after it, so a
mood with no glow would end up wearing another mood's glow. The symptom
appears only in the combined sheet and never in the single-file case, which
is exactly the kind of bug a screenshot of one theme cannot catch.

### Why `soft-N` and not `light-N`

Element Plus writes `light-3` as `mix(white, primary, 30%)`, which only holds
for a light theme. On a dark mood a hover state would end up lighter than the
page it sits on. Here `soft-N` is `mix(base, bg-page, N/10)` — it always
recedes toward the page — and `strong` is `mix(base, text-primary, 0.2)`, so it
deepens on a light theme and brightens on a dark one. One formula, 32 moods.

### The component layer's own allowlist

The component CSS is allowed `px` only for layout mechanics, and each value
has to be listed in **`schemas/component-allowlist.json`** with a reason:

| Value | Why |
| --- | --- |
| `1px` | the visually-hidden input that carries a control's checked state |
| `2px` | the spinner and thumb border width, the switch thumb's offset, the focus ring's width |
| `4px` | the tick mark's width |
| `5px` | the select chevron's background size |
| `6px` | the badge dot's diameter |
| `8px` | the tick mark's height |
| `-2px` | nudges the tick mark so it sits centred in its box |

Everything else — colour, radius, font size, spacing — is `var(--um-*)`.

### A component's own variable

A component may hold one value of its own, namespaced under the component's
id: `--um-button-label` holds the button's label colour, derived from a theme
role. The check in `tools/lib/component-check.mjs` allows such a variable only
when it is **declared in the component layer** (so a typo is still a typo) and
**namespaced under a real component id** (so it can never shadow a theme role
such as `--um-color-primary`).

It exists because of a measured defect. The loading spinner used to name the
brand colour directly, so a success button drew its spinner in the primary's
on-colour — 15 of 192 theme-and-variant combinations fell below 3:1, and the
worst was 1.28:1, which is a spinner you cannot see. The label colour now lives
in one variable that both the label and the spinner read, so the spinner is
exactly as legible as the label it replaced. Measured across all 32 moods: the
label's floor is 4.50:1 and the spinner's is 4.60:1.

### A role is only guaranteed on the surfaces it is contracted against

`text-placeholder` is the muted colour faded toward the input's own surface,
and it was contracted to clear 2.5:1 against `surface-input`, `bg-overlay` and
`bg-page`. The empty state paints its glyph on `fill-light` instead, and that
surface was in nobody's contract — so in four moods the placeholder landed at
2.31:1 to 2.48:1 on a surface the library actually uses.

The fix was not to move the glyph. It was to widen the contract: the role now
names every surface the component layer paints it on, `bg-container`,
`fill-light` and `fill-lighter` among them, and three new pairs hold it there.
The general rule this follows: **if the component layer uses a surface, the
contract has to know that surface.**

### A translucent surface is painted once

Knowing the surface is only half of it. A surface that is painted twice is a
colour no role names, and a guarantee made against one of the two layers is a
guarantee about a surface nobody sees.

Two components did that:

- **A table** painted `fill-blank` on the wrapper *and* on the table inside it.
  The cells sat on two translucent layers, and the empty cell's muted label
  fell to 3.20:1 in `glass`.
- **A bordered table of key and value** painted the *line* colour
  (`border-base`) as the container's background, so that the one-pixel gap
  between two cells draws the line. The cells painted `fill-blank` over it, and
  the line colour came through the cell: the label landed at 2.66:1 in
  `vaporwave` and 3.65:1 in `aurora`.

The table now paints its surface once — the wrapper owns it, and the table
inside it paints nothing. The bordered key and value table cannot do that,
because its line *is* a background; so its cell paints `surface-panel`, the
flattened colour of the fill over the page, in one opaque layer. The line stays
in the gap where it belongs, and the cell gets the colour it would have had
anyway.

Two rules follow:

1. **A translucent fill is painted once.** A frame that owns a surface paints
   it; the thing inside the frame paints nothing.
2. **A line colour never sits under a translucent cell.** A cell that has a
   line under it paints the flattened surface instead.

### What the browser painted

The contract is measured on roles. The library is rendered in a browser, and a
browser composites what is really on the page — so the pages are measured too.

`tools/probe/contrast.html` loads every component's live examples, walks the
whole document once per mood, and measures the colours the browser actually
painted: the foreground it resolved, and the background composited through
every layer between the element and the page. the current run is **61 568
measurements across 90 components and 32 moods, with zero failures**.

Four things the probe had to learn, each of them a false alarm in the first
place:

- **A colour can be written as hex.** The placeholder role is written as a hex
  in most moods. A probe that only understood `rgb()` read the role as
  missing, and held a placeholder to the bar for body text — 32 false
  failures across the empty state.
- **A panel that flies out of its parent leaves the parent's box behind.** A
  cascader's second level is positioned beside the first, so the first level's
  fill is not behind it. Counting that fill invents a stack the reader never
  sees.
- **The floor of every stack is the canvas.** The body's background propagates
  to the canvas, so it is what is behind everything — including a panel that
  has left the body's box entirely. A probe that found nothing there and
  fell back to white would measure every dark mood against a light surface.
- **A dimmed picture is not a disabled state.** A calendar day that cannot be
  picked was painted with the derived `text-disabled` colour, which the
  contract holds at 2:1 — the bar for a control the reader cannot use. But the
  probe could not tell that day was disabled, because the day carried a *class*
  and nothing else, so it held the day to the 4.5:1 of ordinary text and
  reported 64 failures across the 32 moods. The probe was right and the
  component was wrong: a class that paints a dimmed day does not tell a reader
  that the day is unavailable. The day now carries `aria-disabled="true"`, the
  way `um-link` does, and the library's own rule is that a disabled state is
  written in the markup and not only in the stylesheet.

### The audit is a command, not a ritual

The probe pages are measuring instruments, and a measuring instrument that
needs a person to open it in a browser and read the table is a check that
stops being run. `node tools/audit-render.mjs` drives the same page in a
headless browser over the DevTools protocol and prints the answer:

```
audit-render · component layer · contrast
  measurements: 22208
  failures: 0
```

The measurement is still the browser's — the page under `tools/probe/` does the
walking, and this command only reads the result the page publishes as
`window.__PROBE__`. The exit code is the verdict: 0 when the probe reported
nothing, 1 when it did, 2 when the run itself went wrong. A run that never
finished is reported as a run that never finished; it is never read as a clean
bill of health.

The same command with the word `apps` measures the app packs instead, and
reports the same 3 336 / 1 106 the in-browser run found — two independent
paths to the same number.

### The other instrument: geometry

A contrast probe cannot see a broken layout. A date grid laid out in seven
columns instead of one has colours that are perfectly readable and numbers
that lie on top of each other; the calendar component shipped exactly that
for a while, and the contrast probe reported zero failures on every one of
its sixty examples in all thirty-two moods.

`tools/probe/geometry.html` measures the boxes the browser laid out. The
current run is **141 344 measurements across 90 components and 32 moods, with
zero failures**, and it is a command in exactly the same way:

```
audit-render · component layout · geometry
  measurements: 141344
  failures: 0
```

Five things it had to learn, each of them a false alarm in the first place:

- **A dimmed picture is not the only way to be wrong.** A box that is exactly
  where it was asked to be can still hold a word that does not fit: a date
  number squeezed into a tenth of its cell keeps the box the layout gave it
  and spills the digits over its neighbour. The text's own ink box — measured
  with a range over the text node — is what shows it.
- **A rotated shape's box is bigger than the box it occupies.** A leaning
  slash turns a narrow rectangle into a wide diagonal. Comparing the
  transformed bounding box with the parent would report every decoration in
  the library as an overflow.
- **A closed disclosure's content is not in the disclosure's height.** The
  browser lays the content out and does not paint it, so its box sits below
  the box of the thing that holds it.
- **A skipped subtree is not painted either.** `content-visibility: auto`
  keeps a subtree out of the layout until it comes near the viewport, and
  its container holds a placeholder size rather than the real one. The
  content is genuinely taller than the box it sits in — that is what the
  browser is for.
- **The inside of a drawing is not a layout.** An SVG carries a coordinate
  system of its own, and the shapes in it are drawn where the drawing says
  they are: a disc over a panel is how a picture is made, and the two
  overlapping is the point of the picture. The banner's example draws a
  panel and a disc that cross, and the probe reported **128 rows** of
  "overlap" across the thirty-two moods before it was taught the difference.
  The drawing's own box is still measured, as a child of whatever holds it —
  and the report has to be able to say *which* element it was talking
  about, which on an SVG element means reading the class from the attribute:
  `className` on one of them is an `SVGAnimatedString`, and a report that
  says "[object SVGAnimatedString]" says nothing.

And one thing it learned from the library's own semantics: **a row is a
row.** Two elements marked `role="row"` whose vertical ranges overlap are
laid out beside each other, which means the container above them has the
wrong number of columns. That is the check that finds the seven-column date
grid, and it finds it even when every box in it is exactly the size it was
asked to be.

A measuring instrument that has never been shown to fail is not known to
work, so the broken layout was put back on purpose: the probe reported 384
failures on it, and 0 once it was fixed again.

The same test was run on the change that taught the probe about drawings,
because an instrument that has been taught to see less is worse than one that
was wrong: the banner's figure was pulled two hundred pixels over the words
beside it, and the probe reported **64 rows** of overlap — and the report
named the two elements it was talking about, which is the other half of the
fix. A smaller overlap — forty pixels, a seventh of the smaller box — was
**not** reported, and that is the threshold the probe has always used: a real
overlap has to cover a fifth of the smaller box, so that a hair of rounding
and a hair of a shadow do not bury the findings that matter.

### The third instrument: motion

The library moves in two ways. Some of it moves on its own — a loading ring
turns, a skeleton shimmers — and some of it moves when the reader does
something: a button changes colour, a drawer slides, a carousel advances.

The first kind was already opt-in. Every animation the library starts by
itself is written inside `prefers-reduced-motion: no-preference`, so a reader
who has asked for less motion never sees it.

The second kind was not. Thirty-four transition rules — hover fills, focus
rings, the slide of a drawer — moved for everybody. WCAG asks for
interaction-triggered motion to be switchable off, and there was no way to
switch this one off.

So the library now answers it once, in `tools/lib/motion.mjs`: when the
reader has asked for reduced motion, the durations of every element the
library paints drop to **a hundredth of a millisecond**.

Not to zero. A transition of zero length never fires `transitionend`, and a
host that waits for that event to know a panel has finished moving would wait
for ever. A hundredth of a millisecond is short enough that nothing visibly
moves and long enough that the event still comes. The rule is generated from
the manifests, so it covers every component without anyone remembering to add
it, and it is scoped to the library's own elements — a host's own motion is
left alone.

The measurement is a command, and the preference has to be emulated where the
media query reads it, which is inside the browser:

```
audit-render · the motion contract · motion
  measurements: 4489
  failures: 0
  reader asked for reduced motion: true
  elements with a declared duration: 4477
  elements that visibly move: 0
```

The baseline is the number that makes it mean something — **377 elements
visibly move** when the reader has not asked otherwise. And the instrument was
shown to fail: with the reduced-motion rule taken out, the same run reported
**368 failures** — every one of them an element moving for 0.4s, against a
reader who had asked for stillness.

### The fourth instrument: the published package

A library that is correct in the repository and broken in the tarball is a
library that is broken. The package therefore has its own check, and it does
not re-implement the resolver: it uses Node's own, resolving the package by
its own name through the `exports` field.

```
package: PASS — 220 public names resolved, 90 components and 32 moods published, Vue renders
```

That is 220 names — every component's Vue wrapper, every component's CSS
file, every mood's CSS file, and the fixed entries — each one resolved
through the public name a consumer would type, and each one checked to be
inside a directory `package.json` actually publishes. The Vue package is then
imported *through those names* and rendered with the server renderer, because
a package whose entry points resolve but whose components do not render is
still broken.

And the stylesheet is measured twice. `components/um-components.css` is the
whole sheet; `css/` is the same sheet cut into pieces — `base.css` once, then
one file per component, which is the shape Element Plus ships
(`theme-chalk/base.css` plus `theme-chalk/el-button.css`). Both are cut from
one chunk list, so they cannot drift, and the cut sheet is measured in the
browser the same way the whole sheet is:

```
audit-render · the published package · package
  measurements: 51328
  failures: 0
```

The same 61 568 measurements and the same zero failures. A host that links one
file per component gets the library the whole sheet would have given it.

### The fifth instrument: the rules the browser kept

Every instrument above asks a question about the *result*. This one asks about
the *stylesheet itself*: did the browser keep the rules the library declared?

It has to, because the browser throws a rule away without a word. A rule whose
selector it cannot parse is simply gone — the state that rule was to paint
never gets painted, and every other measurement still passes. The rating
component found this out the hard way. Its filled stars were drawn by

```css
.um-rate__item:nth-of-type(-n+var(--um-rate-filled)) .um-rate__active { opacity: 1; }
```

A custom property is substituted into a **declaration**. It is never
substituted into a selector, because a selector is read before any property
is known. So that was not a selector the browser could parse: the rule was
thrown away whole, every one of the twenty-one stars in the documentation
rendered empty, and the contrast probe, the geometry probe and the token
checks all passed — because nothing about the colours changed and nothing
about the boxes moved.

`tools/probe/validity.html` compares the rules the library *declares* with the
rules the browser *kept*:

```
audit-render · the rules the browser kept · validity
  measurements: 1166
  failures: 0
```

Two kinds of difference are not defects, and the probe knows them. The browser
writes a selector back in its own words — `:nth-child(even)` comes back as
`:nth-child(2n)` — so both sides are read the same way before they are
compared. And a selector carrying a vendor prefix is written on purpose for
whichever engine owns that prefix, so the engine that does not own it is
expected to drop it: `::-moz-range-thumb` is not a broken rule in Chrome, it
is the rule Firefox needs. A list that mixes a prefixed selector with an
ordinary one is still reported, because there the ordinary selector is lost
as well.

The instrument was shown to fail. With the broken rule put back, the same run
reported one failure and named it:

```
.um-rate__item:nth-of-type(-n+var(--um-rate-filled)) .um-rate__active
  — the browser cannot parse this selector, so it threw the whole rule away
```

### The sixth instrument: the states the reader sees

A rule can be perfectly valid and still paint nothing. It can lose a
specificity fight, be overridden by a later rule, or be aimed at a class the
markup does not carry. Nothing in the stylesheet is wrong, so no check of the
stylesheet can see it.

`tools/probe/state.html` asks the question the reader would answer: does the
selected thing look different from the unselected one? It compares a selected
control with its unselected twins — siblings of the same shape carrying no
state of their own — by the paint of the box and of everything inside it,
including its pseudo-elements, because the library draws its shapes rather
than types them. A check mark is a border and a rotation, and there is no
character anywhere near it.

```
audit-render · the states the reader sees · state
  measurements: 37
  failures: 0
```

The finding is not that one twin matches. It is that *every* twin matches: the
reader picks something and nothing on the screen changes. A rating shows why
the distinction matters — three of its five stars are filled, so the checked
star looks exactly like the two filled stars beside it, and that is right,
because what the reader sees there is a count rather than a highlight. The
rating is broken when the empty stars look like the filled ones too, and then
every twin matches.

With the broken rule put back, the probe reports six failures — one for each
group in the rating's own examples.

### The seventh instrument: the other direction

Everything above measures the library in one direction. A library that is going
into somebody else's system has to work in *their* direction too, and "works"
is not a matter of taste — it is two things that can be measured.

- The inline **start side**. A line on the leading edge of a panel, the padding
  in front of a label, the margin after an icon. These are written with
  physical properties, and a physical property does not move when the direction
  moves: `border-left` is still the left in a right-to-left reader, so the line
  that was meant to lead now trails.
- The inline **position**. An element pinned to `right: 0` stays pinned to the
  right, which in a right-to-left reader is the end of the line rather than the
  start of it.

The browser flips what it can on its own — the order of a flex row, the order
of a table's columns, the alignment of `text-align: start`. What it cannot
flip is a physical property, and every physical property in the component layer
is a rule the library writes and the reader does not get.

`tools/probe/rtl.html` renders every component's examples twice — once as the
reader reads from the left, once as the reader reads from the right — and holds
every box's two readings against each other. The measurement is a *comparison*,
not a threshold: an asymmetry that was on one side has to be on the other side
now.

```
audit-render · the other direction · rtl
  boxes read in two directions: 3713
  failures: 0
```

The first run reported **781 failures**. They were not scattered — they came from
**151 physical side properties** in the component layer, and those were four
habits:

| What the library did | How many |
| --- | --- |
| `left` / `right` where it meant the inline start / end | 52 + 25 |
| `border-left` / `border-right` where it meant the leading / trailing edge | 16 + 26 |
| `text-align: left` / `right` where it meant `start` / `end` | 15 |
| `margin-left` / `padding-left` / `padding-right` where it meant the inline start / end | 9 + 6 + 2 |

All of them are now written logically: `border-inline-start`,
`inset-inline-start`, `margin-inline-start`, `text-align: start`. The
component layer reads its sides logically, so a right-to-left reader gets the
other side.

Two things stay physical, and both are the author's contract rather than the
library's:

- A modifier class that **names** a side — `.um-drawer--left`,
  `.um-input-number--left`, `.um-tooltip--left` — means that side. A drawer
  placed "left" is placed on the left whatever the reader's direction is, and
  so are the controls inside it.
- A box that is **centred** on its target stays centred: the middle line does
  not move when the reading direction does.

A shape that points along the reading direction is a third case, and it is the
one that cannot be written logically. `border-inline-end` says which edge the
line is on, but not which way the shape points. The library therefore has one
number for it:

```css
:root { --um-mirror: 1; }
[dir="rtl"] { --um-mirror: -1; }
```

and every pointing shape turns by its own angle times that number:

```css
.um-collapse__arrow { transform: rotate(calc(45deg * var(--um-mirror))); }
```

In a left-to-right reader the result is byte-for-byte what it was before; in a
right-to-left reader the shape points the other way. The alternative — turning
the drawn result over with `scaleX(-1)` — was tried and dropped: it turns text
and anything asymmetric inside the shape, and it makes the arrow of a tooltip
point away from its target.

The chevrons were found to be **wrong in the original direction** as well. The
tree, the virtual tree, the tree select, the collapse, the cascader and the
select all drew "collapsed ▲ / expanded ▶", which is not a pair — it is two
different arrows. Element Plus draws "collapsed ▶ / expanded ▼", and so does
this library now: 45° closed, 135° open.

Two things watch for it:

- `validate` fails the build when a component stylesheet uses a physical side
  property, so the mistake is caught before it reaches a browser.
- `node tools/audit-render.mjs rtl` renders both directions and reports every
  box whose asymmetry did not travel with the direction.

Any other probe can be run in one direction as well, with `--dir`:

```
node tools/audit-render.mjs host --dir rtl
```

The direction is written into the document **before** the page's own scripts
run, and the page is reloaded so that the measurement starts from the
beginning — a layout measured before the direction changed is a layout the
reader never met. The run then asks the document which direction it was
rendered in and **fails** when the two disagree, so the option cannot report a
green run of a direction that never happened. The `rtl` probe is exempt: it
reads every box in both directions on its own.

### The eighth instrument: the keyboard

Every instrument above looks at the picture. The picture can be perfect while
the keyboard is useless.

- The contrast probe says the colours are right, and they are — on the text
  and on the shapes. It does not look at the **focus ring**, which is a shape
  like any other and has the same bar to clear.
- The geometry probe says the boxes are where the markup asked for them. It
  does not ask whether the Tab key can get to them.
- The state probe says a selected thing looks different from an unselected
  one. It does not say whether the reader with a keyboard can hear the
  difference, because a `<div role="option">` is announced as an option and
  is not in the tab order at all.

A reader who never touches a mouse would call that library unusable, and
every other instrument would say it was fine. So the library has an
instrument for the keyboard as well, and it asks three questions of every
focusable control in every component's live examples:

1. **Is it named?** A screen reader has to be able to say what it is: an
   `aria-label`, a `<label>`, a title, or its own text.
2. **Is it reachable?** The control has to be in the tab order, and a control
   that *claims* an interactive role has to be in it to keep that claim.
3. **Is it visible?** When it has the focus, something the reader can see has
   to change — and the ring has to read against whatever it sits on at 3:1,
   which is what WCAG 2.2 asks of a non-text indicator.

```
audit-render · the keyboard · keyboard
  measurements: 40992
  failures: 7475
```

There is one thing the probe cannot do by itself, and it is worth saying
plainly: **the browser only paints a `:focus-visible` ring when the reader's
last interaction was a keypress.** A probe that focuses things with a script
is asking the browser a question it will answer "no" to, and then blaming the
library for the answer. So the driver presses a real Tab key before the page
measures anything, and the page waits for that to have happened. When the
page is opened by hand and nobody pressed a key, the probe does not report a
library as broken: it falls back to the stylesheet, because a control that
no `:focus-visible` rule can reach has no ring of its own whatever the
browser feels like doing.

The first run found **7 475 failures** in four classes:

| What the probe found | How many | What it was |
| --- | --- | --- |
| `focus-contrast` | 1 331 | the ring was painted in the raw brand colour, which in fourteen moods did not read against the surface it sat on — in the brutal mood it sat at **1.28:1** |
| `focus-ua-only` | 2 144 | the library painted no ring at all, and only the browser's default showed |
| `role-unreachable` | 3 392 | two components put an interactive role on a *wrapper* while the control the reader focuses was a radio inside it |
| `no-accessible-name` | 608 | fields and scroll boxes that nothing named |

The first of those is a token-contract problem, and it is the reason the
contract has a new role.

A focus ring is a shape, so WCAG asks 3:1 of it rather than the 4.5:1 it
asks of text. But a ring lands on **more surfaces than any other shape in the
library**: the page, a container, a floating overlay, the inside of a text
field, the fill of a control. The brand colour alone is not enough — the
brutal mood's accent is a bright yellow on a light page, and a ring painted
in it is a ring nobody can see. The graphic role is not enough either: it is
contracted against the page and the container alone, which leaves it at
2.86:1 on the pastel mood's overlay.

So the ring gets a role of its own:

```json
"focus-ring": {
  "op": "contrast", "base": "color-primary", "toward": "text-primary",
  "against": ["bg-page", "bg-container", "bg-overlay", "surface-input", "surface-control",
              "fill-blank", "surface-control-blank", "surface-input-blank",
              "color-primary-soft-8", "color-success-soft-8", "color-warning-soft-8",
              "color-danger-soft-8", "color-info-soft-8"],
  "target": 3, "margin": 0.05, "mode": "atleast"
}
```

One formula, thirty-two moods, and the ring clears 3:1 on every surface it
can land on in every one of them. Two details earn their place:

- **`surface-control-blank` and `surface-input-blank`** are the *stacks*, not the
  sheets: the fill of a control over the fill of a control, and the fill of a
  field over the surface of a field. A translucent theme paints those two
  layers on top of each other, and the colour they make together is a colour
  neither token names. Without them the contract measures a surface the ring
  never actually lands on, and the glass mood's chip measured 2.99:1 against a
  ring derived to sit on 3:1.
- **`margin: 0.05`** is headroom above the bar. The browser paints a
  translucent stack with fractional channels and measures the composite that
  way, while the theme measures a rounded one — so a colour derived to sit
  exactly on the line lands a hundredth under it once the browser has done the
  compositing itself. The margin keeps the derived colour clear of the line on
  both sides.

One ring lands on a surface of its own: the segmented control's solid run
fills the picked segment with the brand colour, and a ring painted in the ring
colour would vanish into that fill — on twenty-nine of the moods the two are
the same colour, which is a ring of 1:1. On the filled segment the ring takes
the foreground the brand puts on the fill instead, and that pair is measured
at 4.6:1 or better in every one of the thirty-two moods.

The ring changes colour in the nine moods whose accent could not be seen on
every surface it lands on; in the other twenty-three it is the brand colour
the mood already had, because the brand already read.

The other three classes were defects in the library, and each one is now
measured rather than asserted:

- **The ring had to exist.** Thirteen components had no `:focus-visible` rule of
  their own — the pagination links, the carousel arrows, the menu items, the
  breadcrumb, the tab panels, the popover and dropdown triggers, the tree
  select options, and the buttons a dialog, a drawer, a page header and a
  result put in their own footers. The shared rule in `_base.css` now paints
  the ring with `--um-focus-ring`, and 59 rules across 42 stylesheets that
  still painted it in the raw brand colour were switched to the new role.
- **The role had to sit on the real control.** The virtual select's rows said
  `role="option"` while the control the reader reaches was a radio inside the
  row: the list is a radio group, and the rows are its radios. The tabs said
  `role="tab"` on a `<label>`, and a label is not in the tab order — worse,
  a tab has to say `aria-selected`, and that value cannot be written without
  JavaScript, so it would be stale the moment the reader picked another tab.
  The tabs' radios now sit inside their own labels, the bar of tabs is the
  radio group the browser actually reads, and the panels are groups.
- **Everything focusable had to be named.** The scroll boxes, the splitter
  bar, the slider, the text fields and the two time fields were nothing but a
  box to a screen reader. They carry names now, and the Vue wrappers take the
  name from an `aria-label` attribute so a host can write one in its own
  language.

The probe runs again after every one of those changes:

```
audit-render · the keyboard · keyboard
  measurements: 39744
  failures: 0
```


### The other half of the library: the app packs

The app packs are the other thing this repository renders: 14 product screen
sets, 60 screens, built from a mood's **own** tokens rather than from the
component layer's roles. They were never measured; the documentation used to
say an app pack "inherits its mood's contrast guarantees" and stop there.

`tools/probe/apps.html` loads every screen into an iframe and measures what
the browser painted. The first run reported **1 106 measurements below the
bar**, and the failures were not spread out — they were two habits, and both
were the *mood's* habit rather than the generator's:

| What the screen does | Failures | Worst |
| --- | --- | --- |
| A mood colour painted as text — `colors.muted`, `colors.accent`, `colors.ok`, `colors.danger` | 961 | 1.44 |
| A solid fill with the mood's own on-colour (`onAccent`, `onDangerSolid`, …) | 145 | 2.02 |

823 of the 961 were one token: `colors.muted`. It is below 4.5:1 as text in 20
of the 32 moods, and the app packs show it as often as the screens allow.

This was the same debt the component layer does *not* have, and the difference
is exactly what the derived roles are for: the component layer derives
`text-secondary` from the mood's muted colour and moves it toward the text
colour until it reads, and it derives `color-*-on` so that a solid fill has a
foreground that reads on it. The app layer painted with the mood's tokens as
they were, on purpose — it was the faithful picture of a mood, and a faithful
picture of a mood shows the mood's contrast.

The mood layer now draws the same picture *legibly*: the derived variables of
§3.0 carry the text, and a solid fill carries its own on-colour. The app
packs measure **3 336 measurements, 0 failures**, and the specimen pages
**45 408 measurements, 0 failures**.

### The tenth instrument: the pictures

The app packs are screens, and a screen is a picture. When the pictures were
moved onto the component layer's `image`, the claim to be checked was not "can
this be read" — the contrast probe had already answered that — but "is this the
same screen as before". The two layers have to agree on the values they share
before that question can even be asked, so that agreement was measured rather
than assumed: over all thirty-two moods, `--um-bg-container` holds exactly
`--mood-colors-panel`, `--um-border-base` holds `--mood-colors-border`,
`--um-border-width` holds `--mood-borders-width` and `--um-radius-base` holds
`--mood-radii-block`. **160 readings, 0 differ.**

The picture itself was the last thing the app packs drew by hand. It is now
the library's `image`: the frame that holds it, the shape and the rule around
it and the fill under it belong to the component, and the drawing inside them
is still the pack's own — the library ships no image assets, so every picture
is drawn from the mood's tokens by `tools/lib/artwork.mjs`. Two runs make that
work. `um-image--fluid` hands the frame its size from the place it stands in,
which is what a picture that fills a card's cover needs; `um-image--surface`
stands the frame on the container surface rather than on a recessed fill,
because a drawing that is not opaque lets the fill show through it, and what a
viewer sees under a picture is the picture's own paper. A picture that fills a
card's cover takes neither — the card's own edge is the shape, and a rule
inside it would draw a second one a pixel or two in.

`tools/app-pixels.mjs` is the instrument that answered the question. It
photographs all seventy-four app screens in one browser at one viewport, and
it compares two sets of those photographs pixel by pixel.

Seventy-two of the seventy-four screens came out of the migration **exactly as
they were** — every pixel identical. The two that did not carry a standalone
picture, and the difference is the library's box model: the frame measures
itself from the outside in, so the rule around it is drawn *inside* the height
the block asked for instead of outside it. The picture is two pixels narrower
and two pixels shorter — one pixel of rule on each side — and the box, which
used to stick out of its column by the width of that rule, no longer does.
Everything under it moved up by two pixels, and that is the whole of it.

The banner is the one picture that stayed the pack's own. It is a wash behind
the banner's copy rather than a picture in a frame — the banner's own edge is
its frame — so it is the pack's drawing, and the block says so in the
migration table.

### The ninth instrument: the specimens

The specimens are the third thing this repository renders, and the one thing
nothing was measuring: the thirty-two mood pages, the artefact every mood is
actually published as. They are built from the same section templates as the
app packs, so a defect in a section shows up in both — but the specimens are
the page a visitor lands on first, and for eighteen of the thirty-two moods
there is no app pack at all, so their text was never measured anywhere.

`tools/probe/moods.html` measures them, and it measures them with the same
module the app probe uses (`tools/probe/mood-measure.js`), so a defect that
shows up in one and not the other is a difference in the page, not in the
measuring. Its first run reported **4 402 failures**. They fell into three
shapes:

| What the page does | Failures | Worst |
| --- | --- | --- |
| Secondary text on a surface the derivation did not know about | 3 851 | 3.11 |
| A solid fill with the soft-tint on-colour instead of the solid one | 416 | 2.02 |
| A state colour painted as text on a composite | 108 | 3.03 |

All three are the mood layer's habits, and all three are now repaired: the
derivation measures every surface the templates can produce, a solid fill
carries `on-*-solid`, and a state colour carries its `-text` companion.

The probe reports the **stack** a failure was measured on — the background
colours between the text and the page, and the elements that painted them —
because a colour on its own cannot be traced back to the rule that produced
it. That is how the three-deep stacks in the frosted moods were found at all.

### Text has a bar, and a shape has a different one

The contract answers to two different questions. Text asks "can this be read?"
and the bar is 4.5:1, or 3:1 for large text. A shape asks "can this be seen?"
and WCAG puts that at 3:1.

The brand colours answer the first question well — `color-primary-on` on
`color-primary` clears 4.5:1 in every mood — and the second question badly.
Measured across all 32 moods, the raw status colours on a container:

| Role | Worst on `bg-container` | Moods below 3:1 |
| --- | --- | --- |
| `color-primary` | 1.43 | 3 of 32 |
| `color-success` | 1.63 | 7 of 32 |
| `color-warning` | 1.39 | 15 of 32 |
| `color-danger` | 2.02 | 3 of 32 |
| `color-info` | 2.45 | 4 of 32 |

A timeline node is the one place where the colour *is* the message: there is
no word beside the dot, so a dot at 1.39:1 is a status nobody can read. So the
vocabulary now has a second form of each status colour:

```
color-warning        — the fill form. A solid badge, a filled button.
color-warning-text   — the text form. Moved to clear 4.5:1 as writing.
color-warning-graphic — the shape form. Moved to clear 3:1 as a picture.
```

The graphic form is derived with the same `contrast` op the text form uses,
with `target: 3` and `against: [bg-page, bg-container]`. All ten new pairs
hold across all 32 moods, the worst of them at exactly 3.00:1.

### What the library does not promise

The boundary layer — the hairline around an input, the rule between two rows,
the tint of a hovered row — is **not** held to 3:1. Measured, `border-base`
sits at 1.00:1 on the page in the clay mood and never clears 3:1 in any of
them, and two fills in a flat palette are about 1.05:1 apart.

That is not an oversight; it is what Element Plus, Ant Design and every other
library do. A 1px border in `#dcdfe6` on white is 1.24:1, and nobody calls
those libraries inaccessible. The boundary is carried by the fill underneath
it, by the label beside it, and by the shape of the control — not by the line
alone.

What the library *does* promise is stated in the contract and enforced on
every mood:

- every text role clears its bar on every surface the component layer paints
  it on;
- every shape whose colour carries meaning on its own — the timeline node, the
  rating star — clears 3:1;
- every fill that text sits on clears 4.5:1.

So a table's header is identified by a **rule and a heavier label**, not by its
background: in the moods whose palette is nearly flat, no two fills are far
enough apart to do the job, and a header that relies on its background alone is
a header nobody can find. The header therefore takes the recessed fill, the
hovered row takes the light one, and a rule runs under the header.

### 3.3 The component manifest — one file per component

`components/<id>/manifest.json` is the only hand-written description of a
component. The schema is **`schemas/component.schema.json`**, and it is
strict: `additionalProperties` is `false` everywhere, so a key nobody
expected is an error rather than a silently ignored field.

| Key | What it holds |
| --- | --- |
| `id` `name` `nameZh` | identity; `id` is the directory name and the URL slug |
| `category` | the Element Plus category it is listed under |
| `element` | the native element it is built on — the answer to "can this be done without JavaScript?" |
| `class` | the base class, the modifier prefix and the part prefix |
| `variants` `sizes` `states` `parts` | what the component can be; each becomes a class |
| `props` `slots` `events` | the public API |
| `a11y` | the role, the keyboard behaviour and the guarantees |
| `examples` | the live examples, with their markup |

From that one file the build derives:

```
components/<id>/manifest.json
   ├── →  components/um-components.css   (assembled from the style partials)
   ├── →  site/component/<id>.html        (the documentation page)
   ├── →  types/index.d.ts                (the type declarations)
   └── →  components/index.json           (the catalogue)
```

Two rules make the agreement enforceable rather than aspirational:

- **A variant the stylesheet never paints is an error.** The build checks
  every class the manifest claims against the CSS.
- **A stylesheet that is out of date with its partials is an error.**
  `validate` reassembles the sheet and compares, so a stale
  `um-components.css` cannot ship.

The manifest is framework-neutral on purpose: a CSS generator reads the class
names, a component generator reads the variant and prop names. The same file
describes the plain-HTML library today and a Vue 3 wrapper tomorrow.

## 4. Specimen-dependent keys

The component matrix requires these keys to exist in every mood; `validate`
enforces them:

- `colors`: `bg` `panel` `surface` `text` `textStrong` `muted` `border` `accent` `ok` `warn` `danger` (+ recommended `onAccent`)
- `radii`: `block` `button` `card` `badge` `input`
- `spacing`: `section` `block` `gap`
- `shadows`: `card` `button` (schema now requires both — Cursor review M6)
- `effects.backdropFilter` (may be `none`)
- `borders`: `width` `style`
- `typography`: `family` `displaySize` `titleSize` `bodySize` `labelSize`

## 5. Allowed hardcoded literals (validate allowlist)

The allowlist lives in **`schemas/allowlist.json`** so it can be reviewed in
one place. Theme parameters (colors / radii / shadows / fonts) are **never**
allowlisted — they must resolve to `var(--mood-*)`. Only *layout mechanics* may
appear as literals.

`validate` scans the specimen **excluding** the `style#mood-tokens` block (that
block is generated from tokens and is exempt).

| Category | Allowed values | Rationale |
| --- | --- | --- |
| `font-size` | `10px` `11px` `12px` `13px` | Auxiliary text only (labels, meta, captions). Primary sizes come from `var(--mood-typography-*)`. |
| `letter-spacing` | `0.06em` `0.08em` `0.1em` `0.12em` | Labels and marks only. |
| `opacity` | `0.4` `0.45` `0.6` `0.7` `0.75` | Disabled / meta-hint states only. |
| `font-weight` | `400` `500` `600` `700` | Weights are not injected as CSS variables; these are the values `tokens.typography.weights` may declare. |
| `border-radius` | `999px` only | **Raw radii are otherwise forbidden** — a radius must resolve to `var(--mood-radii-*)`. `999px` is the pill exception. Percentages (`50%`) are not px literals and are allowed. |
| Pixel metrics | any integer `0`–`100`; plus `104, 112, 120, 128, 144, 160, 180, 200, 220, 240, 260, 280, 300, 320, 360, 400, 420, 440, 480, 520, 560, 600, 640, 680, 720, 760, 800, 860, 880, 920, 999` | Layout rhythm: box geometry, offsets, grid tracks, media sizes. |
| Color literals (outside token block) | none — must be `var(--mood-colors-*)` or keywords `transparent` `currentColor` `inherit` `none` | Hard rule. |

Pixel metric buckets (for maintainers adding to the template):

- **Control geometry**: switch track `42×24`, knob `18` at `top/left 3` / on `21`; progress `8px` + radius `999px`; chip `44px`; logo glyph `36px`; swatch `72px`; type spec column `76px`; textarea `72px`.
- **Page chrome**: hero padding `48/36`, kit padding `28/36/48`, hero `max-width 640px`, breakpoint `860px`.
- **Micro spacing**: `0 3 4 6 8 9 10 12 14 16 18 20 24 28` (margins/gaps/paddings).

Any new literal must be added here with justification before `validate` passes.

### 5.1 Section partials

The specimen is assembled from `templates/mood/sections/*.html`, injected in
filename order at the `{{sections}}` marker of the shell
(`templates/mood/specimen.html`). Each partial may carry its own `<style>`
block.

Partial rules:

- Prefix every new class with `s-` so it cannot collide with the shell's
  classes or with another partial's.
- A partial may only use `var(--mood-*)` for theme parameters — the same rule
  as the shell.
- The literal rules in §5 apply to partials exactly as they apply to the shell.
- Sections are numbered so the injection order is stable: `01-…` → `27-…`.

### 5.2 App screens

App screens are generated by `tools/build-apps.mjs` from
`templates/app/app.css` plus `tools/lib/blocks.mjs`. The same token rules
apply: no color literals outside the token block, no raw `border-radius`
literals, no `<script>`, and every visual parameter comes from the referenced
mood's tokens.

### 5.3 Code-generated artwork

The library ships **no image assets**. Every "picture" — a product shot, a
cover, a banner, a gallery thumbnail — is drawn at render time by
`tools/lib/artwork.mjs` from the mood's own tokens.

- `renderArtwork(palette, seed, opts)` draws one generated region. The seed
  selects a composition family and a deterministic pseudo-random layout, so the
  same seed always produces the same picture and different seeds produce
  different ones.
- Composition families: `mesh`, `arch`, `rings`, `bars`, `tiles`, `dots`,
  `waves`, `rays`, `steps`, `petal`, `strata`, `orbit`. Small canvases
  (under 140 units on the short side) draw only from the soft subset
  (`mesh`, `strata`, `orbit`, `waves`).
- `renderMoodThumb` and `renderAppThumb` draw a miniature UI scene for the
  gallery cards.

Two rules keep a thumbnail honest about where its content is:

1. A composition is drawn at the origin, so it must be **moved onto** the clip
   rect it belongs to (`<g transform="translate(x,y)">`). Composing it at the
   clip rect's size but not its position leaves only the composition's
   top-left corner visible — the picture looks offset up and to the left.
2. A thumbnail that fills a card must not carry a corner radius of its own.
   The card's `border-radius` already rounds the corners; a second radius
   renders at a different size and leaves a wedge of background in every
   corner. `renderAppThumb` therefore takes a `frame` option: `"device"` draws
   a rounded phone with a bezel (for a thumbnail floating on a panel),
   `"bleed"` fills the box edge to edge (for a card that owns the radius).

Two rules keep the output inside the token contract:

1. Colour is never written in the generator. The caller passes a palette whose
   values are either `var(--mood-colors-*)` references (inside a mood artifact)
   or concrete values read from `tokens.json` (in the gallery chrome, which is
   not itself a mood artifact).
2. SVG presentation attributes do not accept `var()`, so every paint goes
   through `style="fill:…"`. Opacity rides on its own attribute
   (`opacity="0.5"`, `stop-opacity="0.5"`) rather than a CSS declaration, so it
   never collides with the stylesheet opacity allowlist.

Everything in the markup is unitless — no `px` appears — so generated artwork
cannot trip the pixel allowlist. Gradient ids always begin with a non-hex
letter, so `url(#…)` can never be mistaken for a colour literal.

App screens reach the generator through the `artwork` block and the `art` /
`artSeed` props on `card`, `mediaGrid`, `carousel`, `list` and `banner`.
Specimen sections use the `{{art:seed}}` marker, replaced by `build-specimen`.
Each app pack's generated `screens/index.html` draws a cover plus one
miniature phone per screen, so the pack directory page is a gallery rather than
a bare list of links.

## 6. Extension note (v0.2.1)

- `colors.onAccent` added as a **recommended extended color key** (text/icon
  color on accent fills). The schema already permits additional color keys, so
  this is an allowed per-mood extension; specimens fall back to `surface` when
  absent.
- `effects.panelOpacity` semantic is documented above and must not be applied
  via the CSS `opacity` property.
- `effects.glow` is consumed by `.badge.accent` (`box-shadow`); moods without a
  glow simply declare no `glow` key.
- `.card-demo` and `.alert` also consume `effects.backdropFilter` (harmless
  when `none`), so frosted surfaces render consistently with `.block`.

## 7. Specimen regeneration rules (M3)

- `moods/<id>/specimen.html` is **generated output**: never hand-edit it.
  Always run `ui-moods build-specimen <id>` and commit the regenerated file.
- `build-specimen` accepts multiple ids: `ui-moods build-specimen glass night`.
- Section structure lives in `templates/mood/sections/`; the shell lives in
  `templates/mood/specimen.html`. Mood-specific DOM/CSS is out of scope; the
  matrix is the only specimen structure.
- HTML comments inside a section must **not** contain the literal
  `<style id="mood-tokens">` opening tag (it breaks `build-specimen`'s
  injection regex). Refer to it as "the `style#mood-tokens` block" instead.

## 8. Optional-token fallback convention

The template may reference optional token groups (`effects.*`, extended color
keys such as `onAccent`). Every such usage must carry a CSS fallback so moods
that omit the key still render and pass validate:

- `box-shadow: var(--mood-effects-glow, none);`
- `backdrop-filter: var(--mood-effects-backdrop-filter, none);`
- `color: var(--mood-colors-on-accent, var(--mood-colors-surface));`

**Fallback allowlist (frozen):** only these variables may use a fallback to
skip declaration — `--mood-effects-glow`, `--mood-effects-backdrop-filter`,
`--mood-colors-on-accent`. `validate` treats a fallback on these as safe even
when the token is not declared; any **other** `var(--mood-*, …)` with a
fallback is an error (it could mask a missing required token). Required
variables must be declared in `#mood-tokens` and used without fallback.

## 9. Pixel metrics — fractional values

Fractional lengths are handled by **where they appear**, not globally:

1. **In tokens** — fractional lengths are allowed (`borders.width`, shadows,
   etc.). `luxury` uses `0.5px` hairlines and `anime` uses `2.5px` outlines by
   design; the schema treats these as free strings.
2. **In specimen body CSS** — only the integer values listed in the §5 pixel
   allowlist may appear as raw literals. A fractional raw literal needs an
   explicit §5 entry; prefer `var(--mood-*)` references, which reach the
   specimen through `style#mood-tokens` (exempt from the magic-number scan).

## 10. App layer — how screens stay token-pure

An app pack declares screens as data. `tools/lib/blocks.mjs` maps each block
type to markup; `templates/app/app.css` carries the shared screen styles.

- Block renderers may only emit `var(--mood-*)` references for theme values.
  Semantic tones (`ok` / `warn` / `danger` / `accent` / `up` / `down`) are
  mapped to token colors in the stylesheet — a block never names a color.
- Icons are inline SVG paths drawn with `currentColor` (`tools/lib/icons.mjs`).
  No icon font, no CDN, no emoji as a primary glyph.
- A screen's `chrome` (`statusbar` / `navbar` / `tabbar`) is app-wide by
  default; a screen may override the navbar to get a back-arrow bar.
- `app.json` is the authoritative form. The rendered `screens/*.html` are
  generated output — never hand-edit them.
