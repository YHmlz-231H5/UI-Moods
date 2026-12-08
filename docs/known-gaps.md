# Known fidelity gaps (v1)

The single matrix template intentionally trades pixel fidelity for
consistency and agent-friendliness. Known, accepted gaps:

- **Instrument dual-font** — the gallery prototype used Space Grotesk for
  display + JetBrains Mono for controls; `tokens.typography.family` supports
  only one family in v1. The mono character is preserved; an optional
  `displayFamily` may land in v1.1 if fidelity demands it.
- **Glass decorations** — gradient light blobs and multi-layer hero ornaments
  are not part of the matrix; the frosted panel/blur semantics are.
- **Clay motion** — the "pressed clay" micro-interaction is not modeled;
  `tokens.motion` carries duration/easing for agents to apply.
- **Contrast model** — nested multi-layer translucency and backdrop gradients
  are not simulated; prefer opaque pairs in `checklist.yaml` contrast items.
- **Component state colors / derived alpha (closed in v1.1)** — in v1 the tokens
  defined core colors but no badge/alert state fills, and M3 showed agents tend
  to derive `rgba(accent, α)` variants; the `token-only` checks catch them, but
  the clean expression belonged to a semantic layer. v1.1 ships that layer:
  `components.badge` and `components.alert` each declare five states
  (`neutral` `accent` `ok` `warn` `danger`), every state is emitted as
  `--mood-components-*`, and each foreground is derived from the mood's own
  palette to reach 4.5:1 against its fill (see `docs/css-var-mapping.md`
  §3.1). Agents no longer need to invent an alpha variant.

## Per-mood template losses

The single matrix template cannot carry every gallery decoration. One line per
mood, accepted for v1:

| Mood | Known template loss (v1) |
| --- | --- |
| anime | halftone dots, sparkles, candy gradient hero |
| archive | stamp texture, dashed edge accents |
| aurora | animated gradient mesh, particle drift |
| bauhaus | primary-color block compositions, rotated geometry |
| blueprint | drafting grid backdrop, ruled lines |
| brutal | raw HTML/canvas edges, inverse-video sections |
| clay | organic blob decoration, pressed-clay motion |
| corporate | dense grid table variants, inline sparklines in KPI tiles |
| crypto | ticker tape, candlestick charts, blinking cursor |
| eco | leaf/moss texture, hand-drawn illustration |
| fashion | asymmetric editorial display composition, generous whitespace layout |
| food | food photography, steam/drip illustration |
| forest | wood grain, leaf decorations |
| gaming | animated HUD chrome, hex-grid texture |
| glass | gradient light blobs, multi-layer hero orbs |
| instrument | dual-font axis (display vs controls), tick/grid decorations |
| ios | grouped-list section insets, notch phone decoration |
| luxury | asymmetric editorial display composition, generous whitespace layout; `surface: transparent` reads as flat in the single-matrix card |
| medical | anatomical illustration, vital-sign waveform |
| monochrome | texture and depth — a greyscale palette leaves nothing for surface treatment to carry |
| neon | glow bloom animation, chromatic aberration |
| night | dual-font axis, CRT-style glow backdrop |
| nordic | photographic texture, muted illustration |
| pastel | soft-focus blobs, grain texture |
| retro | halftone printing, paper distress |
| sakura | falling-petal animation, soft-focus bokeh |
| swiss | extreme grid discipline (the matrix is looser than true Swiss) |
| travel | destination photography, map tiles |
| vaporwave | grid horizon, sun-stripe motif, chromatic wobble |
| verdant | scanlines, striped terminal progress |
| y2k | chrome bevels, glossy gradients, sparkle overlays |

Dual-font axis affects `instrument` and `night`; v1 exposes only
`typography.family` (a `displayFamily` key may land in v1.1).

---

## Specimen-layer gaps (v1.1)

The specimen is now a shell plus 28 section partials. The new structure
changes what the old "single matrix template" caveat means:

- **Every mood renders every section** — the build injects all 28 partials
  into all 32 specimens. There is no per-mood section selection, so a mood
  that has no meaningful calendar content still shows a calendar section.
  Per-mood section opt-out is not modelled.
