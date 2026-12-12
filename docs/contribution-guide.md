# Contributing a new mood

Every mood lives in `moods/<id>/` and must pass `ui-moods validate` before it
is merged and registered in `moods.json`.

## Steps

1. **Scaffold** — `npx ui-moods scaffold mood <id> --name "Name" --name-zh "名称"`.
   This writes `tokens.json`, `prompt.md` and `checklist.yaml` from the
   template. Add `--from <existing-id>` to start from another mood's palette.
   (You can also copy `templates/mood/` by hand.)
2. **tokens.json** — fill every required field (`id`, `version`, `meta`,
   `colors`, `typography`, `radii`, `borders`, `effects`, `shadows`,
   `spacing`, `motion`). Schema: `schemas/tokens.schema.json`.
   - `id` must match `^[a-z0-9]+(-[a-z0-9]+)*$`; `version` is semver.
   - Add `colors.onAccent` when your accent/status fills are solid dark or
     solid light (text/icon color on those fills); it is a recommended
     extension, not required.
   - The **state layer is required**: `components.badge` and `components.alert`
     each declare five states — `neutral`, `accent`, `ok`, `warn`, `danger`.
     `npx ui-moods scaffold` writes it and derives the four state foregrounds
     (`colors.onAccentSolid` / `onOkSolid` / `onWarnSolid` / `onDangerSolid`)
     from your palette. If you hand-edit a state fill, re-derive the matching
     foreground — `validate` requires every pair to reach 4.5:1.
   - `components` leaves must be `{group.key}` references or allowlisted keywords
     (`transparent | none | currentColor | inherit | 0`).
3. **prompt.md** — one paragraph (≤ 200 words, English first), keywords, when
   to use / when to avoid.
4. **checklist.yaml** — include at least: one `value` assertion on a token
   path, a `token-only` item for `colors`, a `token-only` item for
   `components`, a `contrast` item on an opaque
   pair, and one `subjective` item for the feel.
5. **Generate** — `npx ui-moods build-specimen <id>` (never hand-edit
   `specimen.html`; the template's `style#mood-tokens` block is the only
   injection point).
6. **Register** — add the mood to `moods.json`. The validator checks the
   registry as well as the mood, so a mood that is on disk but not yet
   registered makes the run fail even when the mood itself is sound.
7. **Validate** — `npx ui-moods validate --mood <id>` must print PASS, and
   then `npm run verify` for the whole registry: validate, the vocabulary
   audit, the 102-role contract, the pixel-contrast audit, axe over every
   page, the specimen distinctness measurement and the app-screen one.
   CI runs the three gates that need no browser (`npm run verify:light`);
   the four that paint pages are yours to run before you push, because they
   need a real browser and a runner cannot measure a picture it does not
   have. **They need Node 22** (Node 20 has no global `WebSocket`; Node 20
   needs `--experimental-websocket`).

## The semantic layer

The component block is not free-form. Two moods that declare different
slots for the same part are two answers to the same question, and an agent
that copies one mood's answer into another changes the design by accident.
`tools/audit-vocabulary.mjs` holds three things, and all three are gates:

- **One schema.** A button declares a ground, a word, an edge and a corner:
  `components.button.primary` and `components.button.danger` each carry
  `bg`, `fg`, `border` and `radius`. A card declares `bg`, `radius` and
  `shadow`. Every mood declares the same slots, so every theme emits the
  same `--mood-components-*` variable names.
- **The danger button speaks the mood's own button language.** If your
  primary button is solid, your danger button is solid and its word is
  `colors.onDangerSolid`. If your primary button is an outline, your danger
  button is an outline and its word is `colors.danger` — which then has to
  reach 4.5:1 on your ground, so deepen it until it does.
- **No dead roles.** Every colour a mood declares is consumed by the
  component contract (`tokens/roles.json`), by the mood's own component
  block, or by the tools that paint the mood's pictures. A colour nobody
  reads is a token an agent will invent a meaning for.

Two smaller rules ride along: the specimen paints the buttons from
`--mood-components-button-*`, so a declared button and a drawn button
cannot drift apart; and a colour literal in `components` is an error —
every leaf is a `{group.key}` reference or an allowlisted keyword
(`transparent | none | currentColor | inherit | 0`).

## Typefaces

