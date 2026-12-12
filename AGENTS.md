# AGENTS.md — How AI agents should consume UI Moods

UI Moods is a **Style Specimen Registry**: a library of named UI styles
("moods"). Each mood is defined by design tokens (`tokens.json`), a
human-facing specimen page (`specimen.html`), a short semantic description
(`prompt.md`), and an acceptance checklist (`checklist.yaml`).

It also ships **app packs** (`apps/`): real mobile product interfaces for a
dozen industries, described as data and rendered against a mood's tokens.

And it ships a **component library** (`components/` + `themes/`): the common
parts — button, input, badge, card — as plain CSS classes, with the mood
chosen by which theme file is linked.

## When a task references a mood

A task may contain `style: mood/<id>@<version>` (for example
`style: mood/glass@1.0.0`). Resolve it as follows:

1. **Parse** the reference: `mood/<id>@<version>` maps to the filesystem path
   `moods/<id>/`.
2. **Load** that mood's `prompt.md`, `tokens.json` and `checklist.yaml` — or
   the equivalent single-file prompt package produced by
   `ui-moods bundle <id>`.
3. **Visual channel (optional)**: if you support vision, you may also read a
   relevant fragment of `specimen.html`. The library ships **no image assets** —
   every picture in it is inline SVG generated from the tokens — so there is no
   `preview.png` to read.

## When a task references an app pack

A task may contain `style: app/<id>@<version>`. Resolve it as:

1. **Parse** the reference: `app/<id>@<version>` maps to `apps/<id>/`.
2. **Load** `apps/<id>/app.json` — the screen definitions — and the mood it
   references (`app.json` → `mood`).
3. **Load that mood's** `tokens.json` and `checklist.yaml` as well: the app
   pack carries no visual parameters of its own.

## When a task builds an interface

Prefer the component library over hand-written markup. It is the same visual
language in every mood, and it is the only path whose contrast is measured.

1. Link the component layer and one theme file:

   ```html
   <link rel="stylesheet" href="components/um-components.css">
   <link rel="stylesheet" href="themes/glass.css">
   ```

   If the page lets the user pick a mood, link every mood once and name it on
   the document instead — the switch then costs no network request:

   ```html
   <link rel="stylesheet" href="components/um-components.css">
   <link rel="stylesheet" href="themes/all.css">
   <script src="themes/switcher.js"></script>
   ```

   ```js
   UMTheme.set("night");
   ```

2. Use the `um-` classes. The variants are `--primary` `--default` `--text`
   `--success` `--warning` `--danger`, the sizes are `--sm` `--md` `--lg`,
   and the states are the real form states (`:checked`, `:disabled`,
   `:focus-visible`) — there is no JavaScript.

   ```html
   <button class="um-button um-button--primary">Save</button>
   <span class="um-badge um-badge--soft-success">Synced</span>
   ```

3. Do not restyle a component with your own values. If a class does not exist
   yet, build it from the contract in `tokens/roles.json` and add it there
   first — a new colour, radius or font size needs a role, not a literal.

4. If you are **adding a component**, the manifest is where it starts:
   `components/<id>/manifest.json` declares its variants, sizes, states,
   parts, props and accessibility, and `components/<id>/style.css` holds its
   styles. The stylesheet, the documentation page, the type declarations and
   the catalogue are all generated from those two files
   (`ui-moods build-components`, `ui-moods build-docs`, `ui-moods build-types`).
   Never hand-edit `components/um-components.css` or anything under `site/`.

5. If you are **changing a theme file**, change `moods/<id>/tokens.json` and
   regenerate. `themes/<id>.css` is generated, and its scope selectors are
   load-bearing: `:root[data-um-theme="<id>"]` has to stay one step more
   specific than `:root`, or several moods on one page will fight over
   `:root` and the mood in force will depend on the order the files were
   linked in.

6. If you are **adding a Vue component**, the wrapper lives in
   `vue/components/<id>.js` and follows `docs/vue-components.md`: the name is
   `UM<PascalCase>`, the props are the manifest's props, and the classes it
   paints are the classes the stylesheet declares. `node tools/check-vue.mjs`
   checks that, and `vue/components/index.js` is generated — never edit it by
   hand.

7. If you are **painting a shape whose colour carries the meaning on its
   own** — a timeline node, a rating star — use the `graphic` form of the
   status colour (`--um-color-warning-graphic`), not the fill form. The fill
   form clears 4.5:1 as a background for text and clears nothing as a picture:
   measured across the 32 moods, the raw warning colour sits at 1.39:1 on a
   container. The `graphic` roles are contracted to 3:1 and hold in every mood.

8. If you are **painting a surface**, paint it once. A frame that owns a
   surface paints it and the thing inside the frame paints nothing: two
   translucent layers are a colour no role names, and a guarantee made against
   one of them is a guarantee about a surface nobody sees. And a line colour
   never sits under a translucent cell — a cell with a line under it paints
   the flattened surface (`surface-panel`) instead.

9. If you change the **component layer or the role contract**, measure the
   result, do not eyeball it. `node tools/audit-contrast.mjs` prints every
   contract pair across the 32 moods and exits 1 when one falls short. The
   rendered pages are measured by `node tools/audit-render.mjs`, which drives
   `tools/probe/contrast.html` in a headless browser, walks every component's
   examples once per mood and reports what the browser actually painted. The
   current run is **61 568 measurements with zero failures**, and a change that
   moves it is a change to the library's promise. The same command with the
   word `geometry` measures the *layout* instead — whether the boxes the
   browser laid out are the boxes the markup asked for — the word `a11y`
   measures the *markup* (whether a name points at something that is there),
   the word `frames` measures the *pictures* (whether an overlay stays inside
   the example it belongs to), and the word `apps` measures the app packs
   (those numbers are the moods' own contrast debt, not the component layer's,
   and they are tracked in `docs/known-gaps.md`).

10. If you paint a **disabled** control, say so in the markup, not only in the
    stylesheet. A `<button disabled>` and an `aria-disabled="true"` are states
    a reader can be told about and an audit can measure; a class that paints a
    dimmed element is only a picture. The rendered audit holds a disabled
    control to 2:1 (the `text-disabled` contract) and everything else to
    4.5:1, so a component that dims its days with a class alone is reported as
    a failure — correctly, because it has not declared a disabled state. When a
    real element cannot carry the state, use `aria-disabled="true"`, the way
    `um-link` does.

11. If a component **fills the width it is given**, it needs the library's box
    model, which the build emits for every component the library paints:
    `box-sizing: border-box` on the component and everything inside it. A
    host's own layout is deliberately left alone — the library states its box
    model for itself and for nothing else. Without it an input at
    `width: 100%` is wider than the column it sits in by its own padding, and
    the documentation site hides the problem because the site resets the box
    model for itself.