- **Section partials are static markup** — they are hand-authored compositions
  with their own scoped CSS (`s-` prefixed class names). They are not a runtime
  component library and they do not share a block vocabulary with
  `tools/lib/blocks.mjs`; the two layers can drift.
- **One appearance per specimen** — a mood ships either a light or a dark
  appearance, never both, so a specimen cannot demonstrate the same token set
  in two contrast environments.
- **Sections are composed, not interactive** — controls are non-functional
  by contract (no `<script>`, no `onclick`). The specimen shows states, it
  does not run them.
- **The specimens are measured now** — `tools/probe/moods.html` loads all 32
  specimen pages and measures what the browser painted, with the same module
  the app probe uses: **45 408 measurements, 0 failures**. The first run
  reported 4 402, which is how the three-deep translucent stacks in the frosted
  moods were found — a caption that read on the page and vanished inside a
  card. The last nineteen were the glass card's title, the chips on the hero
  and the player's time: the accent glow comes through the translucent card and
  the secondary text that sits on it did not read. A card that holds a word now
  paints the flattened colour of its own surface, in one layer, so the glow
  cannot reach the word — the same rule the component layer already applies.
  Fourteen repairs were measured before that one was chosen; see
  [css-var-mapping.md §3.0](css-var-mapping.md). What is outside the
  measurement: the same one that is outside the app probe's, a meaningful
  *shape* in the mood layer is not held to the 3:1 bar.
- **A gradient is measured now, and it is measured where the word is** — the
  probe used to skip a word that stood on a gradient and count it as
  unmeasurable, which was 229 words on the thirty-two specimens and 640 places
  that nobody had ever measured. The gradient is evaluated the way a
  stylesheet evaluates it (premultiplied alpha, one parameter from the
  centre to the edge), and the evaluation was checked against the browser's own
  pixels: ten gradient forms, thirty thousand sampled points, no disagreement
  beyond one unit. What is still outside it: a gradient given another
  `background-size` or `background-position` is not evaluated, and the three
  model gaps below are still outside it.
- **The specimens come apart at a phone's width** — at 420 pixels all
  thirty-two of them are wider than the frame, 655 to 764 pixels depending on
  the mood, and the width is the calendar's popover: it is 635 to 744 pixels
  wide and stands where the month grid is drawn. The documentation column's
  table of contents adds up to fifty-nine pixels in twenty-eight of the
  thirty-two. The navigation does not widen the page, but it is cut off: in
  all thirty-two, the search field and two of the four links fall outside the
  frame and are clipped, so they cannot be read. What collapses is inside the
  frame: the hero's second column falls to between two and eighty-five pixels,
  and the calendar's columns to between thirty-nine and forty-seven. The page
  is a desktop page: its sections are laid out for a wide screen and nothing in
  the shell collapses them. The specimen probe therefore measures at 768
  pixels — the specimens hold together from 764 — so that what is measured is
  the design rather than the wreckage. **This is not fixed** — it is a
  decision about what the specimen is for, and the answer changes the markup.
- **Two model gaps in the mood probe** — the probe composes the colours it
  can see in the markup, and two things it cannot see are still outside it:
  - **A sibling painted over the word** — the hero's lattice sits over the
    visual's gradient and under the glass card, and the probe walks the
    ancestors, not the siblings. Where the lattice's lines cross a word, the
    probe reads the colour without them.
  - **A placeholder** is not the value: the probe measures the colour of the
    text a field holds, while the page shows the placeholder until the field
    is typed into.
- **A gradient written in the modern colour spelling is refused** — the
  browser writes a *computed* colour as `color(srgb r g b / a)`, and that is
  what `color-mix()` becomes. A gradient whose stops are written that way is
  interpolated by the browser in **Oklab**, while one whose stops are all
  legacy is interpolated in sRGB. Both models were fitted against the
  browser's own pixels: a legacy gradient matches the sRGB model to within one
  unit over thirty thousand sampled points, and a modern one misses it by
  forty-eight while the Oklab model matches it to within two. The alpha
  handling of a modern gradient is not reproduced to the same tolerance, so
  the probe **refuses** such a gradient: the words on it are counted as
  unmeasurable rather than measured wrongly. A word that cannot be read is
  said so; a word that was read wrongly would not be. Nothing in the moods
  uses the modern spelling today, so no measurement is lost — but a mood that
  reached for `color-mix()` would need this modelled first.