The library ships its own fonts and forbids a CDN, so a family the registry
does not ship is a name the machine may or may not have — the registry once
measured **3 of 32** moods painting their declared face. A new mood should
therefore name a family from `fonts/fonts.css` (26 families, latin subsets)
or a family the machine is known to have. **CJK glyphs are deliberately left
to the system stack**: the shipped subsets are latin, and covering Chinese
and Japanese is a different order of magnitude in size. Keep the fallback
chain honest — a real family name, quoted, with the generic keyword last.

## Rules

- `specimen.html` is generated output. Changes to the matrix go into
  `templates/mood/sections/*.html`, then regenerate every mood.
- Section partials prefix their classes with `s-` so they cannot collide
  with the shell or with another partial.
- A partial may carry its own `<style>` block (scoped to its `s-` classes) and
  should wrap its markup in one root element. Partial order is filename order,
  so name them `NN-topic.html`.
- HTML comments must not contain the literal `<style id="mood-tokens">`
  opening tag (it breaks `build-specimen`).
- The shell must contain the sections marker **exactly once**, inside `<body>`.
  `build-specimen` injects at the *last* occurrence, so a stray copy in the
  shell's leading comment or footer would capture every section. Likewise, do
  not write the marker inside a section partial.
- A section partial can ask for a **generated picture** with
  `{{art:seed}}` (or `{{art:seed:variant}}` to pin the composition family).
  `build-specimen` replaces it with inline SVG drawn from the mood's tokens —
  the library ships no image assets. Use it wherever a real product screen
  would show a thumbnail.
- The generated SVG is drawn with `preserveAspectRatio="slice"`, so its canvas
  ratio should match the container it lands in — otherwise the picture gets
  cropped. `{{art:seed:520x160}}` (or `{{art:seed:variant:520x160}}`) sets
  the canvas size; the default is 240×160.
- `validate` rejects a generated file that still contains an unreplaced
  `{{placeholder}}`, or that has block-level content inside `<head>` — both
  are signs the shell and the build script drifted apart.
- Optional token usages in the template need CSS fallbacks
  (`var(--mood-effects-glow, none)`), see `docs/css-var-mapping.md` §8.
- New hardcoded layout literals must be added to the allowlist in
  `schemas/allowlist.json` (documented in `docs/css-var-mapping.md` §5)
  before `validate` will pass.
- Fractional lengths are fine **in tokens** (`borders.width`, shadows), but
  never as raw literals in specimen body CSS — token values travel through
  `var(--mood-*)` into the exempt `style#mood-tokens` block.
- Radii must resolve to `var(--mood-radii-*)`. A raw `border-radius: 12px` in
  the specimen is a validation error even when `12px` is a legal layout
  metric — radii are theme parameters, not layout mechanics.
- Keep tokens the source of truth: colors, radii, shadows, spacing-scale,
  fonts, effects and motion never get hardcoded in the specimen.

## Checklist semantics

See `docs/schema-checklist.md` — only `colors` and `components` scopes drive a
dedicated scan in v1; other scopes are reserved and warn when used.

---

# Contributing a new app pack

An app pack describes a set of mobile screens for one industry, as data.

## Steps

1. **Scaffold** — `npx ui-moods scaffold app <id> --name "Name" --name-zh "名称" --mood glass`.
2. **app.json** — edit the screen definitions:
   - `mood` — which mood's tokens the screens inherit. **Required.**
   - `chrome` — app-wide `statusbar` and `tabbar`. Every screen inherits them.
   - `screens[]` — each screen has an `id`, a `title`, an optional
     `chrome.navbar` override, and a `blocks` array.
3. **Render** — `npx ui-moods build-apps <id>`.
4. **Validate** — `npx ui-moods validate --app <id>` must print PASS.
5. **Register** — add the app to `apps.json`, then run the full
   `npx ui-moods validate`.

## Rules

- `apps/<id>/screens/*.html` is generated output. Never hand-edit it — edit
  `app.json` and re-render.
- Block types and their exact props are defined in `tools/lib/blocks.mjs`.
  Only those names are valid; an unknown type fails the renderer.
- Icon names come from `tools/lib/icons.mjs`. Only those names are valid.
- Blocks describe **content**, not markup. A block never carries a color,
  radius, shadow or font of its own — the renderer only emits
  `var(--mood-*)` references.
- Semantic tones are names, not colors: `ok` / `warn` / `danger` / `accent` /
  `up` / `down`. The stylesheet maps them onto the mood's palette.
- `app.json` is the authoritative form for agents. The rendered HTML is for
  humans and for the gallery.
- Shared screen styling lives in `templates/app/app.css`. If you add a
  visual pattern that needs new CSS, add it there — not inline in a block.

## Giving a screen a picture