12. If a word sits on a **brand tint**, it takes `--um-color-*-on-soft`, not
    `--um-color-*-text`. The brand colour as text is contracted to 4.5:1
    against the page, an overlay and a container; on `color-*-soft-8` it is
    contracted to 3:1, because there it is an outline rather than a word.
    `badge`, `menu`, `segmented`, `tag` and `transfer` all use the `on-soft`
    form, and so must anything else that paints a word on a tint.

13. If a component **moves**, the reader decides whether it does. The library
    states its own motion contract: when the reader has asked the system for
    reduced motion, the durations drop to a hundredth of a millisecond — short
    enough that nothing visibly moves, long enough that `transitionend` still
    fires. The rule is generated from the manifests (`tools/lib/motion.mjs`),
    so it covers every component without anyone remembering to add it. The
    rendered audit measures both states: `node tools/audit-render.mjs motion`
    is the baseline (377 elements move) and
    `node tools/audit-render.mjs motion --reduced-motion` is the contract
    (none of them do).

14. If you change **the distribution**, keep the two copies of the stylesheet
    in step. `components/um-components.css` is the whole sheet; `css/` is the
    same sheet cut into pieces — `base.css` once, then one file per component.
    They are cut from one chunk list (`tools/lib/component-chunks.mjs`), so
    they cannot drift, and `node tools/check-package.mjs` proves it: it
    resolves every public name in `package.json` through Node's own resolver,
    imports the Vue package through those names and renders it, and compares
    the split stylesheet with the whole one. The rendered package probe
    (`node tools/audit-render.mjs package`) then measures the split stylesheet
    the same way the whole one is measured, so a host that links one file per
    component is held to the same number.

15. If you add or change a **value-bearing** component, it answers to
    `v-model`. The contract is in `docs/vue-components.md`, and it has three
    parts: the manifest declares a `model-value` prop with no default (the
    absence of a default is what tells "not bound" from "bound to false"), the
    wrapper declares `modelValue` and emits `update:modelValue` before its
    legacy `change`, and the value in force is `modelValue(props, <the
    component's own prop>)` — so the older props keep working and the binding
    wins when it is there. A group owns the selection: it publishes its value
    through `provide`, and its options ask for it through `inject`.

    Three checks hold that: `node tools/check-vue.mjs` for the agreement,
    `node tools/check-v-model.mjs` for the behaviour, and `tsc` over
    `type-tests/` for the declaration — a `v-model` needs the prop *and* the
    event, and a declaration with only the prop is a component that cannot be
    bound.

16. If you change a **selector**, check that the browser kept it. A custom
    property is substituted into a declaration, never into a selector, because
    a selector is read before any property is known. So a selector that reads
    one is not a selector the browser can parse: the browser throws the whole
    rule away without a word, and the state that rule was to paint never gets
    painted. The rating component did exactly this — its filled stars were
    drawn by `nth-of-type(-n+var(--um-rate-filled))` — and rendered as a row of
    empty stars while every other check in this repository passed.

    Three things now watch for it:

    - `validate` fails the build when a selector reads a custom property, so
      the mistake is caught before it reaches a browser.
    - `node tools/audit-render.mjs validity` compares the rules the library
      declares with the rules the browser kept and names the ones it threw
      away. A selector carrying a vendor prefix is not reported: it is written
      on purpose for whichever engine owns that prefix.
    - `node tools/audit-render.mjs state` compares a selected thing with an
      unselected one of the same kind, and reports a state that paints
      exactly like every unselected one.

17. If you change a **side**, write it logically. The component layer states its
    sides in logical terms — `border-inline-start`, `inset-inline-start`,
    `margin-inline-start`, `text-align: start` — so a right-to-left reader gets
    the other side. A physical property (`border-left`, `left`, `padding-right`,
    `text-align: right`) is a rule the library writes and the reader does not
    get: it does not move when the direction moves. `validate` fails the build
    on one, so the mistake never reaches a browser.

    Two things are allowed to stay physical, and both are contracts rather than
    habits. A modifier class that *names* a side — `.um-drawer--left`,
    `.um-input-number--left`, `.um-tooltip--left` — means that side, and so do
    the controls inside it; and a box centred on its target stays centred,
    because the middle line does not move when the reading direction does. The
    exceptions are registered in `schemas/component-allowlist.json` under
    `physicalSides`.

    A shape that points along the reading direction cannot be written logically
    at all — `border-inline-end` says which edge the line is on, not which way
    the shape points — so it turns by its own angle times `--um-mirror`, which
    is `1` by default and `-1` under `[dir="rtl"]`. The chevrons of the tree,
    the virtual tree, the tree select, the collapse, the cascader and the
    select follow Element Plus: 45° closed (▶), 135° open (▼).

    `node tools/audit-render.mjs rtl` renders every example twice — once as the
    reader reads from the left, once as the reader reads from the right — and
    reports every box whose asymmetry did not travel with the direction. It
    reads the component layer and the app packs, and the current run is
    **8 053 boxes read in two directions, zero failures, nothing unmeasured**.