---

## App-layer gaps (v1.1)

The app pack layer renders real product surfaces, so its limits are different
from the specimen's:

- **Static screens** — a screen is a fixed composition, not an interactive
  state machine. There is no navigation between screens, no scroll-linked
  behaviour and no gesture handling. Screens are reference stills, which is
  what the token-only contract can honestly promise.
- **One mood per app** — an app pack binds to exactly one mood. It cannot
  show a light and a dark variant of the same product.
- **Block vocabulary, not a component API** — the 47 block types cover the
  common mobile patterns but are not a general-purpose component library.
  Patterns outside the vocabulary need a new block type in
  `tools/lib/blocks.mjs`.
- **No data realism** — figures are plausible but fictional. The screens
  demonstrate layout and hierarchy, not real backend contracts.
- **390 × 844 frame only** — one device size is rendered. The frame is fluid
  in width but the layout does not reflow for tablets or foldables.
- **Contrast is measured, not inherited** — `tools/probe/apps.html` loads all 60
  screens and measures what the browser painted. The first run reported 1 106
  spots below the bar: 961 of them a mood colour painted as text
  (`colors.muted` accounted for 823) and 145 a solid fill with the mood's own
  on-colour. The mood layer now draws its text with the derived `-text`
  companions and a solid fill with `on-*-solid`, so the screens measure
  **3 336 measurements, 0 failures**. What is still outside it: a block that
  composes two surfaces in some new way is measured only the next time the
  probe runs, and the probe measures *text* — a shape that carries meaning on
  its own in the mood layer is not held to the 3:1 bar, because there is no
  list of the mood layer's meaningful shapes to hold it to.
- **No photography — generated covers instead** — the library ships no image
  assets, so product shots, dish photos and album covers are replaced by
  abstract compositions drawn from the mood's tokens
  (`tools/lib/artwork.mjs`). They read as a consistent set of cover art, but
  they are not the subject of the product. A mood that wants real imagery
  would need an external asset pipeline, which the token-only contract
  deliberately excludes.
- **One frame size, no motion** — a screen is a static 390 × 844 composition.
  There is no carousel physics, no scroll-linked parallax and no gesture
  handling; the contract is markup without scripts.

---

## Component-layer gaps (v1.1)

The component library is new, and the honest limits are these:

- **The values a prop accepts are compared too** — the prop *names* are compared
  against Element Plus's own metadata in `docs/ep-api-parity.md`, and the values
  each prop *takes* are compared in `docs/ep-value-parity.md`: Element Plus
  writes them in the prop's own type (`'primary' | 'success'`) and this library
  writes them in the manifest's `values`, and both are published. Every value
  has a verdict: covered, renamed (the same value under this library's
  spelling — `large` is `lg`, `left` is `start`), equivalent (the same thing
  expressed somewhere else), skipped with a stated reason, or a gap. The run
  today: **168 covered, 114 renamed, 8 equivalent, 41 skipped, 0 gaps**.
- **The names, the slots and the events are compared, and none are left** — the
  same instrument that compares the prop names also compares the slots and the
  events, against the same two published sources with one rule: the metadata
  first, the declarations to fill in. Eight of Element Plus's components are
  listed in the metadata with their slots and no props at all — anchor,
  statistic and tour among them — and a component compared against an empty
  list is compared against nothing, so the declarations take over there. The
  events are the union of both sources, because the `update:modelValue` family
  the declarations write and the event table the metadata publishes are both
  things Element Plus fires. The run today: **1 584 props (455 covered, 6
  renamed, 21 equivalent, 1 102 skipped), 206 slots (171 covered, 35 skipped),
  301 events (88 covered, 1 renamed, 2 equivalent, 210 skipped) — 0 gaps on
  all three axes**.