The library ships no image assets, so every "photo" is drawn by code from the
mood's tokens (`tools/lib/artwork.mjs`). A screen asks for one by prop, not by
file path:

| Where | Prop | Notes |
| --- | --- | --- |
| `card` | `media: true` + `artSeed` | 360×132 media band; `artVariant` pins the composition |
| `mediaGrid` / `carousel` | `art` on each item | 168×96 / 264×132 |
| `list` | `art` on the item | 44×44 leading thumbnail (mutually exclusive with `icon`/`avatar`) |
| `banner` | `art` | 360×220 cover behind the banner copy |
| `artwork` block | `seed` + `height` + `variant` | a standalone band; `height` must be one of 120/144/160/180/200/240 |

The seed decides the picture, so the same screen always renders the same one.
Omitting the seed lets the renderer pick one from the screen's own context —
good enough for a reference screen, but name the seed whenever the picture
means something ("recipe-cover", not "img1").

The picture itself is the library's `image` component: the frame that holds
it, the shape and the rule around it, and the fill under it belong to the
component, and the drawing inside them is the pack's own. Two runs make that
work — `um-image--fluid` hands the frame its size from the place it stands
in, and `um-image--surface` stands it on the container surface rather than on
a recessed fill, because a drawing that is not opaque lets that surface show
through it. A picture that fills a card's cover takes neither: the card's own
edge is the shape, and a rule inside it would draw a second one a pixel or two
in. The banner is the one picture that is **not** the component's: it is a
wash behind the banner's copy, the banner's own edge is its frame, so it
stays the pack's own.

Two geometric rules catch most "the picture looks off" bugs — see
`docs/css-var-mapping.md` §5.3:

- A composition is drawn at the origin, so it must be **moved onto** the clip
  rect it belongs to. Composing it at the right size but the wrong position
  leaves only its top-left corner visible.
- A thumbnail that fills a card must not carry a corner radius of its own;
  the card's `border-radius` already rounds the corners, and a second radius
  renders at a different size.

And one that is not geometric at all: the picture's frame measures itself
from the outside in, like every box the library paints, so a rule around it
is drawn **inside** the height a block asks for. A standalone picture that
asked for 144px is 144px tall, rule included — two pixels shorter than a box
that drew its rule outside itself.
# Contributing a new component

A component is two files, and everything else about it is generated.

## Steps

1. **Create the directory** `components/<id>/`.
2. **Write `manifest.json`** — the contract. The schema is
   `schemas/component.schema.json`, and it is strict: `additionalProperties`
   is `false` everywhere, so an unexpected key is an error rather than a
   silently ignored field. Start from `components/button/manifest.json`.
3. **Write `style.css`** — the styles. Every value in it is `var(--um-*)`;
   a colour literal, a raw `border-radius` or a raw `font-size` fails the
   build. A `px` value has to be on the allowlist in
   `schemas/component-allowlist.json`, with a reason.
4. **Build and check**:

   ```
   ui-moods build-components   # assemble the stylesheet
   ui-moods build-docs         # generate the documentation page
   ui-moods build-types        # generate the type declarations
   ui-moods validate           # the gate
   ```

## Rules

- **The manifest is the only hand-written description.** The stylesheet, the
  documentation page, the type declarations and the catalogue are generated
  from it. Never hand-edit `components/um-components.css` or anything under
  `site/`.
- **A modifier the component's own stylesheet paints is a `variant`.** A
  quality hook that lives in the shared layer is a boolean `prop` instead —
  `um-button--glow` is a `glow: boolean`, because the glow belongs to the
  mood rather than to the button; `um-card--frosted` is a variant, because
  the card's own stylesheet paints it.
- **A class you advertise has to be painted.** The build checks every
  variant, size, part and state the manifest claims against the stylesheet,
  and a mismatch is an error.
- **A colour is never a literal.** If the component needs a colour the
  contract does not have, add a role to `tokens/roles.json` first and
  regenerate the themes.
- **A brand colour used as text takes `color-*-text`.** The raw `color-*` is
  a fill colour and is not guaranteed to read as text.
- **Interactive controls are real form elements.** The switch and the
  checkbox use `:checked` and `:disabled`, so the library needs no
  JavaScript. If a component cannot be expressed that way, say so in the
  manifest's `a11y.notes` rather than shipping a div that pretends to be a
  button.
- **Prefer a native element.** `details`, `dialog`, `input[type=date]`,
  `input[type=color]` and `scroll-snap` cover most of what a component
  library needs without a script.