18. If you change the **public API**, hold it against Element Plus. The
    comparison is against what Element Plus itself publishes — the
    `web-types.json` its documentation build generates and the TypeScript
    declarations in its package — not against a prose description of it. Every
    prop Element Plus declares is **covered**, **renamed**, **equivalent**,
    **skipped** with a stated reason, or a **gap**.

    Two rules hold that:

    - A prop this library does not carry has to say why, and the reasons are
      seven kinds, not one per prop: a prop that needs JavaScript, a value the
      host supplies, data for the host to render, a component to put in a slot,
      a place in the DOM, a duration, an attribute of the native element, or a
      style string the host passes. A prop that is none of those is a **state
      the stylesheet can switch on**, and a stylesheet that cannot switch on it
      is a gap.
    - `docs/ep-api-parity.md` is generated and checked. `validate` fails when
      it no longer matches the sources, so a manifest edited without the report
      being regenerated does not pass the build.

    `node tools/ep-api-parity.mjs --dump` prints the gaps; they are the work
    list, and they are counted in the report.

    A prop name is only half of a prop. The same comparison is made again for
    the **values** a prop accepts: Element Plus writes them in the prop's own
    type — `'primary' | 'success'` — and this library writes them in the
    manifest's `values`. Both are published, so both are compared, and every
    value gets a verdict too: **covered**, **renamed** (the same value under
    this library's spelling — `large` is `lg`, `left` is `start`),
    **equivalent** (the same thing expressed somewhere else — another component,
    or another prop's value), **skipped** with a stated reason, or a **gap**.

    `docs/ep-value-parity.md` is generated and checked the same way, and
    `node tools/ep-value-parity.mjs --dump` prints the gaps.

19. If you change a **focus ring**, a **control's name** or a **control's
    reachability**, measure the keyboard. The other instruments look at the
    picture, and the picture can be perfect while the keyboard is useless: the
    focus ring is never painted, the button has no accessible name, and a
    control that announces itself as an option sits outside the tab order.

    Three rules hold that:

    - A focus ring is a **shape**, so it takes `--um-focus-ring` — a role of its
      own, contracted against every surface it can land on: the page, a
      container, a floating overlay, the inside of a field, the fill of a
      control, and the brand tints. Never `--um-color-primary`: that is a
      fill, and in the brutal mood it is a bright yellow on a light page — a
      ring nobody can see. A **selection** mark is not a focus ring: a checked
      box, a selected day and a rating star take
      `--um-color-primary-graphic`, because the shape is the meaning there.
    - A control that claims an interactive role has to **be in the tab order**,
      and the role belongs on the control the reader focuses — not on a
      wrapper around it. A `<label>` is not in the tab order, so a `role="tab"`
      on a label is a promise the keyboard cannot keep.
    - `node tools/audit-render.mjs keyboard` asks the three questions of every
      focusable control in every example: is it named, is it reachable, is it
      visible. The ring has to read against what it sits on at 3:1, which is
      what WCAG 2.2 asks of a non-text indicator.
    - `node tools/audit-render.mjs apps-keyboard` asks the same three questions
      of the controls on the sixty app screens. The screen is the page being
      measured — not a copy of it in a frame — so the browser is in keyboard
      mode in the very document a reader would meet. A control on a screen
      that has no name is the pack's own word missing, not the library's: the
      library ships no words.
    - `node tools/audit-render.mjs a11y` asks six questions of the **markup**
      of every component's documentation page: does a reference point at
      anything, does a name point at something the reader can see, is an id
      written down twice, is the role a role, is there a control inside an
      `aria-hidden` tree, and does a role that has to be named have a name.
      `apps-a11y` asks the same of the sixty app screens.

20. If you change **an app pack's blocks**, the block table has to change with
    it. The app packs are the reference library, and they are being moved onto
    the component layer: `schemas/app-migration.json` says where each block
    type stands — `migrated` (the block is the component's own markup),
    `planned` (the library has the counterpart and the block is on the list)
    or `own` (there is no counterpart, and the reason is written down).
    `node tools/app-migration.mjs` writes the report and `validate` checks it
    against the code: a block marked `migrated` has to paint that component's
    class, a block marked anything else has to paint no `um-` class at all, and
    a component named in the table has to be a manifest that exists. The claim
    is about the *type*, so the check looks at every real block of that type:
    a card that carries a chip in some of its instances still carries it.

    Two rules hold the migration honest:

    - **The container and the row are the library's; what is inside them is
      the host's.** The library ships no numbers and no glyphs, so a value, a
      mark and the tone it carries stay the app pack's. A picture is the
      library's `image` — but the *drawing* in it is the host's, because the
      library ships no image assets: the frame, the shape, the rule and the
      fill belong to the component, and the picture inside them is drawn by
      the host from the mood's own tokens. The parts the library declares
      carry the layout, the colour and the type.
    - **A container block is judged on what it paints itself.** A form holds
      three fields, and the fields are counted on their own rows: a container is
      not on the component layer because of the blocks it holds. The instrument
      measures a block with the blocks it holds taken out.
    - **A migrated block is measured, not eyeballed.** The app packs' own
      hand-tuned values — a `12px 14px` padding, a `600` weight, a hairline
      of the mood's own border — give way to the library's scale: the mood's
      spacing steps, its type scale and its line colour. That is the point of
      the migration, and it is a visible change, so it is measured (the row
      boxes, the colours the browser resolved) before it is committed.
    - **A migration that claims to change nothing is measured pixel by pixel.**
      An app screen is a picture, and "the reader sees the same thing" is a
      claim about pixels. `node tools/app-pixels.mjs shot <dir>` photographs
      every screen and `node tools/app-pixels.mjs diff <a> <b>` compares two
      sets of pictures pixel by pixel. The differences that remain are the
      ones the library's box model makes — a rule drawn inside the box rather
      than outside it — and they are written down rather than waved through.

    What is left is measured too, so the next migration is picked by weight
    and not by taste. `node tools/own-audit.mjs` reads the migration table, the
    app packs' own stylesheet and the sixty built screens, and writes
    `docs/migration-backlog.md`: every block still the app pack's own, how
    often it appears, which pack classes it paints, and how many bytes of
    hand-written CSS those classes carry. `validate` checks that the report is
    up to date, so the numbers cannot drift from the code. The chrome counts:
    the app bar, the tab bar and the status bar are painted on every screen,
    and they are declared as chrome rather than as blocks in a screen. The app
    bar and the tab bar are the library's now — the buttons, the menu and the
    badge — and so is the status bar: the band, the two places the words go
    and the frames the device's marks stand in. What is still the phone's own
    is what is in them: the clock, the signal and the battery are not the
    library's to draw.

    The migration is finished: every block type the app packs use is the
    component layer's now, and the table in `schemas/app-migration.json` has no
    `own` and no `planned` left in it. The bytes that are still the app packs'
    own are the drawings the library does not ship — a chart's bars, a map's
    pin, a chat's bubbles — and they stay, because the library ships no
    charts, no maps and no glyphs. What the migration did to the screens is
    written down, measured pixel by pixel, in
    `docs/app-migration-notes.md`.

`site/index.html` is the documentation: an overview plus one page per
component, with the examples, the API tables and the class list, and a live
switcher over all 32 themes.

A component page reads like Element Plus's, with the additions this library
can make: a right-hand rail that holds the 32 skins as a quick switch (the
chip is painted in that skin's own brand colour, so it is the colour and not
a picture of it) and the page's own table of contents; a banner that shows
the component in the mood the page is in; the source of every example behind
one button, with a copy button beside it; a search box over the ninety
components; and, at the foot, the same component drawn in all 32 skins at
once, side by side.

The site's chrome is written in **`tools/site/site.css`** and
**`tools/site/site.js`**, and `tools/build-docs.mjs` copies them into
`site/assets/`. Nothing under `site/` is ever edited by hand — the same rule
that covers `components/um-components.css` covers the documentation site, and
the source of the chrome lives beside the generator that writes the pages.

Two things about the skin wall are worth keeping, because both were measured
rather than guessed:

- A cell has a **floor width** (460px), not a hairline one. A component
  crushed into a sliver is not a picture of that component: its parts stop
  fitting and its own backgrounds stop covering its own text. A table in a
  200-pixel cell measured 4.02:1 where the same table in a 460-pixel cell
  measured 4.52:1 — not because the mood changed, but because the mood's
  colour had been squeezed out from under the words.
- Every copy of a component needs **its own identity**: an id written down
  twice is a document that lies about where a thing is, and a radio group
  that shares a name with another copy is one group, so choosing an option in
  one cell clears it in the next.
- The site has to be **readable on a phone**, and "readable" is measured, not
  assumed. Three things were measured and fixed:
  - A column flex container sizes its items to their content unless its
    items are told to stretch. With `align-items: flex-start` left over
    from the row layout, the narrow layout gave the page a width of **807
    pixels on a 375-pixel screen** — one long class name in an API table
    was enough. The narrow layout stretches its items.
  - A table of class names is wider than a phone, so it **scrolls inside
    its own frame**, and the frame is given the keyboard: a scrollable
    region the keyboard cannot reach is a region the keyboard cannot read.
  - The ninety-component sidebar is **a band, not a wall** on a narrow
    screen. Fully expanded it was 4 782 pixels tall and pushed the page's
    content 4 878 pixels down; capped at 60vh it is 540 pixels, and the
    content starts at 636.

## The style side, measured

The style registry is thirty-two moods. This section records what the browser
actually paints for them, because several things the tokens say were not
true on screen, and a rule written from the tokens would have been wrong.

- **The goal and its gates live in `docs/style-goal.md`, and one command runs
  them.** The goal is that every mood is readable in the artefacts a user
  sees, distinguishable from its neighbours there, and applicable by an agent
  without the agent inventing a colour — and that each of those has a gate.
  `npm run verify` runs all seven: `validate`, the vocabulary audit, the
  102-role contract, the pixel-contrast audit over what the browser really
  paints, axe over every page, and the two distinctness measurements.
  - **CI runs the three that need no browser** — `npm run verify:light`:
    the registry and its schemas, the vocabulary, and the contract. They
    take seconds and they need nothing but Node. The four gates that paint
    pages are **not** in CI: they need a real browser, and a runner that
    cannot measure a picture must not pretend to. A gate that cannot run is
    not a gate — so those four are run locally, by the person who changed
    the thing they measure. `validate --no-browser` skips its two drawing
    checks the same way, and says so in its output rather than pretending
    they passed.

- **A mood's typeface is a wish, not a fact — unless the library ships it.**
  The library forbids a CDN, so a `typography.family` that the library does not
  ship is a name the machine may or may not have. Measured on a clean Windows
  machine, before the typefaces were self-hosted: **3 of 32** moods painted
  their declared face, and **18 of them landed on the same face** — Microsoft
  YaHei UI. A mood that names Orbitron and renders in the same font as the
  mood that names Inter is not a different style.
  - The typefaces now live in `fonts/` — **25 families, 40 files, 946 KB**,
    fetched by `tools/fetch-fonts.mjs` and declared in `fonts/fonts.css`.
    The `@font-face` urls are relative to the stylesheet, so the same file
    works from a specimen, from the documentation site, and from
    `node_modules`. **Link `fonts/fonts.css` before the stylesheet that uses
    it**; the specimen, the app packs and the documentation site do.
  - **32 of 32** moods now paint their declared face. The five that named a
    face only macOS has — Futura (bauhaus), Didot (fashion), `-apple-system`
    (ios), Hiragino Sans (sakura), Helvetica Neue (swiss) — now declare a
    licensed face the repository ships, with the original name kept behind it
    in the fallback chain: Jost, Bodoni Moda, Inter, Noto Sans JP, Arimo.
  - The proof is `CSS.getPlatformFontsForNode`, which asks the browser
    which platform font painted a node. **The computed `font-family` is
    not evidence.** Chromium reports an unmatched family as the machine's
    default CJK face: `font-family: "Definitely Not A Real Font 12345,
    monospace"` computes to `"Noto Sans SC"`, exactly as a real
    declaration does. A reading taken from the computed value cannot
    distinguish "found" from "not found", and it made one mood look like
    a hit that was not one.
  - The browser reports the **font file's own name**, not the name the CSS
    asked for: the file of M PLUS Rounded 1c is `Rounded Mplus 1c`, and a
    variable face reports the weight it instantiated — `Newsreader 16pt 16pt`,
    `Outfit Thin`, `Klee One SemiBold`. Comparing the two strings as they
    are calls a lot of the hits misses; `tools/lib/style-audit.mjs` strips
    the style and size words and compares what is left.
  - A `<link>` to a font CSS that was **injected after the page loaded**
    is a race. The reading said "Orbitron" on one run and "Noto Sans SC"
    on the next, which is why the first font experiment in this repository
    measured nothing. Wait for the face, then read back what was painted.
- **A family name with a digit in it cannot be written unquoted.**
  `font-family: Source Sans 3, Inter, system-ui, sans-serif` is not a valid
  declaration: a family name is a sequence of identifiers, and an identifier
  cannot start with a digit. The browser drops the whole rule, and the page
  paints in whatever it painted in before — the medical mood declared
  Source Sans 3 and painted **Noto Sans SC**, the machine's default, on
  every machine. `cssFamilyList()` in `tools/lib/mapping.mjs` quotes every
  real family and leaves the generic keywords (`sans-serif`, `system-ui`,
  `-apple-system`) alone, because quoting a generic keyword breaks the
  fallback chain.
- **Type does not carry the distinctness; colour and shape do.** The
  thirty-two specimens were scored pairwise on hue, lightness, chroma and
  a perceptual hash — 496 pairs. Replacing every fallback with the mood's
  own typeface moved the median score by **+0.1%** and the 10th percentile
  by **−0.6%**. Type decides whether a mood looks like *itself*; it does
  not decide whether it looks different from the other thirty-one.
  - A luminance-only distance calls a green mood and a pink mood
    identical. The distance carries chroma and hue as well.
- **Some moods were the same mood — and the closest pairs were split, seven
  times.** The first measurement, on the first instrument, put the lowest
  pairs at **fashion ~ swiss (2.68)**, **pastel ~ sakura (4.39)** and
  **corporate ~ medical (4.39)** against a median of 84.75 — a fifth of the
  median or less. The corporate and medical specimens differed in a primary
  colour and nothing else: same layout, same scale, same spacing, same
  type.
  - The splits used the two axes that carry the most — **shape (0.409)** and
    **colour (0.356)** — and kept every mood's own identity: fashion went to a
    warm paper ground, pastel to a violet, corporate to squarer corners on a
    cold blue-grey, medical to rounder corners on a clear teal, and the four
    dark moods (crypto, finance, instrument, gaming) each took the hue its
    accent already promised, so the colour sits in the ground instead of in a
    few pixels of accent.
  - The later rounds chased whatever came to the top afterwards. The light
    moods all sat between 93 and 96 in ground lightness, so the lever is
    **how light the ground is** and **the tint of the cards that sit on it**.
  - Measured on the same 496 pairs with the perceptual instrument below, on
    the tree at `c57dcea` and on the tree now: the lowest pair
    **8.94 → 17.29**, the 10th percentile **19.62 → 27.31**, the median
    **58.51 → 67.09**. Both sides were measured by the same module; a
    number from the old instrument and a number from the new one are not
    comparable, so the old readings (fashion ~ swiss 2.68 → 59.99) are
    history, not a current measurement.
  - **The typefaces did not do this.** Putting every mood in its own face
    moved the median by +0.1%. Shape and colour move it; type does not.
- **The distinctness metric is perceptual, and it lives in one file.**
  `tools/lib/distinctness.mjs` reduces a specimen to a 16×16 grid, converts
  every cell to CIE Lab, and compares two moods cell by cell with ΔE76. The
  score is `mean + 0.6 × p90 + 0.4 × p98 + structure`, where the structure
  term is a 64-bit dHash of the picture's lightness.
  - The percentile is there because a reader does not average a page. The
    mean over a grid is mostly ground, and a small accent bar barely moves
    it; but the accent is exactly what the eye goes to. The ninety-eighth
    percentile asks "the most different part of these two pages differs this
    much", which is the question a reader is actually asking.
  - The first instrument compared hue, saturation and lightness as three
    separate numbers and weighted hue at 0.06. That rewarded being
    *saturated* rather than being *distinguishable*: a white page and a pink
    page scored 96 points apart on saturation while looking like one page,
    and the first split it produced made the registry more colourful and no
    easier to tell apart.
  - One definition, reused: the audit, the before/after comparison and the
    quick subset probe all import the same module, so a number quoted
    anywhere in this repository means the same thing.
- **A specimen is a poster; a product is a screen.** The specimen
  measurement covers the thirty-two moods, but the app pack ships fourteen
  of them as products, and a screen is a different picture from a poster:
  the colours meet in a different place and the ground is mostly interface
  rather than prose. `tools/audit-distinctness-apps.mjs` fingerprints the
  screens themselves — the phone clipped out of the page around it — with
  the same module and the same score, and a floor of **25** for the screens
  against the specimens' 15. Measured: 60 screens, 91 mood pairs, lowest
  **37.20**, median **104.22**.
  - Two moods are as far apart as their *least* distinguishable pair of
    screens, so the number that matters is the weakest screen pair between
    two moods, not the average one.
- **Rounds five to seven were a spread, not a split.** Moving nine grounds
  in round four moved two moods into somebody else's territory — nordic
  landed next to monochrome, travel next to corporate — so the light moods
  were then given their own paper tone one pair at a time, with the muted
  colours following their ground so that no text got darker than it was.
  - **Twenty moods cannot all be far apart on a near-white ground.** The
    closest two papers in this registry are about 3.5 ΔE apart, and no
    arrangement of twenty near-whites does better. What is left is a
    physical limit rather than an untried split: ios ~ travel (17.29) and
    corporate ~ y2k (17.33) are blue papers whose identity is the blue.
- **A score is not a verdict.** The four axes score: shape 0.409,
  colour 0.356, texture 0.294, weight 0.267 — all small. Nothing about
  this registry is strongly differentiated; it is 32 readings of the same
  page in different clothes.
  - The axis figures above are measured on the **tokens**, not on the
    pictures: that is a different question, and the two must not be mixed.
  pictures: that is a different question, and the two must not be mixed.
- **A gallery thumbnail has to say which mood it is.** The gallery is a grid
  of thirty-two cards, and the first thing the reader tells apart is *which*
  mood a card is. The thumbnail is a column of the mood's own colour beside a
  framed dashboard, and the column is the point: a composition that hides the
  accent behind a chart line looks the same on every card. Three
  compositions were drawn and compared side by side — the colour column won
  over a colour block with the frame overlapping it, and over the frame
  alone, which loses the mood's colour almost entirely.
- **Text inside an SVG is not measured by the HTML probes.** The chart
  section's 10-pixel axis label painted with `--mood-colors-muted`, which
  is a tint and not a reading colour: **20 of 32 moods** came out below
  4.5:1 and the worst was 2.63:1. The mood probe walks HTML text and
  never looked inside an `<svg>`, so nothing caught it. It now takes
  `--mood-colors-text-secondary`, and the lowest of the thirty-two is
  4.71:1.
- **The registry and the tokens are two copies of one thing.**
  `moods.json` carries the name, the Chinese name, the appearance, the
  version and the keywords of every mood, and `moods/<id>/tokens.json`
  carries them again. The tokens are the authority; the registry is a
  copy. One drifted — the blueprint mood listed four keywords in the
  registry and five in its own tokens — and `validate` now compares them
  field by field.
- **`tools/audit-style.mjs` asks the two questions the other probes do
  not.** It reads the typeface each mood actually painted, and it reads
  the text inside an `<svg>`. The HTML probes walk text nodes; a `<text>`
  inside a drawing is a different thing, and the mood probe never looked
  at one. Run it after touching a mood's tokens or a section partial.
- **A typeface the library ships and the browser does not paint is a
  failure, not a report.** The audit fails when a mood's declared face is
  in `fonts/manifest.json` and the browser still painted something else.
  That gate is what catches the quiet ones: an unquoted family name, a
  stylesheet nobody linked, a file that did not load. It was proved by
  breaking one url in `fonts/fonts.css` and watching the audit name the
  mood, then putting the url back and watching it pass.

## Rules

- When a task references `mood/<id>@<version>`, load that mood's prompt +
  tokens + checklist (or its bundle) **before writing any code**.
- When a task references `app/<id>@<version>`, load the app's `app.json`
  **and** its mood's tokens + checklist **before writing any code**.
- Do **not** read the full `specimen.html` by default. It is a human-facing
  artifact; read relevant fragments only when the user asks, or when you need
  to verify page structure. The same applies to `apps/<id>/screens/*.html` —
  read `app.json` instead; it is the compact, authoritative form.
- Colors, radii, shadows, spacing, borders, effects and fonts may come
  **only** from the mood's tokens — including the `components` semantic
  layer, which every mood now ships. To change the style, change the tokens;
  never hard-code new magic values.
- In the **component layer**, the same rule holds with a different prefix:
  every colour, radius and font size comes from `var(--um-*)`. The component
  CSS is forbidden from holding a colour literal, a raw `border-radius` or a
  raw `font-size`, and `validate` fails the build if it does. A brand colour
  used as text takes `color-*-text`, never `color-*` — the raw one is a fill
  colour and it is not guaranteed to read as text.
- **A component with no counterpart in either reference library is the
  library's own, and it has to be written down.** `schemas/library-owned.json`
  lists them, `docs/library-owned.md` reads them out, and `validate` holds the
  two ends together: a component listed there must have no Element Plus
  counterpart and no Arco counterpart, and a component with no counterpart in
  either table **must** be listed. Do not add a component and leave it out of
  both parity tables — that is a component no comparison measures at all. What
  holds a library-owned component is this library's own rule (manifest and
  stylesheet agree, no literal, every pixel from a theme role, and the browser
  measures the result), not another library's API table.
- **An addition is not a gap.** The comparison asks whether everything the
  reference library declares is carried here — not whether this library
  carries nothing else. `um-space` is an Element Plus component and its
  `block` state is this library's own addition; that is allowed, and it is
  not something the parity tables have to answer for.
- **A link in a document is a promise.** The documents ship with the package,
  so the links in them are part of what a host receives. Every relative link
  has to point at a file that is there: `node tools/doc-links-check.mjs` reads
  all of them and `validate` fails on a broken one. If you move or rename a
  file, the links that pointed at it move with it — a link that points at
  nothing is the kind of thing that survives for years because nobody
  follows it.
- **A link that resolves in the repository can still be a dead end for a
  host.** The documents ship with the package, so a link has to point at a
  file the package carries — or at a build product the package's own tools
  can make. `node tools/package-links-check.mjs` reads the package's `files`
  list and says so. The package caught this one by itself: it carried the
  README and the host guide, and both pointed at `./AGENTS.md` and
  `./reports/m3`, which it did not carry.
- A **mask** cuts out everything the element paints, its children included. A
  masked element takes its subtree with it: the hole cut in the progress ring's
  groove would have taken the word written inside the ring with it. So the
  hole is painted as a hole — a gradient that is transparent in the middle —
  and the sweep is cut on the pseudo-element that draws it, which is the one
  thing in the ring that has no child to lose.
- A muted role (`text-secondary`, `text-placeholder`, `text-disabled`) is
  already derived to be readable. Do not re-derive it, and do not replace it
  with the mood's raw `colors.muted`, which sits below 4.5:1 as text in 20 of
  the 32 moods. In the **mood layer** the same rule holds under another name:
  the specimens and the app packs draw their secondary text with
  `--mood-colors-text-secondary`, which is the mood's own muted colour moved
  toward its text colour until it reads. `colors.muted` itself stays exactly
  as the mood wrote it — it is a design value, and the library does not change
  a mood to make a role legible.
- **Opacity is not a colour, and a group is not a fill.** An element with
  `opacity` below 1 is painted by the browser as a *group*: the element and
  everything under it go into a buffer, and the buffer is painted onto the
  page at that opacity. A word inside the group is therefore dimmed together
  with the surface it stands on, and the page behind shows through both. Two
  rules follow:
  - Never fade a word with `opacity`. Take the role — `text-secondary` for
    supporting text, `text-disabled` for the label of a disabled control. In
    the **mood layer** those are `--mood-colors-text-secondary` and
    `--mood-colors-text-disabled`. A word dropped to 40% reads at 1.68:1 in
    one mood and 2.4:1 in the next, and the difference is invisible in the
    markup.
  - Only the *shapes* of a disabled control keep the opacity — the switch's
    track, the checkbox's box, the radio's dot. The text takes the role, and
    the fill takes the flattened surface.
- The contrast probes model that group, and the model is checked against the
  browser's own pixels (`npm run audit-paint-model`): a page paints ten cases
  — flat, one group, two groups, three nested, translucent fills, translucent
  ink — the probe's own chain builder says what each of them should look
  like, and the camera says what they do. Run it after touching the paint
  model.
- In the **mood layer**, the same discipline holds for the state colours and
  for the fills:
  - A state colour used as text takes its `-text` companion —
    `--mood-colors-accent-text`, `--mood-colors-danger-text` and the rest.
  - Text painted on a **solid** state fill takes that fill's own on-colour —
    `--mood-colors-on-accent-solid`, `--mood-colors-on-danger-solid`,
    `--mood-colors-on-ok-solid`, `--mood-colors-on-warn-solid`.
    `--mood-colors-on-accent` is the foreground for a *soft* accent tint and
    is not a substitute for the solid one.
  - A **border** that belongs to an element with that same solid fill is the
    fill's edge, so it takes the raw fill colour. A border that stands on its
    own, on a surface, keeps the readable state colour — it is a graphic, and
    a graphic needs to be seen.
  - A container that holds a card paints `--mood-colors-surface-flat`, the
    surface flattened over the page: the same colour the reader sees, in one
    layer. Two translucent layers under a card are what put a text colour in
    a range no single colour can serve.
  - `audit-render moods` and `audit-render apps` measure all of this. Run them
    after touching a template.
- Paint a status chip from the state layer, never from a derived tint: use
  `components.badge.<state>` / `components.alert.<state>` (or the
  `--mood-components-*` variables, or the `.badge.<state>` / `.notice.<state>`
  classes). Self-made alpha variants (e.g. `rgba(accent, 0.28)`) are not
  tokens, and a state colour on a panel is unreadable in most moods — the
  layer's own foreground is measured to reach 4.5:1 against its fill.
- Radii must resolve to `var(--mood-radii-*)`. A raw `border-radius: 12px` in
  a mood's own UI is a token violation even when `12px` happens to be a legal
  layout metric.
- A `border-radius` in the **component layer** is a role's value or nothing:
  `0` squares a corner and `50%` makes a circle, and a shape that is rounded
  on one side and square on the other three — a sheet that hangs off the
  bottom of the page and is rounded only where it is free — is still the
  role's value. The zeros say which corners; the role says how round.
- The **component layer reaches nothing but its own classes.** A rule that
  names a bare element — `button`, `h1`, `body` — paints somebody else's page,
  and the host finds out when their own layout moves under them. Every
  selector in `components/**/style.css` has to start at one of the library's
  own classes; `validate` says so, and names the file and the selector when it
  does not. The one exception is in `schemas/component-allowlist.json` with
  its reason: a locked loading holds the page still, and it can only be there
  because the host wrote the class. The browser probe
  (`node tools/audit-render.mjs host`) measures the same promise on a page
  that belongs to somebody else: it loads that page twice, once with the
  library on top of it and once without, and compares every box.
- The **switcher** is the one piece of JavaScript the project ships, and it is
  measured like everything else. `node tools/audit-render.mjs switcher` loads
  the shipped file in a browser and asks it ten questions: does setting a mood
  change what is painted, is a mood that does not exist refused, does the
  catalogue list every mood and know which are dark, does cycling step, is the
  choice remembered, does a page the switcher has never seen come up in the
  mood that was chosen, does a link that names a mood win over the remembered
  one, does another tab's change follow, is the change announced, and does a
  bundled host — the script moved, no catalogue beside it, no list inlined —
  still find every mood, still refuse a typo and still set a mood. The
  current run is **10 measurements with zero failures**. A switcher that set an
  attribute naming nothing would strip the host's page of its variables, so the
  refusal of a mood that does not exist is a promise, not a nicety.
- The **documentation site** styles its own headings by class, not by the
  element. An example on the site is a picture of a component and not a part of
  the page, and a component has headings of its own — a drawer's title, a
  card's title. A rule that matched every `h2` on the site reached into the
  examples and gave those titles the page's margins and the page's rule above
  them, so the picture showed a component no host would ever draw.
- An example that shows something drawn **over** the page is shown inside a
  frame, and the frame is the containing block for what is fixed. A drawer, a
  mask and a button that floats in a corner are drawn fixed, against the
  viewport, and without the frame they land on the page that is showing them:
  the drawer's example covered the right-hand side of the site and the mask
  covered all of it. An example that says so carries `"frame": true` in its
  manifest, and the site gives that box the height of the screen the overlay
  would have been over.
- The **markup** is measured too. `node tools/audit-render.mjs a11y` reads
  every component's documentation page — the whole page, not one example at a
  time — and asks six questions of it: does a reference point at anything, does
  a name point at something the reader can see, is an id written down twice,
  is the role a role, is there a control inside an `aria-hidden` tree, and does
  a role that has to be named have a name. The current run is **1 204
  measurements with zero failures**; `apps-a11y` asks the same of the sixty
  app screens, **457 measurements with zero failures**.
- The six questions above are the questions the markup can fail. **axe-core asks
  several hundred**, and the difference is not a number:
  `node tools/axe-audit.mjs` runs it over the ninety component pages, the
  site's overview, the thirty-two specimens, the sixty app screens, the
  site's chrome in all thirty-two moods, and the preview shell's two pages in
  both colour schemes — 233 pages. The current run is
  **0 violations beyond 34 accepted findings**, and the accepted findings are
  design rather than defect (a watermark that reads at 4.5:1 is not a watermark;
  a placeholder is a hint). Each one is written down in
  `schemas/a11y-allowlist.json` with the reason next to the rule, and the audit
  prints how many nodes each accepted, so an entry that has stopped applying is
  reported as stale.
- **axe reads the markup of a page at rest; a reader does not read a page at
  rest.** The preview shell — the two pages a reader meets first — is audited
  by `node tools/shell-audit.mjs`, which drives it the way a reader drives it:
  the real Tab key, the real arrow keys, a 320- and a 640-pixel viewport, and
  a registry that is really blocked. Eleven questions: does every stop in
  the tab order draw a focus ring, and is it visible while it has the
  focus; is the focused control actually on the screen; is the segmented
  control a real tablist; is each mood's tokens fetched once; does anything
  stick out at 320 or 640 pixels; does the page say so when the registry is
  missing; is the count of results announced; can a keyboard reader get
  past the top of the page in one action; does a filtered page offer a way
  back; can a reader get back to the top of a long page. The current run is
  **60 stops on each page, 0 without a ring, 0 invisible, 0 off the screen,
  34 files asked for once each, 0px of overflow at 320 and at 640, a skip
  link that lands on the content** — and the audit is **self-proved**: each
  of the eleven defects is injected on purpose and caught, and the pages are
  put back. Three of those eleven were defects in the audit itself: a
  second `fetch()` of the same file never reaches the resource timeline,
  because it is served from the cache — so the fetches are counted at the
  door instead; a fixed-position element has no `offsetParent`, so "is it on
  screen" cannot be asked that way; and a control that fades in needs to be
  looked at twice, slowly, before it is called invisible.
- **A contrast probe that reads the cascade cannot see a sibling.** The probes
  walk an element's ancestors, so they know every surface the library paints
  itself — and they are blind to an absolutely positioned picture drawn over
  the panel, because that picture is not in the ancestor chain.
  `node tools/pixel-contrast-audit.mjs` photographs every page twice, once as
  it is and once with every word made transparent; the difference between the
  two pictures is the ink, and the pixels around the ink are the surface the
  words really stand on. It found the app packs' banner — a generated picture
  behind the words, washed with sixty percent of the brand fill, which took
  the words from 7:1 down to **2.73:1** — and the map's own mark, an SVG with
  no size of its own, which filled the map and lay over the label in the
  label's own colour. When a decoration is painted over a fill, the fill's
  contract does not hold underneath it: measure the painted pixels, not the
  cascade.
- **A surface is what the word mostly stands on, not the worst pixel beside
  it.** Around the ink there is more than one colour: the surface itself, the
  edge of a decoration, the shoulder of a glow leaking out of the pill next to
  it. A dozen pixels of a glow's shoulder are not a surface — a reader does not
  read a word against the edge of a decoration — so the pixels are gathered
  into groups of near-identical colour, and a group counts as a surface when it
  holds a real share of them. The word's own antialiasing is excluded the same
  way: the two photographs differ by a single unit along a glyph's edge, and a
  pixel that differs at all is the word, not what is under it. Before this, a
  caption on a dark card measured **4.34:1** because twelve pixels of a
  neighbour's glow were read as the card's colour; on the card's own colour it
  is **4.55:1**.
- **A decoration painted over a fill changes that fill.** This is the rule the
  banner's shape follows from. The library can only promise a contrast on a
  surface it knows, and a picture drawn over a panel is not a surface it
  knows: the picture is not in the text's ancestor chain, and the wash over it
  moves the colour the text was contracted against. The camera measured it —
  the app packs' banner put a generated picture under its words with sixty
  percent of the brand fill washed over the picture, and the words read at
  **2.73:1** where the fill's own contract promised 7:1. So the banner puts
  the picture **beside** the words, in its own frame on its own surface, and
  the words never see it. The same rule is why the library's cards paint a
  flattened surface in one layer rather than a translucent fill: a fill that
  lets the decoration through lets the decoration change it.
- **A slot has to hold what the host puts in it — when the slot's promise is
  that the mark takes the place of the library's own.** The camera measured two
  frames that broke that promise. `um-icon` is a one-em frame, and an SVG
  carrying a size of its own — twenty-four pixels of drawing — burst out of a
  fourteen-pixel frame by ten pixels on each side; `um-menu__icon` is one em
  square and the same drawing burst out of it by twelve. A drawing with no
  size of its own already fitted, which is why the breakage only showed up
  when the host brought a real icon. So the icon's frame holds the mark: the
  drawing is scaled to the frame, and where the library draws a shape of its
  own in that slot, the shape steps aside for the host's mark — which is what
  `um-icon`'s manifest already promised and only the Vue wrapper kept. The
  promise has to be in the stylesheet, or it only holds for the people who use
  the wrapper.
  The menu's slot is the other kind, and the difference matters: it only
  **holds the space** — a menu in a phone's tab bar draws its marks larger
  than the slot on purpose, and the app packs did exactly that. Forcing the
  mark to the slot there pushed every tab-bar icon down by six pixels: the
  pixel difference caught it on sixty screens, and the rule was taken back
  out. **A frame that is a picture's size holds the picture; a frame that is
  only a space reservation leaves the size to the host.**
- **An empty part takes no space** — the rule is in the card's own stylesheet,
  and the Vue layer makes it the stylesheet's to keep: every wrapper writes
  every part out, because the host may fill any of them. But `:empty` does not
  see an empty string, and an empty string is still a child node, so a part
  written out with nothing in it can leave a band on the page while looking
  empty to the person who wrote it. The card's header and footer, the
  drawer's footer and the colour picker's footer were all doing it: a strip
  with a rule and nothing under it. `tools/audit-empty-parts.mjs` measures it
  rather than assuming it — every wrapper rendered empty, the browser asked
  what each part occupies — and `validate` fails on a part that stands empty
  unless `schemas/empty-parts-allowlist.json` says why it should. The
  allowlist's three groups are **shape** (the part *is* the drawing),
  **box** (the part is the field, the cell, the panel) and **space** (the part
  holds a space for the host).
- A `var(--mood-*)` that **names nothing** is the quietest defect there is:
  the browser drops the declaration at computed-value time and the colour falls
  back to whatever the element inherited. The app packs' index cards painted a
  chip with `var(--mood-colors-onAccent)` — a name no mood declares, because
  the mood layer writes `--mood-colors-on-accent` — so the chip's label read
  at **1.37:1** on the brand fill. `validate` has a rule for this and its
  pattern only read lowercase names, so the camelCase one went under it: a
  name is `[a-zA-Z0-9-]+`, and the rule is pointed at the app screens too now,
  not only at the specimens.
- **Faint text is a role, not an `opacity`.** The browser paints an element
  with an opacity as a group — the element's background and its text together,
  at that alpha — so `opacity: 0.45` on a word puts it under the bar in every
  mood. The specimens faded their metadata that way and it measured 3.83:1
  against the muted colour's own 4.55:1. Use the derived role:
  `--mood-colors-text-secondary` in the mood layer, `var(--um-text-secondary)`
  in the component layer, and let the role carry the faintness.
- A role's **contract must name every surface the library paints it on**.
  `text-secondary` was derived against the page, a floating overlay and a
  container, and the library also uses it inside a card, on a bordered panel
  and in a table's header — where it landed between 3.07:1 and 4.44:1 in the
  four frosted moods. The fix is in the contract, not in the components: the
  role now names `surface-panel` and `surface-table-header` as well, and four
  of the thirty-two moods moved their muted colour while twenty-eight did not
  move at all.
- A region that **scrolls sideways** is a region a reader who never touches a
  mouse cannot scroll: it needs `tabindex="0"`, a role and a name, and a focus
  ring. The mood layer had to grow a focus colour for the app packs' own
  controls — `--mood-colors-focus`, derived under the same rule the component
  layer's `focus-ring` role uses.
- Only `aria-labelledby` is held to a **visible** target. A name is computed
  from what the reader can see, so a name that points at a hidden element is
  an empty name. The other references are not names — an `aria-describedby`
  pointing at a tooltip that is closed, an `aria-controls` pointing at a panel
  that is not open, a label's `for` pointing at the radio hidden behind the
  stars it draws — and they only have to point at something that is there.
- A **role that has to be named** is named by its author: a dialog, an alert
  dialog, a progress bar and a meter take their name from `aria-label` or
  `aria-labelledby`, because their own text is the content and not the name. A
  tooltip is the exception — ARIA lets a tooltip be named by what it says.
- Every **reference** a wrapper writes has to point at an id the same wrapper
  writes. The Vue check renders every shape a wrapper can take — with each
  boolean switched off as well as on — and fails when one of them does not: a
  panel that names itself with a title it did not render is a landmark with no
  name.
- The **shape** is the mood's own, picked by what the thing is: an input takes
  the input radius, a button the button radius, a panel the block radius, a
  card the card radius, a pill the badge radius. In the component layer those
  are `--um-radius-small`, `--um-radius-button`, `--um-radius-base`,
  `--um-radius-large` and `--um-radius-round`. Do not reach for
  `--um-radius-base` on a button — nine of the thirty-two moods draw their
  buttons as pills, and the button radius is the one that says so.
- Theme parameters must not leak outside their scope. Page structure may be
  extended (icons, empty states, charts, etc.), but visual parameters must
  stay within the tokens, or values explicitly justified in the task prompt.
- **A gradient is measured where the word is.** The mood probe evaluates a
  gradient the way a stylesheet evaluates it — premultiplied alpha, one
  parameter from the centre to the edge — and reads the colour at the places
  the word occupies, because the same word on the light end and the dark end
  of a gradient does not have the same background. Two things follow from it:
  the colour behind a word is the colour of the **pixels the letters are in**,
  not of the line box they sit in; and a background is painted over **whole
  pixels**, so a box that starts a fraction of a pixel above the line still
  paints the pixel the word stands in.
- **The word's own box is the limit of its background.** A word that runs past
  the edge of the card it is in is standing on the page there, not on the
  card. A box that *scrolls* is not a limit: the reader scrolls, and then the
  word is inside it.
- **A card that holds a word paints one layer.** A translucent fill over a
  decoration is a background the token layer cannot reason about: the accent
  glow comes through, and the secondary word on the card is standing on the
  glow rather than on the card. A card that carries text paints the
  **flattened** colour of its own surface — `--mood-colors-surface-flat` or
  `--mood-colors-panel-flat` — so the stack under it stops at one layer and
  the decoration cannot reach the word. This is the component layer's
  `surface-panel` rule; the mood layer follows it for the same reason.
- The gradient evaluation is **checked against the browser's own pixels**:
  ten gradient forms, thirty thousand sampled points, and the module's answer
  has to match the pixel Chrome painted. A canvas is not a substitute — a
  canvas interpolates a gradient in straight alpha and a stylesheet in
  premultiplied alpha, and the two pictures differ by up to sixty units on the
  semi-transparent gradients the moods are made of.
- **A gradient the browser interpolates in another space is refused, not
  approximated.** A gradient whose stops are written in the modern colour
  spelling — `color(srgb r g b / a)`, which is what `color-mix()` becomes —
  is interpolated by Chrome in Oklab, while one whose stops are all legacy is
  interpolated in sRGB. Both were fitted against the browser's pixels; the
  modern one is not reproduced to the same tolerance yet, so the probe
  declines it and the words on it are counted as unmeasurable. A word that
  cannot be read is said so; a word read wrongly would not be.
- **A repair is measured before it is proposed.** When a failure has more
  than one honest fix, every candidate is run through the same probe on the
  same pages, and the choice is made from those numbers and from pictures —
  not from an opinion about which one looks better.
- After implementing, self-check against the mood's `checklist.yaml`. If
  `ui-moods validate` is available, run it. For subjective items, state your
  trade-off in one sentence.
- If context is tight, use the single-file prompt package produced by
  `ui-moods bundle <id>`.

## Reference syntax

Only one syntax is supported in v1:

```
style: mood/<id>@<version>
style: app/<id>@<version>
```

`<version>` is semver. Omitting the patch (e.g. `mood/glass@1.0`) is allowed
when only `1.0.0` has been published. Do not use `glass@1` or `@v1` — they
are not valid references.