- **90 components so far, covering all 82 Element Plus components** — the
  library started with fifteen (button, input, textarea, select, field, switch,
  checkbox, radio, slider, badge, tag, alert, card, progress, empty, divider,
  skeleton) and now covers the whole Element Plus surface: Basic, Form, Data,
  Navigation, Feedback and Others, plus the one Configuration component. The
  `input` manifest covers Input and Select; the `field` manifest covers Form
  and Form Item; and two of the manifests — `checkbox-group` and
  `radio-group` — are forms Element Plus does not list separately. **Eleven**
  manifests have no Element Plus counterpart at all: nine of them — `banner`,
  `border`, `chat`, `code`, `color`, `date-strip`, `footer`, `infinite-scroll`
  and `status-bar` — have no counterpart in Arco either, so they are the
  **library's own** and are measured against this library's own rule rather
  than against another library's API; `list` and `typography` do have an Arco
  counterpart, so they are measured against that one.
  `docs/component-parity.md` lists all 82 against what is here, and names the
  three places where the answer is not "the same as EP's".
- **Arco Design is compared too, and the surface matches** — the second
  library the brief names is compared from the other side: not whether the API
  matches, but whether the **components** do. The table in
  `schemas/arco-parity.json` maps both ways — each manifest names the Arco
  tags it covers, and each Arco component this library does not carry is
  named with its reason. The run today: **113 of Arco's 118 published tags
  covered, 5 not carried, 0 gaps**, and 22 manifests here that Arco does not
  have — nine of them the library's own (see below), and thirteen that Arco
  does not have but Element Plus does: the segmented control, the tour, the
  three virtual lists, the text and icon helpers, the panels, the message and
  the message box. The five Arco components that are not carried are a comment
  block, the overflow list, and the three parts of the drag and drop lists —
  the overflow list because the items that collapse into a more-mark are
  measured by the browser and not by a stylesheet, and the drag and drop
  parts because the reordering is the host's. The row layout behind the list
  was the one primitive this library was missing; it is here now, as `list`.
- **Nine components are the library's own** — `banner`, `border`, `chat`,
  `code`, `color`, `date-strip`, `footer`, `infinite-scroll` and `status-bar`
  have no counterpart in Element Plus and none in Arco either. They are
  public — a host may use them like any other component — but there is no
  other library's API table to hold them to, so what holds them is this
  library's own rule: the manifest and the stylesheet agree, the stylesheet
  holds no literal, every pixel comes from a theme role, and the browser
  measures the result. The membership is decided by the two parity tables and
  written down in `schemas/library-owned.json`; a gate holds it — a component
  listed as the library's own must have no counterpart in either table, and a
  component with no counterpart in either table must be listed, so a component
  cannot drift out of both comparisons and stop being measured by anything.
  `docs/library-owned.md` reads it out.
- **No JavaScript, so no composed components** — a dialog, a dropdown and a
  tooltip need behaviour that `:checked` and `:focus-within` can only partly
  provide. The library ships the parts that can be expressed in CSS and leaves
  the rest to the host.
- **The app packs have been moved onto the components, and the move is
  finished** — the table in `schemas/app-migration.json` says where each of the
  47 block types stands, and `node tools/app-migration.mjs` writes the report
  that `validate` checks against the code. The run today: **all 47 block types
  are on the component layer, all 776 of the 776 block instances**, **none left
  planned** and **none left the app pack's own**. The five that were the app
  pack's own have moved: the phone's status bar, the code block and the app's
  footer are now the library's `um-status-bar`, `um-code` and `um-footer`; the
  form is the library's `um-space` with a `block` state; and the one empty
  spacer was dropped rather than moved, because a component that draws nothing
  has no place in the library. What that cost on screen — the status bar's band
  grew by 1.8 to 6.4 pixels in fourteen app packs, because its height is now
  the theme's own — is measured pixel by pixel and written down in
  `docs/app-migration-notes.md`.
- **What is left is measured, not guessed** — `node tools/own-audit.mjs` reads
  the migration table, the app packs' own stylesheet and the sixty built
  screens, and writes `docs/migration-backlog.md`: every block still the app
  pack's own, how often it appears, which pack classes it paints, and how many
  bytes of hand-written CSS those classes carry. `validate` checks that the
  report is up to date. It says there is nothing left to migrate: **0 block
  types the app pack's own**. The 11 724 bytes that are still the app packs'
  own are the things a stylesheet should not draw for them — the bars of a
  chart, the pin of a map, the bubble of a message — because the library does
  not publish charts, maps or glyphs. Drawing those is the host's work, and
  the migration table says so for every one of them.
- **The guarantees assume a known surface** — the contract measures text
  against the page, an overlay, a container and the library's own control
  fills. A host that stacks a component inside a surface the library does not
  know about (a coloured panel, a photograph) is outside what is measured.
  `surface-control`, `surface-input`, `surface-panel` and
  `surface-table-header` name the stacks the library does know, each flattened
  to one opaque colour. The library's own derived fills (`fill-base`,
  `fill-light`, `fill-lighter`) are covered for the roles the component layer
  paints on them; a role added later has to name them too, or the contract
  has a hole in it that only shows up on one surface.
- **The rendered pages are measured, the host's page is not** — the probe
  measures what the library renders on its own documentation pages, across all
  32 moods: 61 568 measurements, zero failures. A host that puts the library
  on a surface the library does not know is outside that measurement.
- **The library does not change the host's page, and that is measured both ways**
  — a component library that is dropped into somebody else's system has one
  obligation above all the others: it changes nothing that was not asked to
  change. `node tools/audit-render.mjs host` builds a page that belongs to
  somebody else — element selectors, its own custom properties, its own
  colours — loads it twice, once with the library on top of it and once
  without, and compares every element's box, colour, type and edge:
  **77 measurements, zero failures**. `validate` holds the same promise from
  the other side, without a browser: every selector in the component layer has
  to start at one of the library's own classes, and the one rule that aims at
  the host's body — a locked loading holding the page still — is named in
  `schemas/component-allowlist.json` with its reason. What is outside it: a
  host's own stylesheet may of course paint the library's components, and the
  host's own layout is the host's to arrange.
- **The Vue layer's parts are measured empty, the host's filled ones are not**
  — every wrapper is rendered with nothing in it and the browser is asked what
  each part occupies: 90 wrappers, 102 parts allowed to stand empty, nothing
  else. The four that were not — the card's header and footer, the drawer's
  footer and the colour picker's footer — were each a strip with a rule and
  nothing under it. What is outside it: a part that is filled but whose
  content does not fit is the text's own business, and the geometry probe
  measures that.
- **The layout probe does not look inside a drawing** — the geometry probe
  measures the boxes the browser laid out: 141 344 measurements across 90
  components and 32 moods, zero failures. The inside of an SVG is not
  measured, because an SVG carries a coordinate system of its own and two
  shapes crossing in it is how a picture is drawn. The drawing's own box is
  measured, as a child of whatever holds it. What is outside it: a shape that
  is wrong *inside* the drawing — a picture cropped so that half of it is gone
  — is the picture's own business, and the library measures the frame, not the
  art.
- **Right-to-left is measured on the library's markup and on the app packs' sixty
  screens** — the probe renders every documented example twice and holds the two
  readings against each other, and it does the same for the sixty app-pack
  screens: 8 053 boxes, zero failures, none unmeasurable. What is outside it:
  the mood specimens are still written left-to-right, and the library cannot
  tell a host that a *placement* should follow the reading direction. The
  modifiers that name a side — `.um-drawer--left`, `.um-tooltip--left`,
  `.um-input-number--left` — stay physical on purpose, because the name is
  the contract.
- **The package is checked, but it is not published** — the tarball is
  correct: 220 public names resolve through the `exports` map, the Vue package
  imports through those names and renders, and the split stylesheet in `css/`
  measures the same 61 568 times with the same zero failures as the whole
  sheet. What has not happened is `npm publish`; until it does, the library is
  consumed from the repository or from a local `npm install ./path`.
- **Motion is reduced, not removed** — when a reader has asked for reduced
  motion, the library's durations drop to a hundredth of a millisecond rather
  than to zero, because a zero-length transition never fires `transitionend`.
  A host that *requires* the event to fire will see it; a host that requires
  the transition to be absent from the computed style will not. The probe
  measures the visible duration, which is the thing the reader sees.
- **Only a modal has a curtain** — the library dresses the browser's own
  `::backdrop` in the scrim role, so a dialog or a message box opened with
  `showModal()` dims the page behind it, and the modal's own surface is
  flattened onto the page so the copy inside it survives the dim. A drawer, a
  tour and a popover have no backdrop to dress: they are not native dialogs,
  and the library paints no mask of its own, so a host that wants a curtain
  behind one has to put it in the markup. The role is there for it:
  `--um-bg-scrim`.
- **A scrollbar's thumb cannot be measured everywhere** — in WebKit the thumb
  is a pseudo-element, and the probe walks real elements, so it never sees it.
  Firefox has `scrollbar-width` but no way to theme the thumb's colour. The
  `scrollbar` component therefore carries its own `--um-scrollbar-size` and
  paints what it can paint, and the thumb's contrast is not in the contract.
- **A mood's own colours are not repaired** — in 20 of the 32 moods
  `colors.muted` is below 4.5:1 as text, and `colors.border` is a hairline in
  several more. The library routes around them with derived roles; it does not
  change the mood. A mood that wants its own muted colour to be readable has
  to change the mood.
- **The theme files are static** — `themes/<id>.css` is generated once from
  `moods/<id>/tokens.json`. Changing a mood means regenerating the themes
  (`ui-moods build-themes`), not editing the CSS by hand. What a *host* does
  with a theme is not static, though: `themes/all.css` carries all 32 moods
  at once and the mood in force is one attribute on the document, so a
  runtime switch costs no request and a median of 1.4 ms. The switcher that
  owns the attribute — `themes/switcher.js`, the only JavaScript the project
  ships — is measured now: `node tools/audit-render.mjs switcher` asks it ten
  questions in a browser, **10 measurements, 0 failures**, and catches the ways
  it could be broken — the tenth of them deliberately, in a frame that loads the
  script from a blob URL, so that the catalogue is not beside it and the only
  way left to refuse a typo is the page's own stylesheets. What it still cannot
  do is know which theme files a host has actually linked: a host who links
  one mood's file and then asks for another will lose the page's variables, and
  the catalogue says the mood exists. The switcher reads the linked stylesheets
  when it has to refuse a typo, but it does not refuse a mood the catalogue
  knows — a host that swaps one file per mood in its own router owns that
  decision, and the switcher would otherwise break it.
- **The Vue 3 package exists, but it is thin** — `vue/` ships one wrapper per
  component, generated from the same manifests as the CSS, and every wrapper is
  checked against its manifest by `tools/check-vue.mjs`. It applies the
  variant and size classes, exposes the manifest's props and puts the caller's
  content in a slot; it re-implements nothing. There is no build step (the
  wrappers are render functions), no test suite and no published package, and
  a component whose behaviour needs JavaScript still needs the host to write
  it. A project that wants no framework can skip the package entirely: link
  `components/um-components.css` and `themes/all.css`, write the `um-`
  classes, and switch the mood by setting one attribute.
- **The documentation site is generated, not written** — every page comes
  from a manifest, which is what keeps it honest, but it means a component
  whose behaviour deserves prose has to put that prose in its manifest's
  `notes`. The site has no search, no version switcher and no per-component
  anchors yet.
- **Accessibility is a contract, not an audit** — the manifests state the
  native element, the role and the keyboard behaviour, and `validate` checks
  that the states exist in the stylesheet. The keyboard is measured now —
  `node tools/audit-render.mjs keyboard` asks every focusable control in every
  example whether it is named, whether the keyboard can reach it and whether
  the reader can see where they are, and
  `node tools/audit-render.mjs apps-keyboard` asks the same three questions of
  the eight hundred and sixty-three controls on the sixty app screens. The
  markup is measured too: `node tools/audit-render.mjs a11y` reads every
  component's documentation page and asks six questions of it — does a
  reference point at anything, does a name point at something the reader can
  see, is an id written down twice, is the role a role, is there a control
  inside an `aria-hidden` tree, and does a role that has to be named have a
  name — **1 204 measurements, 0 failures** over the ninety pages, and
  `apps-a11y` asks the same of the sixty screens, **457 measurements, 0
  failures**.
- **The audit is axe-core now, and the six questions were not enough** — the
  probes above ask the questions the markup can fail. axe asks several
  hundred, and it found what they could not:
  - **A chip whose label was 1.37:1** — the app packs' index cards painted the
    category chip with `var(--mood-colors-onAccent)`, a name no mood declares.
    The browser dropped the declaration at computed-value time and the word
    fell back to the colour it inherited, so the chip read as body text on the
    brand fill. `validate` had a rule for exactly this — a `var(--mood-*)` has
    to name a variable the page declares — and its pattern only read lowercase
    names, so a camelCase one slipped under it. The rule reads a name as
    `[a-zA-Z0-9-]+` now, and the app packs are checked by it too: the rule
    existed for the specimens and nobody had pointed it at the screens.
  - **Thirty-four faint words on every specimen** — the specimens faded their
    metadata with `opacity: 0.45`, which put a hex code at 3.83:1 in all
    thirty-two moods. The mood layer already has a role for supporting text
    that reads at 4.55:1; the specimens were hand-fading a colour that the
    role had already derived. The same family was in eight other places: the
    trust row, the "not included" feature lines, the calendar's days from the
    neighbouring months, the navigation's counters, the type specimen's meta
    line.
  - **The secondary-text role's contract named three surfaces, and the library
    paints it on more** — `text-secondary` was derived against the page, a
    floating overlay and a container. It is also used inside a card, inside a
    table's header and on a bordered panel, and on those surfaces it landed
    between **3.07:1 and 4.44:1** in the four frosted moods. The role's
    contract is the defect, not the components that use the role: the contract
    now names `surface-panel` and `surface-table-header` as well, and four of
    the thirty-two moods moved their muted colour — by eight to thirty-nine
    steps out of 255 — while the other twenty-eight did not move at all.
  - **The documentation site's own chrome was not on a contracted
    combination** — the sidebar's current page wore a soft brand tint with the
    brand colour as text, which is not a pair the contract covers; it measured
    2.48:1 in aurora and 1.64:1 in swiss. The code chips wore a *fill* role as
    text, which measured 2.94:1 in pastel. Both are now on contracted pairs.
  - **A scroll strip that the keyboard could not reach** — the app packs'
    carousel and kanban scroll sideways, and nothing said so to the reader.
    They are focusable now, named, and they wear a focus ring — and the mood
    layer had to grow a focus colour for it, derived under the same rule the
    component layer's own `focus-ring` role uses.
  The findings that are design rather than defect — a watermark that reads at
  4.5:1 is not a watermark, and a placeholder is a hint — are written down in
  `schemas/a11y-allowlist.json` with the reason next to the rule, and the
  audit prints how many nodes each one accounted for, so an entry that has
  stopped applying is reported as stale.
  What is still missing is a screen reader: nobody has yet run one over the
  library. axe checks the rules a machine can check; what a reader's software
  says, in what order, and how loudly, is still unmeasured.
- **The probes could not see an `opacity`** — axe could, and the repository's own
  numbers could not. An element with `opacity` below 1 is painted by the
  browser as a *group*: the element and everything under it go into a buffer,
  and the buffer is painted onto the page at that opacity. A word inside the
  group is dimmed together with the surface it stands on. Both probes read the
  element's colour and its background at full strength and divided their
  luminances, so a word faded to 40% measured as if it were whole.
  - The model now lives in `tools/probe/paint-model.js`: premultiplied alpha,
    the group composited as a whole, and the word read *inside* the group
    before the group is scaled. It is checked against the browser's own pixels
    by `node tools/paint-model-audit.mjs` — ten cases (flat, one group, two
    groups, three nested, translucent fills, translucent ink) painted by the
    browser, predicted by the probe's own chain builder, compared to the
    camera's reading. The two agree to within **1.75 of 255** on every
    channel; ten cases, zero differences.
  - What it found in the thirty-two specimens: **203 sidebar icons** dimmed to
    75% (2.9:1), **17 disabled buttons** dropped to 40% (1.88:1) and **14
    disabled tabs** (1.68:1) — 234 rows that the probe had been calling fine.
    The icon takes the item's colour now; the disabled label takes the mood
    layer's new `--mood-colors-text-disabled` role, the same rule the
    component layer's own `text-disabled` role follows, and the fill takes the
    flattened surface.
  - What it found in the library: a disabled rate's stars, dimmed to 45% by
    the item that carries them, sat at 2.19:1 — and the probe's exemption for
    disabled controls covered the text and not the shapes. A disabled control
    is exempt from the contrast rules for the same reason either way, so the
    shapes now hold the same bar of their own (2:1) that the text does.

- **The probes could not see a sibling either** — and this one was hiding a
  design decision in the app packs. Every contrast probe in this repository
  reads the cascade: it walks an element's ancestors, collects their fills and
  their opacities, and divides the text's colour by the surface it lands on.
  That is right for every surface the library paints itself, and blind to a
  picture drawn over the panel — an absolutely positioned sibling is not in the
  ancestor chain, so the model never sees it.
  `node tools/pixel-contrast-audit.mjs` photographs every page twice, once as
  it is and once with every word made transparent; the difference between the
  two pictures is the ink, and the pixels around the ink are the surface the
  words really stand on.
  - What it found in the app packs: the **banner**. A generated picture filled
    the banner, the words stood on it, and sixty percent of the brand fill was
    washed over the picture on top — which lifts the fill away from the colour
    the words were contracted against. They read at **2.73:1** where the fill's
    own contract promised 7:1, in four of the thirteen banners that carry a
    picture. A picture cannot stay under the words and keep the contract: a
    decoration painted over a fill changes that fill, and the only contrast a
    component layer can promise is one it promises on a surface it knows. The
    three ways that keep the promise were drawn side by side, in the real
    moods, in `reports/banner-options.html`, and the one that was chosen puts
    the picture **beside** the words rather than under them: the picture has
    its own frame and its own surface, and the words never see it. The banner
    is the library's now — `um-banner`, with the picture the library's image —
    and the call to action is a real button instead of a span that only looked
    like one. The words read at 5.85:1 to 9.27:1 in the four moods that were
    measured, and the fill's contract holds in all thirty-two.
  - What it found in the app packs: the **map's own mark**, an SVG with no size
    of its own, which filled the map it sat in — 356 pixels square, wider than
    the map is tall — and lay over the label in the label's own colour, so
    where the two crossed, the words were gone. The mark is 72 pixels now.
  - What it found in the site: the **tour page's code sample**. The card the
    walkthrough hangs below its target leaves the box it was drawn in and lands
    on the sample underneath it; the sample's text stood on the card at
    **1.18:1** and could not be read at all. The box is given the room to hold
    the card now (`.example__demo--hang`), and the sample reads at 6.12:1.
  - What it found in the **luxury** specimen: a caption that sat **4.42:1**
    where it stood. The mood paints a soft `0 18px 50px rgba(20,20,15,0.06)`
    under every card, and the shoulder of that shadow lands on the page beside
    the card — so the caption was not standing on the page colour but on the
    page colour with the shadow's shoulder over it, one and a half per cent
    darker. The mood layer's secondary colour now carries a fifth above the
    bar, which is what the mood's own shadow costs.
  - And what it got wrong at first: the instrument read the **worst single
    pixel** beside the words as the surface, so a caption on a dark card came
    out at **4.34:1** — because twelve pixels of the glow leaking out of the
    pill beside it were taken for the card's colour, and the caption's own
    antialiasing was counted as surface too. A surface is what the word mostly
    stands on: the pixels around the ink are now gathered into groups of
    near-identical colour, a group counts as a surface when it holds a real
    share of them, and a pixel that differs at all between the two
    photographs is the word, not what is under it. On the card's own colour
    the caption reads **4.55:1**.
