# UI Moods

**Style Specimen Registry & App Reference Library** — a library of named UI
styles ("moods") plus a protocol that lets AI agents consume them faithfully.
You pick a mood, bundle it into a self-contained prompt package, and hand it
to any coding agent together with your functional requirements. The agent
implements against the mood's design tokens and self-checks against its
acceptance checklist.

On top of the style registry there is a second layer: **industry app packs** —
real mobile product interfaces (fintech, health, commerce, delivery, travel,
education, social, fitness, music, workspace, logistics, real estate,
automotive, pet care) rendered from the same design tokens, so an agent can
copy a *layout and flow* as well as a *style*.

> The component layer is plain HTML and CSS classes — no build step, no
> runtime. A **Vue 3 package** sits on top of it (`ui-moods/vue`), generated
> from the same manifests, so a Vue project gets `UMButton` without giving up
> the plain-CSS path. Not a UI generator. No cloud service. Just files,
> tokens, and a clear contract for agents and for people.

## Why

Describing visual style in text is lossy: "frosted glass", "forest" and
"apple-style" mean different things to different models. UI Moods makes style
**referable**: `mood/glass@1.0.0` points to a concrete specimen, exact design
tokens, and a machine-readable acceptance checklist.

The same lossiness applies to *layout*: "a checkout screen" could be a bottom
sheet, a full page, or a drawer. App packs make that referable too —
`app/commerce@1.0.0` points to rendered screens whose structure is concrete.

## Quick start

```bash
# Clone first (GitHub distribution)
git clone <your-fork-or-repo-url> ui-moods
cd ui-moods
npm install

# Browse the library (moods + apps, searchable)
npx ui-moods serve

# Validate the registry
npx ui-moods validate

# Package one mood into a single prompt file
npx ui-moods bundle glass > glass.prompt.md
```

### Browsing it in a browser

`npx ui-moods serve` is a static file server, not a bundler: there is no
build step, no dev server, no hot reload — it serves the generated pages
straight out of the repository on <http://localhost:4173>.

| path | what it is |
| --- | --- |
| `/` | the registry home — the 32 moods and the 14 app packs, searchable |
| `/gallery.html` | the mood gallery — one card per mood |
| `/site/index.html` | the component documentation — one page per component, with a live theme picker |
| `/moods/<id>/specimen.html` | one mood's specimen |
| `/apps/<id>/screens/index.html` | one app pack's screens |

Every one of those pages carries the same nav bar, so the library can be
walked instead of typed: home → gallery → a specimen → the documentation, and
back out again. A specimen opens as a page, not inside a frame — a specimen in
a frame is a specimen whose lower half cannot be reached.

The chrome around those pages has a design system of its own:
`tools/lib/shell.css`, with `--shell-*` tokens of its own. It is **not** the
component layer — it never reads a `--um-*` role, so a host that installs the
library does not pick up the preview's skin by accident. One bone canvas, one
ink colour, one accent, structure drawn in hairlines, a thin scrollbar, and a
whole page that flips with the system's dark mode.

A link that leads nowhere is not a small thing in a preview; it is the journey
stopping. So `validate` resolves every link on every preview page — **9 319
of them** — against the paths the server actually serves, and fails on the
ones that lead nowhere.

Using the **component library** in your own project is a different door:

```html
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/button.css">
<link rel="stylesheet" href="themes/glass.css">
```

```html
<button class="um-button um-button--primary">Save</button>
```

The typefaces the moods declare are **self-hosted in `fonts/`** — the library
forbids a CDN, so the faces travel with the package instead of being fetched
from a font host. Link them before the stylesheet that uses them:

```html
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="themes/glass.css">
```

Without that line the theme still renders, in whatever typeface the machine
happens to have.

See [Using it in your own project](#using-it-in-your-own-project).

> Distribution model (v1): **GitHub-first, npm-ready**. `npx ui-moods …` works
> after `npm install` inside the cloned repository. The component library is
> also packaged for the registry — `css/`, `themes/`, `vue/` and `types/` are
> published, with an `exports` map for every public name — but the publish
> itself is not done yet. Release steps: `docs/release.md`.

> Windows PowerShell users: use `npx ui-moods bundle glass | Out-File -Encoding utf8 glass.prompt.md`
> so the prompt file is written as UTF-8.

## The two layers

| | Style specimen (`moods/`) | App pack (`apps/`) |
| --- | --- | --- |
| What it fixes | How it **looks** | How it **flows** |
| Unit | one mood = one style | one app = one industry |
| Files | `tokens.json` · `specimen.html` · `prompt.md` · `checklist.yaml` | `app.json` (screen data) · `screens/*.html` (generated) |
| Reference | `mood/<id>@<version>` | `app/<id>@<version>` |
| Reusability | any layout, in this style | a full product surface, in one style |

Both layers share one rule: **visual parameters come only from the mood's
tokens.** An app pack picks a mood (`app.json → "mood"`) and every screen it
renders inherits that mood's entire visual language.

The **component layer** (`components/` + `themes/`) sits underneath both: it
supplies the parts — button, input, badge, card — as plain CSS classes, and a
theme file decides what they look like. See
[The component library](#the-component-library).

## Status states, already solved

A status chip is the easiest thing to get wrong: the natural move is to write
`rgba(accent, 0.15)` over an accent fill, and then discover the label is
unreadable in a third of the moods.

Every mood therefore ships a **state layer**. `components.badge` and
`components.alert` each declare five states — `neutral`, `accent`, `ok`,
`warn`, `danger` — and each one names the fill, the foreground, the border and
the radius it is painted with. The layer is emitted as CSS variables, so an
agent paints a chip by writing a class, not by inventing an alpha:

```html
<span class="badge warn">Review</span>
<div class="notice danger"><span class="n-mark">Stop</span>…</div>
```

```css
.badge.warn {
  background: var(--mood-components-badge-warn-bg);
  border-color: var(--mood-components-badge-warn-border);
  color: var(--mood-components-badge-warn-fg);
}
```

The foreground is not a guess. `tools/lib/state-colors.mjs` derives one per
state from the mood's own palette and measures it: across the 32 moods, all
128 state pairs reach **at least 4.5:1**, and the derivation aims at 4.6:1 so
they keep a margin. `validate` enforces the same bar, so a mood that breaks the
rule cannot be published.

The component layer carries the same five states as `um-badge` — the filled
chip of the family — and reads the very same mood colours through
`--um-color-primary`, `--um-color-success`, `--um-color-warning` and
`--um-color-danger`. The two layers agree in every one of the 32 moods, so a
chip painted by the library and a chip painted by the mood layer are the same
colour, the same radius and the same size. The app packs use the library's.

The full mapping is documented in [`docs/css-var-mapping.md`](docs/css-var-mapping.md)
§3.1.

## The component library

A mood tells you how a style **looks**. It does not tell you how a button is
**built**. That gap is what `components/` closes: one implementation of the
common components, written once, that any mood can wear.

```html
<link rel="stylesheet" href="components/um-components.css">
<link rel="stylesheet" href="themes/glass.css">
```

```html
<button class="um-button um-button--primary">Save</button>
<span class="um-badge um-badge--soft-success">Synced</span>
```

Two links and one class. Which theme file is linked decides everything else —
swap `themes/glass.css` for `themes/ios.css` and the same markup becomes an
iOS control, with no other change.

### Switching a mood at runtime

Link every mood once, and the mood becomes an attribute on the document:

```html
<link rel="stylesheet" href="components/um-components.css">
<link rel="stylesheet" href="themes/all.css">
```

```js
document.documentElement.setAttribute('data-um-theme', 'night');
```

A document that names no mood gets **aurora**, the default: the combined sheet
carries a `:root` block of its own at the end, so a typo in a mood id lands on
the default rather than on whichever mood happened to be linked last.

`themes/all.css` carries all 32 moods — 124 KB, one request, gzipping to
20 KB. Each mood claims its own scope at a specificity one step
above `:root`, so the mood that matches the attribute wins the cascade
whatever order the files were linked in. **Switching costs no network
request at all.** Measured over 96 switches on the packaged build: a median of
0.4 ms, and every one of the 96 inside a single frame — the style is already
correct before the browser has a chance to paint.

`themes/switcher.js` is the same thing with the remembering attached, and it is
the only JavaScript a host has to load:

```html
<script src="themes/switcher.js"></script>
```

```js
UMTheme.set('night');     // apply a mood
UMTheme.get();            // the mood in force
UMTheme.cycle();          // the next one
UMTheme.list();           // the catalogue
```

It reads `?theme=` from the URL first (a link with `?theme=glass` shows
glass, whatever the last visit chose), remembers the choice in
`localStorage`, and follows another tab that changes it. It is
framework-agnostic on purpose: a Vue app, a React app and a plain HTML page
all call the same three lines.

It is also measured, because it is the one piece of the project that is
JavaScript and the one a host's own system leans on. `node tools/audit-render.mjs
switcher` loads the shipped file in a browser and asks it ten questions: does
setting a mood change what is painted, is a mood that does not exist refused
so that the page does not lose its variables, does the catalogue list every
mood and know which are dark, does cycling step, is the choice remembered,
does a page the switcher has never seen come up in the mood that was chosen,
does a link that names a mood win over the remembered one, does another tab's
change follow, is the change announced so that a picker can keep up, and does
a **bundled** host — the script moved into `/assets/`, no catalogue beside it,
no list inlined — still find every mood, still refuse a typo and still set a
mood. The run: **10 measurements, 0 failures**.

The catalogue is looked for beside the script first, then in a `themes/` folder
at the site root, and anywhere `UM_THEME_BASE` points. When none of them
answers, the switcher reads the moods out of the page's own stylesheets —
every theme file scopes itself with `[data-um-theme="<id>"]` — so a typo is
refused even in a host it has never seen.

### One mood per area

An area of your own system can wear a mood of its own. Name it, and the area
and everything under it wear it:

```html
<section data-um-theme="medical">
  <button class="um-button um-button--primary">Save</button>
</section>
```

An area paints its own surface, for the same reason the page does — the
document's page would otherwise show through it:

```css
[data-um-theme] {
  background: var(--um-bg-page);
  color: var(--um-text-regular);
}
```

An area that names a mood reads exactly as the document would wearing that
mood — measured for all 32, every role and every box. `ios` reads
`#007aff`, a 16px radius, 13px type and a 37.00px default-size button;
`medical` reads `#0e7c86`, an 8px radius, 14px type and a 38.00px button.
Switching the document afterwards does not disturb an area that names its
own mood.

The Vue bindings act on the document — `useTheme()` and `UMThemeSwitcher` —
while an area of your own names its mood by attribute, on the element that
wraps it.

### It reads from the right as well

`dir="rtl"` is a one-attribute change, and the library follows it. The sides of
a box are written logically — `border-inline-start`, `inset-inline-start`,
`margin-inline-start`, `text-align: start` — so the line that leads the panel
leads it in either direction. The shapes that point along the reading
direction — a chevron, an arrow, a check mark — turn with it, through one
number the library keeps for exactly this:

```css
:root { --um-mirror: 1; }
[dir="rtl"] { --um-mirror: -1; }
```

```html
<html dir="rtl">
```

Nothing else changes: no second stylesheet, no theme variant, no request. The
chevrons of the tree, the collapse, the cascader and the select follow
Element Plus's convention — 45° closed (▶), 135° open (▼).

A modifier class that *names* a side keeps it: `.um-drawer--left` is a drawer
on the left, in either direction, because the name is the contract.

The library is checked in both directions by a probe that renders every
example twice and holds the two readings against each other — and does the
same for the app packs' sixty screens: **8 053 boxes read in two directions,
zero failures, none unmeasurable**.

### The CSS is the product; Vue is a thin layer on top

Element Plus and Arco Design both ship framework components. This library is
built the other way round: the **CSS layer is the product**, and the manifest
is the source both layers are generated from. A `.um-button` is exactly
"an agent copies a class" — and the same split Element Plus uses, where
`theme-chalk` is plain CSS and the Vue components sit on top of it.

The Vue package therefore adds nothing of its own. Every wrapper renders the
same markup the documentation shows, exposes the props the manifest declares,
and lets the stylesheet decide what it looks like — so a page wearing a
mood looks the same whether it was written in HTML or in Vue.

```js
import { createApp } from "vue";
import UM from "ui-moods/vue";
import "ui-moods/components/um-components.css";
import "ui-moods/themes/all.css";

createApp(App).use(UM).mount("#app");
```

```html
<UMButton variant="primary" size="lg">Save</UMButton>
```

Every component is registered twice — `UMButton` and `um-button` — so a
template can use whichever reads better. The wrappers need no build step:
they are plain ES modules with render functions. See
[`docs/vue-components.md`](docs/vue-components.md) for the contract, and
`node tools/check-vue.mjs` for the check that keeps a wrapper honest.

Every value-bearing component answers to `v-model` as well as to its own prop:

```vue
<UMSwitch v-model="notify" />
<UMInput v-model="name" />
<UMRadioGroup v-model="plan">
  <UMRadio value="free">Free</UMRadio>
  <UMRadio value="pro">Pro</UMRadio>
</UMRadioGroup>
```

The binding is **additive**: a component keeps the prop it had — `checked` on
a switch, `value` on an input — and the binding wins when it is there. A
radio group owns the selection and its options follow it, through Vue's own
`provide`/`inject`.

A binding that cannot be written back is not a binding, so two instruments
hold it to that. `node tools/check-vue.mjs` compares each wrapper with its
manifest three ways: the events the wrapper declares are the events the
manifest declares, the events the manifest declares are the events the
wrapper emits, and every event a wrapper declares is somewhere in its source —
so a wrapper cannot promise an event it never fires. `node
tools/check-v-model.mjs` then uses the binding rather than looking at it: it
mounts a control, presses it, and asks what was published, in what order, and
with what value.

### Using it in your own project

Three ways, from the simplest to the smallest.

**Plain HTML — three links and a class.**

```html
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/button.css">
<link rel="stylesheet" href="themes/glass.css">

<style>
  body { background: var(--um-bg-page); color: var(--um-text-regular); }
</style>
```

`css/base.css` is linked once. It holds the layer constants, the one focus
treatment, the one disabled treatment and the box model. Then one file per
component you actually use — the same shape Element Plus ships
(`theme-chalk/base.css` plus `theme-chalk/el-button.css`).

The page behind the components is the host's: the library paints the
components and nothing else — it does not touch the host's body, on purpose —
so the host paints the page with the theme's own page colour. Without that
line the page stays the browser's white, and in the dark moods, where the
words are white, they vanish into it.

**The same thing, with a bundler.** The switcher is the package's entry, so a
host that builds can import it instead of loading a script — no global, no
script tag:

```js
import { setTheme, getTheme, listThemes } from "ui-moods";

setTheme("night");
```

It is safe to import where there is no document: the functions answer with
nothing instead of throwing, so the same code runs on the server.

**Vue 3 — the plugin, or the components one at a time.**

```js
import { createApp } from "vue";
import UM from "ui-moods/vue";
import "ui-moods/css/all.css";
import "ui-moods/themes/all.css";

createApp(App).use(UM).mount("#app");
```

Or, without the plugin, one component at a time:

```js
import { UMButton } from "ui-moods/vue/button";   // one component
import { UMButton, UMTag } from "ui-moods/vue";   // the whole library
```

**A mood that changes at runtime.**

```js
import { useTheme } from "ui-moods/vue";

const { theme, setTheme, themes } = useTheme();
```

Or, without Vue — the switcher is the only JavaScript a host has to load:

```html
<script src="themes/switcher.js"></script>
<script>UMTheme.set("night")</script>
```

**Where it comes from.** There is no registry to install from, so a host
installs the repository. Four paths, and each one has a catch worth knowing
before the first build.

*A clone.* `npm install` in the clone, then point your bundler at `css/`,
`themes/`, `vue/` and `types/` inside it. The CLI (`npx ui-moods serve`,
`npx ui-moods validate`) runs from the clone, where the generated pages live.

*A local path.* `npm install file:../ui-moods` **links** the repository rather
than copying it: npm creates a symlink and installs one package. The CLI still
works, because Node resolves `ajv` and `js-yaml` from the repository's own
`node_modules` — so the clone needs its own `npm install` once. Without it the
CLI stops at `Cannot find package 'ajv'`.

*A git dependency.* `npm install "git+file:///path/to/ui-moods"` copies the
repository, and the copy installs `ajv` and `js-yaml` with it. `vue` is a peer
dependency and npm does not install it: add it yourself, or the Vue wrappers
cannot be rendered. The copy carries no generated pages — the specimen pages,
the app screens and the documentation site are build output — so `validate`
inside a fresh copy reports them missing, one line each, with the command
that makes them. The copy carries the tools that make them, so a host can
build in place (`npx ui-moods build-specimen <id> ...`, `npx ui-moods
build-apps --all`, `npx ui-moods build-docs`) and `validate` then exits 0.
That was measured on this tree, not assumed: a copy of it builds and
validates clean.

*A tarball.* `npm pack` in the clone makes `ui-moods-1.1.1.tgz` — 706 files,
1.5 MB — and `npm install ./ui-moods-1.1.1.tgz` copies the library into the
host: `css/`, `themes/`, `vue/` and `types/`, with `ajv` and `js-yaml` beside
it. `vue` is a peer dependency, so the host brings its own. The tarball
carries no build output — the specimen pages, the app screens and the
documentation site are build products — but it carries the tools that make
them, so a host that wants them builds them in place: `npx ui-moods
build-specimen <id> ...`, `npx ui-moods build-apps --all`, `npx ui-moods
build-docs`.

It carries the instruments too: `npx ui-moods validate` and `npx ui-moods
audit-render <probe>` run in the host's own project, and they measure the
copy the host received. Measured: the same batch of instruments inside an
installed tarball — all green, and every reading identical to the
repository's.

**The short version of all of it** — install, theme, upgrade — is in
[`docs/host-guide.md`](./docs/host-guide.md). This section is the long version.

**What lands in your bundle.** `css/all.css` is the whole library, 531 KB
uncompressed (100 KB gzipped). If that is more than you use, link `css/base.css`
and one file per component instead. Both are published, and
`node tools/check-package.mjs` proves that every public name in
`package.json` resolves to a file that exists, that the Vue package imports
through those same names and renders, and that the split stylesheet is
byte-for-byte the stylesheet the whole sheet is cut from.

**And it does not touch the rest of your page.** The library's stylesheet names
only its own classes — `um-` and nothing else — so dropping it into a page you
already have changes nothing that was not asked to change: your headings keep
their margins, your buttons keep their padding, your grid keeps its columns.
The box model the library states is stated for the library's own components and
what is inside them, and not for the page around them.

That is a promise, so it is measured. `node tools/audit-render.mjs host` builds
a page that belongs to somebody else — a stylesheet with element selectors, its
own custom properties and its own colours — and loads it twice: once as it is,
and once with the library linked on top. The two are compared element by
element: every box, every colour, every edge. The run: **77 measurements, 0
failures**.

`validate` holds the same promise from the other side, without a browser: every
selector in the component layer has to start at one of the library's own
classes. The one rule that aims at the host's body — a locked loading holding
the page still — is named in `schemas/component-allowlist.json` with its
reason.

### The contract

`tokens/roles.json` is the single source of the variable vocabulary. It
declares **102 roles** (`--um-*`) and **77 contrast guarantees**, and every
theme file is generated from it.

The rules the component layer obeys, and `validate` enforces:

- **No literals.** The component CSS contains no colour, no raw
  `border-radius`, no raw `font-size`. Everything is `var(--um-*)`.
- **The shape is the mood's own.** The corner radii are mapped by what the
  thing is: an input takes the mood's input radius, a button its button
  radius, a panel its block radius, a card its card radius, a pill its badge
  radius. Nine of the thirty-two moods draw their buttons as pills, and the
  library now draws them that way too — before this, every mood's buttons
  were the same rounded rectangle, and the role named "large" was never
  larger than the one named "base".
- **No JavaScript.** The switch and the checkbox are real form elements; the
  state is `:checked` and `:disabled`.
- **Every theme defines every role.** A missing role is invisible in a
  screenshot of one theme and breaks the component in every other one.
- **Every guarantee holds in every theme.** 77 pairs × 32 themes = **2 464
  measurements**, all green.
- **The rendered pages hold too.** A probe loads every component's live
  examples, walks the whole document once per mood and measures what the
  browser actually painted: **61 568 measurements, zero failures**. A second
  probe measures the *geometry* — whether the boxes the browser laid out are
  the boxes the markup asked for — a third measures the app packs, and a
  fourth measures the *published* package: the same measurement against
  the split stylesheet, so a host that links one file per component is measured
  the same way as one that links the whole sheet.
- **Motion is a reader's choice.** 377 of the library's elements move when the
  reader does something. When the reader has asked the system for reduced
  motion, **none of them do**: the durations drop to a hundredth of a
  millisecond, which is short enough that nothing visibly moves and long
  enough that `transitionend` still fires. The probe measures both states in a
  browser, with the preference emulated where the media query reads it.
- **The boxes fit.** The library states its own box model for the elements it
  paints, so an input at `width: 100%` is as wide as its column and not a
  padding wider. A host's own layout is left alone.
- **A shape has its own bar.** Text is held to 4.5:1; a shape whose colour
  carries the meaning on its own is held to 3:1, and the `graphic` form of
  each status colour exists for it. The raw warning colour sits at 1.39:1 on
  a container — a timeline node nobody can see.
- **The library reads in both directions.** A side is written logically, so
  `dir="rtl"` moves it without a second stylesheet, and a shape that points
  along the reading direction turns with it. 8 053 boxes are read in two
  directions and not one of them fails to follow.

### How a colour is derived

The moods are 32 different design languages, so no fixed blend works for all
of them: a pastel brand colour has to travel a long way before it reads on its
own tint, and a near-black one overshoots immediately. The library therefore
**derives the blend from the contrast requirement** rather than guessing it.

Two naming choices matter:

- **`soft-N` instead of `light-N`.** Element Plus writes `light-3` as
  `mix(white, primary, 30%)`, which only holds for a light theme — on a dark
  mood a hover state would end up lighter than the page it sits on. Here
  `soft-N` is `mix(base, bg-page, N/10)`, so it always recedes *toward the
  page*, on a light theme and on a dark one.
- **`strong` instead of `dark-N`.** `strong` is `mix(base, text-primary, 0.2)`
  — it moves toward the text, so it deepens on a light theme and brightens on
  a dark one.

One formula, 32 moods.

Where a fixed blend cannot work, the library derives the foreground instead:
`color-primary-text` is the brand colour moved just far enough toward the text
colour to reach 4.5:1 **on the page, on a floating overlay and inside a
container at once**. The brutal mood is the reason: a bright yellow is
readable as a fill and unreadable as text.

### The library is stricter than the moods

A mood's `colors.muted` is chosen for looks, and in 20 of the 32 moods it sits
below 4.5:1 as text. The library does not change the mood. It derives
`text-secondary` from it — moved toward the text colour just far enough to
read — and every muted role in the component layer uses that instead.

The same holds for the disabled state. A disabled label is faded toward the
surface it sits on, but only as far as 2:1 allows, and the surface it fades
toward is the **flattened** one: a translucent fill over a translucent
container is a colour that neither token names on its own. Measured against
the fill alone, a disabled label in the frosted themes sits at 1.56:1 —
invisible. Measured against the real surface, it reads.

### Where it is

- `components/<id>/manifest.json` — **the contract.** One file per component:
  its variants, sizes, states, parts, props, accessibility and its live
  examples.
- `components/<id>/style.css` — that component's styles.
- `components/um-components.css` — the assembled stylesheet (generated).
- `css/` — **the same stylesheet, cut into pieces** (generated): `base.css`
  once, then one file per component, plus `all.css` for a host that wants one
  file.
- `site/` — the **documentation site** (generated): an overview plus one page
  per component, with the examples, the API tables and the class list. Each
  component page carries a right-hand rail that switches the skin (all 32,
  instantly) and outlines the page, a banner showing the component in the
  skin in force, the source of every example behind one button, and the same
  component drawn in all 32 skins side by side at the foot. The chrome's own
  source is `tools/site/site.css` and `tools/site/site.js`; the generator
  copies it into `site/assets/`.
- `types/index.d.ts` — the type declarations (generated).
- `vue/components/<id>.js` — the **Vue 3 wrappers**, one per component.
- `vue/components/index.js` — the barrel and the plugin (generated).
- `themes/<id>.css` — 32 generated theme files, variables only.
- `themes/all.css` — all 32 moods in one sheet, switched by attribute.
- `themes/switcher.js` — the runtime switcher (optional, framework-agnostic).
- `tokens/roles.json` — the role contract.

### One file in, four things out

The manifest is the only hand-written description of a component. Everything
else is generated from it:

```
components/<id>/manifest.json
   ├── →  components/um-components.css   (the styles)
   ├── →  css/base.css + css/<id>.css    (the same styles, cut into pieces)
   ├── →  site/component/<id>.html        (the documentation page)
   ├── →  types/index.d.ts                (the type declarations)
   ├── →  vue/components/index.js         (the Vue barrel and plugin)
   └── →  components/index.json           (the catalogue)
```

That is the difference between a component library and a folder of CSS. A
hand-written documentation page is a second copy of the component, and the two
copies drift; here they cannot, because there is only one copy.

It also means the manifest is **framework-neutral**: a CSS generator reads the
class names, and a component generator reads the variant and prop names. The
same file describes the plain-HTML library and the Vue 3 wrapper — the way
Element Plus ships `theme-chalk` separately from its Vue components, and Arco
ships `theme.css` separately from its React ones.

`validate` enforces the agreement: a manifest that advertises a variant the
stylesheet never paints is an error, and a stylesheet that is out of date with
its partials is an error too. `node tools/check-vue.mjs` enforces the same
agreement for the wrappers: it mounts every wrapper with
`@vue/server-renderer` and compares the rendered markup with the manifest —
the props, the classes, the parts.

An example may also say that it is a **frame** — that it shows something drawn
over the page: a drawer, a mask, a button that floats in a corner. Those are
drawn fixed, against the viewport, and a picture that lands on the page that is
showing it is not a picture. Measured, the drawer's example covered the
right-hand side of the site and 18 816 square pixels of the header — the theme
picker with it — and the loading mask covered the whole viewport, all
1 152 000 square pixels of it, header included. The frame becomes the
containing block for what is fixed, so the overlay is drawn inside the picture
it belongs to, and the frame is given the height of the screen it would have
been over. Three examples are framed today: the drawer, the mask and the
button that floats. Every one of them now stays inside its own frame, with
**0 square pixels** outside it — and `node tools/audit-render.mjs frames`
asks that of every component's page, so a new component that is drawn over
the page cannot land on the site without the probe saying so.

### Where it is going

`docs/component-parity.md` holds the full checklist against Element Plus: 7
categories, 82 components, and what this repository covers today. All 82 are
covered, and the two places where the answer is not "the same as EP's" are
written down rather than glossed over.

### What is in the library now

**90 component manifests, covering all 82 of Element Plus's components** — one
manifest can cover more than one native control, two of them are forms EP
does not list separately, and seven are the row layout, the banner, the
conversation, the week of days, the code block, the phone's status bar and the
foot of a page that EP does not have at all:

| Manifest | Covers | Element Plus |
| --- | --- | --- |
| `input` | `um-input`, `um-textarea`, `um-select` | Input, Select |
| `field` | `um-field`, `um-field__label`, `um-field__message` | Form, Form Item |
| `list` | `um-list`, `um-list__item`, `um-list__body` | — Element Plus has no list |
| `banner` | `um-banner`, `um-banner__content`, `um-banner__figure` | — Element Plus has no banner |
| `chat` | `um-chat`, `um-chat__item`, `um-chat__bubble` | — Element Plus has no chat |
| `date-strip` | `um-date-strip`, `um-date-strip__day`, `um-date-strip__number` | — Element Plus has no date strip |
| `code` | `um-code`, `um-code__line`, `um-code__line--keyword` | — Element Plus has no code block |
| `status-bar` | `um-status-bar`, `um-status-bar__clock`, `um-status-bar__icons` | — Element Plus has no status bar |
| `footer` | `um-footer`, `um-footer__brand`, `um-footer__links` | — Element Plus has no footer |
| the other 81 | one each | one each |

- **Basic** — border, color, container, footer, icon, layout, link, scrollbar,
  space, splitter, status-bar, typography, text, config-provider
- **Form** — button, input, field, checkbox, checkbox-group, radio, radio-group,
  switch, slider, rate, input-number, upload, date-picker, date-time-picker,
  time-picker, time-select, autocomplete, color-picker, color-picker-panel,
  date-picker-panel, mention, input-tag, input-otp, tree-select
- **Data** — avatar, badge, banner, calendar, card, carousel, chat, code,
  collapse, date-strip, descriptions, empty, image, infinite-scroll, list,
  pagination, progress, result, skeleton, statistic, table, virtual-table, tag,
  timeline, tour, tree, virtual-tree, segmented, transfer, cascader
- **Navigation** — affix, anchor, backtop, breadcrumb, dropdown, menu,
  page-header, steps, tabs, pagination
- **Feedback** — alert, dialog, drawer, loading, message, message-box,
  notification, popconfirm, popover, tooltip

[`docs/component-parity.md`](./docs/component-parity.md) lists all 82 against
what is here.

Each of them has a Vue 3 wrapper, so the library is usable from plain HTML and
from a Vue project with the same markup underneath.

## Using with an AI agent

The shortest path, in four steps:

1. Pick a mood — browse the library or `moods/` (e.g. `glass`).
2. `npx ui-moods bundle glass > glass.prompt.md`
3. Send `glass.prompt.md` + your functional requirements to the agent.
4. The agent implements from the tokens and self-checks the checklist.

### Three ways to integrate

| Way | What you do | Best for |
| --- | --- | --- |
| **A · Bundle** | `npx ui-moods bundle glass` → paste the prompt package into Cursor / Claude / Codex | One-off use; fastest |
| **B · Repo reference** | clone / submodule / npm-depend on this repo; write `style: mood/glass@1.0.0` in your prompt; make sure the agent can read `AGENTS.md` and `moods/glass/` | Long-lived projects; reproducible styles |
| **C · Tokens only** | copy `tokens.json` (optionally with `prompt.md`) | You only want the palette/radii, not the full character |

### Ordering template

```
Use mood/glass@1.0.0 from ui-moods for the visual style.
Build: <functional requirement, e.g. settings page with profile form>
Rules: colors/radii/spacing/effects only from that mood's tokens;
run through its checklist before delivery; cite the mood version in your summary.
```

If you are using the bundle, paste `glass.prompt.md` first, then the
requirement. Agents should follow [AGENTS.md](./AGENTS.md) when working inside
this repository.

Ready-to-copy examples live in [`examples/`](./examples) (bundle usage and
repository-reference usage).

## Repository layout

```
ui-moods/
├─ moods/<id>/        # specimen.html + tokens.json + prompt.md + checklist.yaml
├─ apps/<id>/         # app.json (screen data) + screens/*.html (generated)
├─ components/<id>/   # manifest.json + style.css  (one directory per component)
├─ css/               # the stylesheet cut into pieces: base.css + one per component
├─ themes/<id>.css    # 32 generated theme files (variables only)
├─ themes/all.css     # all 32 moods in one sheet, switched by attribute
├─ themes/switcher.js # the runtime switcher (optional, framework-agnostic)
├─ site/              # generated documentation site (one page per component)
├─ vue/               # the Vue 3 package: index.js · components/<id>.js · lib/
├─ type-tests/        # type-level assertions (the bindings, at compile time)
├─ types/             # generated type declarations
├─ tokens/            # roles.json — the component layer's role contract
├─ schemas/           # tokens.schema.json · checklist.schema.json · allowlist.json
├─ templates/
│  ├─ mood/           # specimen shell + sections/*.html partials
│  └─ app/            # app.css (shared screen stylesheet)
├─ tools/             # cli · build-specimen · build-apps · build-themes
│                     # · build-components · build-dist · build-docs · build-types
│                     # · build-vue · validate · check-vue · check-component
│                     # · check-package · check-v-model · audit-contrast
│                     # · audit-render · audit-empty-parts · verify-themes
│                     # · serve · scaffold
│                     # · probe/ (the measuring instruments:
│                     #   contrast · geometry · motion · package · validity
│                     #   · state · rtl · keyboard · a11y · frames
│                     #   · switcher · moods · apps · apps-keyboard
│                     #   · apps-a11y · host · mood-measure · gradient-measure)
├─ docs/              # mapping convention · checklist semantics · parity checklist
│                     # · contribution guide · vue-components · known gaps
├─ AGENTS.md          # protocol for AI agents
├─ moods.json         # style registry index
└─ apps.json          # app registry index
```

### A mood is four files

- `specimen.html` — human-facing visual truth, generated from tokens
  (never hand-edit; run `ui-moods build-specimen <id>`). Assembled from
  `templates/mood/specimen.html` plus the 28 section partials in
  `templates/mood/sections/` (palette & type, logo & buttons, cards & table,
  navigation, hero, forms, data display, charts, stats, feedback, layouts,
  tabs, timeline, user, media, pricing, testimonials, FAQ, footer, ecommerce,
  dashboard, settings, onboarding, chat, content, calendar, kanban, component
  states).
  A section can ask for a picture with `{{art:seed}}` — it is drawn from the
  mood's tokens at build time.
- `tokens.json` — the single source of truth for colors, type, radii, borders,
  effects, shadows, spacing and motion.
- `prompt.md` — short semantic description (English first).
- `checklist.yaml` — machine-readable acceptance criteria.

### An app pack is two things

- `app.json` — the screen definitions: a list of screens, each an ordered
  list of **blocks** (47 block types: `list`, `statGrid`, `bars`, `form`,
  `order`, `timeline`, `chat`, `map`, …). Pure data, no HTML.
- `screens/*.html` — the rendered result (generated; run
  `ui-moods build-apps <id>`). Each screen is a self-contained HTML file with
  the mood's tokens inlined.
- `screens/index.html` — the pack's own cover page (generated): a cover
  artwork plus one card per screen, each with a code-drawn miniature phone.

Every block type the packs use stands on the component layer now — the table
says which one, and [`docs/app-migration-notes.md`](./docs/app-migration-notes.md)
says what that did to the screens, measured pixel by pixel.

### There are no image assets

The library ships no photographs. Every picture — a product shot, a dish, an
album cover, a gallery thumbnail — is **drawn by code** from the mood's own
tokens, by `tools/lib/artwork.mjs`. A seed picks a composition family
(`mesh`, `strata`, `orbit`, `waves`, `arch`, `rings`, `petal`, …) and a
deterministic layout, so the same screen always renders the same picture and
every mood gets its own set of covers.

App screens reach it through the `artwork` block and the `art` / `artSeed`
props on `card`, `mediaGrid`, `carousel`, `list` and `banner`. The gallery
draws a miniature UI scene for each mood card and a miniature phone for each
app card — live in the browser, not a stored image — and each app pack's
`index.html` repeats the miniature phone per screen.

## Validation guarantees

`ui-moods validate` checks, per mood:

- `tokens.json` / `checklist.yaml` conform to the schemas;
- `components` references resolve and leaves are token refs or allowlisted
  keywords;
- the **state layer** is complete: `components.badge` and `components.alert`
  each declare all five states (`neutral` `accent` `ok` `warn` `danger`), and
  every state's foreground reaches 4.5:1 against its fill;
- the generated specimen's CSS variables exactly match the tokens;
- no color literals or off-allowlist magic numbers outside the token block;
- **no raw `border-radius` literals** — radii must resolve to `var(--mood-radii-*)`;
- the generated file has **no unreplaced `{{placeholder}}`** and no block-level
  content inside `<head>` — so a build bug cannot ship a silently broken page;
- WCAG contrast assertions pass (translucent colors are composited first).

And per app pack:

- `app.json` parses, ids are unique, the referenced mood exists;
- every block type is known to the renderer;
- each rendered screen exists, carries the mood token block, contains no
  `<script>`, no color literals and no raw radius literals.

It also checks registry coherence: every directory on disk is registered in
`moods.json` / `apps.json`, and every registered id exists on disk.

And for the component library:

- the component CSS reads only variables the contract declares, and declares
  every layer constant it needs;
- the component CSS contains **no colour literal**, **no raw `border-radius`**
  and **no raw `font-size`**;
- every `px` in the component layer is on the allowlist in
  `schemas/component-allowlist.json`, with a stated reason;
- **every theme defines every role** in the contract, and defines nothing
  that is not in it;
- every contrast guarantee in the contract holds in every theme — 77 pairs ×
  32 themes = 2 464 measurements;
- every Vue wrapper agrees with the manifest it was written from — the props
  are the manifest's props, and every class it paints is a class the
  stylesheet declares;
- every public name in the package resolves, through the package's own
  `exports`, to a file that exists **and is in the tarball** — and every entry
  that declares `types` points at a file that exists, because a TypeScript
  consumer resolves the types field and not the default one;
- **no custom property inside a selector** — a custom property is substituted
  into a declaration, never into a selector, so a selector that reads one is
  a rule the browser throws away whole, and the state it was to paint never
  appears on the screen;
- every declaration compiles — `tsc --noEmit` over `types/`, `vue/` and the
  switcher;
- the component browser lists exactly the themes that exist.

The rendered library is measured in a headless browser by
`node tools/audit-render.mjs`, one probe per question:

| probe | question | current run |
| --- | --- | --- |
| `contrast` | do the colours read? | 61 568 measurements, 0 failures |
| `geometry` | are the boxes where the markup asked for them? | 141 344 measurements, 0 failures |
| `package` | does the published split stylesheet measure the same? | 61 568 measurements, 0 failures |
| `motion` | does the library stop moving when the reader asks? | 4 789 measurements, 0 failures |
| `validity` | did the browser keep every rule the library declared? | 2 080 rules, 0 failures |
| `state` | does a selected thing look different from an unselected one? | 47 states, 0 failures |
| `rtl` | does the library still read from the right? | 8 053 boxes, 0 failures |
| `keyboard` | can a reader who never touches a mouse find it, name it, and see where they are? | 45 824 measurements, 0 failures |
| `a11y` | does the markup hold together — do the names point at something that is there? | 1 204 measurements, 0 failures |
| `frames` | do the overlays stay inside the example they belong to? | 3 overlays, 0 failures |
| `switcher` | does the one piece of JavaScript the project ships do what it says? | 10 measurements, 0 failures |
| `host` | does the library change the host's own page? | 77 measurements, 0 failures |
| `moods` | do the thirty-two specimen pages read? | 45 566 measurements, 0 failures |
| `apps` | do the sixty app screens read? | 3 336 measurements, 0 failures |
| `apps-keyboard` | can the keyboard reach the controls on the sixty app screens? | 1 726 measurements, 0 failures |
| `apps-a11y` | does the markup on the sixty app screens hold together? | 457 measurements, 0 failures |

Beside them sits one more instrument, which asks a different question: not
"can this be read" but "is this the same picture as before".
`node tools/app-pixels.mjs shot <dir>` photographs every app screen and
`node tools/app-pixels.mjs diff <a> <b>` compares two sets of those
photographs pixel by pixel — the net a migration onto the component layer is
checked against.

And a third, which asks a question the probes above were not built to ask:
`node tools/axe-audit.mjs` runs **axe-core** over every page the repository
serves — the ninety component pages, the site's own overview, the
thirty-two specimens and the sixty app screens, plus the site's chrome in all
thirty-two moods and the preview shell's two pages in both colour schemes. The probes ask six questions about the markup and get the
answers right; axe asks several hundred, and the difference is not a number.
It found a chip on the brand fill whose label was **1.37:1** — the page named
a variable that no mood declares, so the browser dropped the declaration and
the word fell back to the colour it inherited. It found **thirty-four faint
words on every specimen**, faded with `opacity` to 3.83:1 where the mood's own
secondary-text role reads at 4.55:1. It found the secondary-text role's
contract naming three surfaces while the library paints that role on more than
that, which put it at **3.07:1 in four of the frosted moods**. The findings
that are design rather than defect — a watermark that reads at 4.5:1 is not a
watermark — are written down in `schemas/a11y-allowlist.json`, with the reason
next to the rule, and the audit prints how many nodes each of them accounted
for. An entry that accepted nothing is reported as stale, because an
allowlist that describes a problem that is no longer there is a bug in itself.

And a fourth, which asks the questions the markup cannot answer: **what does
the page do when a reader uses it?**
`node tools/shell-audit.mjs` drives the preview shell the way a reader drives
it — the real Tab key, the real arrow keys, a 320- and a 640-pixel viewport,
and a registry that is really not there — and asks eleven things of the two
pages a reader meets first:

| question | what it found |
| --- | --- |
| Does every stop in the tab order draw a focus ring, and is it visible while it has the focus? | the search field's ring was eaten by its own `outline: none` — **one stop in forty had no ring at all** |
| Is the focused control actually on the screen? | a control can be fully opaque and still sit above the fold — the skip link was one of them |
| Is the segmented control a real tablist — `aria-controls` that resolves, arrow keys that move, one stop in the tab order? | it claimed `role="tab"` and had neither a panel nor a key handler |
| Is each mood's tokens fetched once, or once per feature? | the page asked for **every file twice** — 64 requests where 32 would do |
| At 320 pixels, does anything stick out of the page? | it did, by 370 pixels, once the top bar stopped fitting |
| When the registry cannot be read, does the page say so? | it said nothing, and sat there with four dashes |
| Is the count of results announced when it changes? | it was not |
| Can a keyboard reader get past the top of the page in one action? | the skin wall is thirty-two links: **the first card was forty-two Tab presses away** |
| Does a filtered page offer a way back? | it said "没有匹配的风格" and left the reader to guess how to undo it |
| Can a reader get back to the top of a long page? | there was no way back at all |
| Does the page hold at 200% text? | it is now checked at 640 pixels as well |

The first version of the third check was wrong, and the instrument caught
itself being wrong: a second `fetch()` of the same file never appears in the
browser's resource timeline, because it is served from the cache. A page that
asks for a file twice looks exactly like one that asks once. So the fetches
are counted at the door instead — a wrapper installed before any page script
runs, which counts and otherwise keeps its hands to itself.
And a fifth, which asks the question the card's own stylesheet answers in one
sentence: **an empty part takes no space.**
`node tools/audit-empty-parts.mjs` renders every one of the ninety Vue
wrappers with nothing in it, asks the browser what each part actually
occupies, and reports the parts that stand there with nothing to say. The Vue
layer writes every part out, because the host may fill any of them — so the
rule is the stylesheet's to keep, and the stylesheet can only keep it if the
part is *empty*, and an empty string is still a child node. The audit found
four that were not: the card's header and footer, the drawer's footer and the
colour picker's footer, each of them a strip with a rule and nothing under it.
The parts that are *meant* to stand empty — a shape the library draws, a box
the component is made of, a space the host is expected to fill — are named in
`schemas/empty-parts-allowlist.json` with the reason next to each one, and
`validate` fails on anything else.

And one more, which asks a question about the **documents** rather than the
rendered result: `node tools/doc-links-check.mjs`. Every relative link in the
documents that ship with the package — the README, `AGENTS.md`, the files
under `docs/` and the files under `examples/` — has to point at a file that
is there. A link that points
at nothing is a broken promise, and it is the kind of thing that survives for
years because nobody follows it. `validate` fails on it.

**82 relative links in 22 documents, 0 broken.**

And the other half of that question: `node tools/package-links-check.mjs`. A
link can resolve in the repository and still be a dead end for a host, if the
file behind it is not in the package — the reader follows it inside
`node_modules` and finds nothing, with no clone beside it to look in. So
every relative link in a shipped document has to point at a file the package
carries, or at a build product the package's own tools can make (the
specimen pages, the app screens, the documentation site). The package caught
this one: it carried the README and the host guide, and both of them pointed
at `./AGENTS.md` and `./reports/m3`, which it did not carry. `validate` fails
on a dead end.

**82 links that point at a file that is there: 36 ship, 46 are build output,
0 dead ends.**

And the third of that family, which asks about the **preview** rather than the
documents: `node tools/preview-links-check.mjs`. The preview is where a reader
walks the library — the registry home, the mood gallery, the documentation,
the thirty-two specimens — and every link on those pages has to reach a page
the server can answer with. The links are resolved the way a browser resolves
them: against the path the page is *served* at, not the path it sits at on
disk, and against the same rule the server itself uses, so the check cannot
pass a link the server would answer with 404.

That check earned its place the moment it was written: the overview page's
sidebar linked one directory too high, and all ninety of its links came back
404.

**9 311 links on 125 preview pages, all of them reach a page.**

Every probe exits 0 when it found nothing, 1 when it found something, and 2
when the run itself went wrong — so it can be a step in a pipeline rather
than a ritual.

And a fourth, which checks the probes rather than the library:
`node tools/paint-model-audit.mjs`. An element with `opacity` is not painted
like a colour with alpha: the browser paints the element and everything under
it into a buffer and paints that buffer onto the page at that opacity, so a
word inside the buffer is dimmed together with the surface it stands on. A
probe that reads a colour and a background and divides their luminances sees
none of that — which is how the specimen's faded labels passed every contrast
check in this repository while standing at 1.4:1 on the page.

So the model is checked against the browser's own pixels. A page paints ten
cases — flat, one group, two groups, a group inside a group, a group inside a
group inside a group, translucent fills, translucent ink — the probe's own
chain builder and paint model say what each of them should look like, and the
camera says what they do look like. The two agree to within **1.75 of 255** on
every channel, which is the rounding a browser does when it composites in
eight bits. Ten cases, zero differences.

And a fifth, which asks the question the cascade cannot answer:
`node tools/pixel-contrast-audit.mjs`. Every other contrast probe in this
repository reads the cascade: it walks an element's ancestors, collects their
fills and their opacities, and divides the text's colour by the surface it
lands on. That is right for every surface the library paints itself — and
blind to one thing, a **sibling**. An absolutely positioned picture drawn
over the panel is not in the text's ancestor chain, so the model never sees
it, and the contrast it reports is the contrast of the text on the bare
panel rather than on what is really under the words.

So this one asks the camera. It photographs every page twice — once as it is,
once with every word made transparent — and the difference between the two
pictures is the ink. The pixels around the ink are the surface the words
really stand on, and that is what it divides. It found the app packs'
banner: a generated picture behind the words, washed with sixty percent of
the brand fill, which lifted the fill away from the colour the words were
contracted against — **2.73:1** where the fill's own contract promised 7:1.
It found the map's own mark, an SVG with no size of its own, which filled the
map and lay over the label in the label's own colour: where the two crossed,
the words were gone.

The pixels around the ink are not all one colour — the surface itself, the edge
of a decoration, the shoulder of a glow leaking out of the pill next to it. A
handful of pixels of a glow's shoulder are not a surface, so the pixels are
gathered into groups of near-identical colour and a group counts as a surface
when it holds a real share of them; the word's own antialiasing is left out
the same way, because the two photographs differ by a single unit along a
glyph's edge and a pixel that differs at all is the word. Without that, a
caption on a dark card read **4.34:1** because twelve pixels of a neighbour's
glow were taken for the card's colour; on the card's own colour it is
**4.55:1**.

The findings that are design rather than defect are written down in
`schemas/a11y-allowlist.json`, the same file the axe audit reads, with the
reason next to the rule; an inactive control is exempt by WCAG's own rule,
and the audit says how many words it let go for that.

The last two measure the **mood layer** — the specimens and the app packs,
which are painted with a mood's own tokens rather than with the library's
roles. `moods` found 4 402 unreadable spots on its first run and `apps`
1 106; **both are at zero now**. The last nineteen were the words that stood on
an accent glow through a translucent card — a card that holds a word now paints
its own flattened colour, in one layer, so the glow cannot reach the word. See
[docs/css-var-mapping.md §3.0](docs/css-var-mapping.md) for what the mood
layer derives and why, and
[docs/known-gaps.md](docs/known-gaps.md) for the gaps that are still outside
the measurement.

### The keyboard is measured too

The other probes look at the picture. The picture can be perfect while
the keyboard is useless: the colours are right, the boxes are where the
markup asked for them, the selected star is brighter than the unselected one
— and the focus ring is never painted, the button has no accessible name,
and a control that announces itself as an option sits outside the tab order
so the keyboard can never reach it. A reader with a keyboard would call that
library unusable, and every other instrument would say it was fine.

So the library has an instrument for the keyboard as well. It asks three
questions of every focusable control in every component's live examples:

1. **Is it named?** — a screen reader has to be able to say what it is.
2. **Is it reachable?** — the Tab key has to get there, and a control that
   claims an interactive role has to be in the tab order to keep that claim.
3. **Is it visible?** — when it has the focus, the reader has to see it, and
   the ring has to read against whatever it sits on at 3:1, which is what
   WCAG 2.2 asks of a non-text indicator.

The probe presses a real Tab key before it measures, because the browser
only paints a `:focus-visible` ring when the reader's last interaction was
a keypress — and a probe that focused things with a script would be asking
the browser a question it will answer "no" to, and blaming the library for
the answer. When the browser will not play along, the probe falls back to
the stylesheet instead of reporting a library as broken.

```bash
node tools/audit-render.mjs keyboard
```

It found **7 475 failures** in four classes the first time it ran, and all four
are fixed: the focus ring was painted in the raw brand colour, which in several
moods did not read against the surface it sat on; a number of controls had no
ring of the library's own; a few fields had no name; and two components put
an interactive role on a wrapper while the real control was a radio inside
it. It reads 44 480 measurements and **0 failures** now, and it reads them in
a browser that has been told a real Tab key was pressed — a probe that
focused things with a script would ask the browser a question it answers
"no" to, and blame the library for the answer.

The app packs are measured by the same instrument now. The chrome alone put
three hundred and ninety-five real controls on the sixty screens, and a real
control that cannot be reached, or cannot be named, or cannot be seen when it
has the focus, is worse than the span it replaced: the span at least made no
promise. So `node tools/audit-render.mjs apps-keyboard` asks the same three
questions of the screens themselves — the screen is the page being measured,
not a copy of it in a frame, so the browser is in keyboard mode in the very
document a reader would meet.

It found **16 controls with no name** on the first run: thirteen search fields
and three floating buttons, all of them the pack's own words rather than the
library's. The search field's name says what the control is and its
placeholder still says what to look for in it; the floating button carries the
word the screen's own action carries. The run today: **801 controls the
keyboard can reach, 789 that say what they are, 789 that show the focus.**

The fixes were measured, not asserted: the ring has a role of its own
(`--um-focus-ring`) with the surfaces it can land on written into the
contract; thirteen components that painted no ring of their own have one; the
virtual select's rows and the tabs' labels no longer claim a role the keyboard
cannot reach; and every focusable thing the probe found is named.

### The markup is measured too

Reachability and naming are two questions. The markup itself is a third, and
the worst of it is invisible to both: a name that points at nothing, an id
written down twice, a role the reader's software has never heard of, a control
the keyboard can walk into inside an `aria-hidden` tree.

`node tools/audit-render.mjs a11y` asks the browser about the **markup** of
every component's documentation page — the whole page, not one example at a
time, because an id written down in two examples of the same component is one
page with two elements of the same name. It asks six questions:

1. **Does a reference point at anything?** `aria-labelledby`, `aria-describedby`,
   `aria-controls`, `aria-owns`, `aria-activedescendant`, a label's `for` and a
   table's `headers` all name another element by its id, and the browser drops
   the whole attribute when the id is not there.
2. **Does the name point at something the reader can see?** Only this one
   reference is held to it: a name is computed from what is visible, so an
   `aria-labelledby` that points at a hidden element gives an empty name. The
   others are not names — an `aria-describedby` pointing at a tooltip that is
   closed, an `aria-controls` pointing at a panel that is not open, a label's
   `for` pointing at the radio hidden behind the stars it draws — and those are
   how those things are written down.
3. **Is an id written down twice?** The second one wins, so the first element
   that pointed at it points at the wrong thing.
4. **Is the role a role?** A role the reader's software does not know is
   announced as no role at all.
5. **Is there a control inside an `aria-hidden` tree?** It is focusable and
   invisible to the reader at the same time.
6. **Does a role that has to be named have a name?** A dialog, an alert
   dialog, a progress bar and a meter are named by their author — their own
   text is the content, not the name. A tooltip is the exception: ARIA lets a
   tooltip be named by what it says.

It found **6 failures** on its first run, and all six are fixed: two examples
of the date picker wrote the same two ids, so the second month's grid was
announced with the first month's name; and the four progress bars in the
progress page had no name at all, because a progress bar cannot be named by
its own text. The drawer had a fourth kind of failure, which a page probe
cannot see: the Vue wrapper named the panel with its own title even when the
header was switched off, so the panel became a landmark with no name. The Vue
check now looks for that — in every shape a wrapper can take, with each
boolean switched off as well as on.

The run today: **1 204 measurements, 0 failures**, over all 90 pages. The app
packs are measured by the same instrument — `node tools/audit-render.mjs
apps-a11y` reads the sixty screens themselves, **457 measurements, 0
failures**.

### The colour behind a word is measured too

A gradient is not a colour. The probe that reads the specimens could not name
the colour a word was standing on when that colour was a gradient, so it
skipped the word and counted it as unmeasurable — two hundred and twenty-nine
words on the thirty-two specimens, six hundred and forty places: a hero's
title on its own gradient, a card's caption, a stat's label. Nobody had ever
measured them. A library can be perfect everywhere else and unreadable in
exactly those places, and every other instrument would say it was fine.

The first attempt was to paint the gradient again into a canvas and read the
pixel back, on the grounds that the browser is the one that paints
gradients. It is, and that was the problem: **a canvas does not paint a
gradient the way a stylesheet paints one.** A stylesheet interpolates a
gradient in premultiplied alpha — the colour travels with the alpha, so a
gradient that fades out keeps its hue — while the canvas interpolates the same
stops in straight alpha. For opaque gradients the two pictures agree to
within one unit; for the semi-transparent ones, which is what the moods are
made of, they differ by up to sixty. The numbers were plausible and they were
wrong.

So the gradient is evaluated the way the specification says: one parameter,
from 0 at its centre to 1 at its edge — the distance along the line for a
linear gradient, the distance from the centre for a radial one — the stops sit
on that parameter, and the colours between them are interpolated in
premultiplied alpha. The geometry is worked out here: the line's direction and
length, the radial's centre and radius. The browser's ellipse was measured
rather than remembered — it is √2 times the farthest corner's own offsets,
which puts that corner at forty-five degrees in the ellipse's space.

The proof is the browser's own pixels. Ten gradient forms — opaque and
semi-transparent, linear and radial, repeating with range stops — were
sampled at three thousand points each, and the module's answer was compared
with the pixel Chrome actually painted: **30 000 points, no disagreement
beyond one unit**. Then end to end, on the specimens themselves: the page is
loaded, the words are made invisible without taking their backgrounds with
them, the page is screenshotted, and the PNG is decoded and read. The probe's
number and the browser's pixel agree.

What that found was two things about the probe and one about the specimens.

The probe was using a box's background for points that lay **outside** that
box: a word that runs past the edge of the card it is in is standing on the
page, not on the card. It was also measuring the **line box** rather than the
letters — a line box is taller than the words in it, and a word whose line
box hangs over the edge of a coloured block was reported as standing on the
page when it was standing on the block. Both were found by the pixel check,
and both are fixed: the letters' own extent is measured from the browser's
font metrics, and the browser paints backgrounds over whole pixels, so the
probe asks the same question the painter answers.

The specimens were being measured at a phone's width, and at that width they
come apart: the navigation does not wrap, the hero's second column collapses
to fifteen pixels, and the calendar's event blocks are too narrow for their
own text. The probe was measuring wreckage. The specimens are now measured at
the narrowest width at which the page holds together, and the narrow-width
breakage is written down in
[docs/known-gaps.md](docs/known-gaps.md) rather than left to be discovered
again.

And the measurement found a real one: the calendar's event blocks are
thirty-six pixels tall and hold two lines of type that, at the page's own line
height, need forty-two — so the time hung below the block and stood on the
page instead of on the block's own colour. In twenty-two of the thirty-two
moods that made the time unreadable, and in three more it made the title of
the block unreadable. The line height that fits is `(36 − 8) / 21 = 1.33`, and
the time now stays on one line the way the title above it does.

That left nineteen, and they were one defect: **a word standing on a bright
glow through a translucent card** — the glass card's title, the chips on the
hero, the player's time. The accent glow is a decoration painted first; the card
is translucent and lets it through; the secondary text on it is dim by design.
In aurora the glass card's title read 1.18:1 against the glow behind it.

There was more than one honest repair, so every one was measured instead of
argued about: fourteen candidates, each run through the same probe on the same
thirty-two moods. Quieting the glow leaves fifteen to eighteen failures,
moving it leaves thirty-three, painting the card partly opaque leaves *more*
than leaving it alone. The one that clears all nineteen is the one the
component layer already applies — **a container paints the flattened colour of
its own surface, in one layer** — so the glow cannot reach the word at all. The
cost is the thing the glass moods are named for: the glow no longer shows
through the card. It still shows around it.

**`moods` is at zero.** So is `apps`. Every word on all thirty-two specimens
and all sixty app screens reads.

### The API is compared against Element Plus itself

Covering all 82 of Element Plus's components is one thing; offering the same
**API** is another. The library is compared against Element Plus's own
published metadata — the `web-types.json` its documentation build generates,
and the TypeScript declarations in the published package — not against a
prose description of it.

```bash
npm run audit-ep-api          # write the report, fail while gaps are left
node tools/ep-api-parity.mjs --check   # fail if the report is out of date
```

Every prop Element Plus declares gets one of five verdicts: **covered**
(this library declares a prop with that name), **renamed** (it declares it
under another name, and the table says which), **equivalent** (this library
expresses it as a value of another prop), **skipped** (this library does not
carry it, and says why), or a **gap** (it does not carry it and has not said
why — a gap is the work list).

Events get the same five verdicts, and a **slot** gets three of them. The
comparison reads Element Plus's two published sources with a fixed rule:
**the metadata first, the declarations to fill in**. Eight of Element Plus's
components are listed in the metadata with their slots and no props at all —
anchor, statistic and tour among them — and comparing a component against an
empty list compares it against nothing, so the declarations take over there.
Events are the union of both: the `update:modelValue` family the declarations
write, and the event table the metadata publishes.

The skips are grouped into eight reasons, not written out one prop at a time:
a prop that needs JavaScript, a value the host supplies, data for the host to
render, a component to put in a slot, a place in the DOM, a duration, an
attribute of the native element, or a style string the host passes.

The report lives in [`docs/ep-api-parity.md`](./docs/ep-api-parity.md), and
`validate` checks that it still matches the sources — a stale report is a
wrong report. It currently stands at **1 584 props, 206 slots and 301 events,
with no gaps left**: every prop, slot and event Element Plus publishes is
either carried here, carried under another name, expressed in another place,
or written down as a difference with its reason.

The other library the brief names — Arco Design — is compared the other way
round, because the two questions are different. Element Plus asks whether the
**API** matches; Arco asks whether the **component surface** matches, and the
answer is read out of the editor metadata Arco publishes
(`json/web-types.json` in `@arco-design/web-vue`).

```bash
npm run audit-arco              # write the report, fail while gaps are left
node tools/arco-coverage.mjs --check   # fail if the report is out of date
```

The table in `schemas/arco-parity.json` maps in both directions: each manifest
names the Arco tags it covers, and each Arco component this library does not
carry is named with the reason. An Arco component nobody has answered for is
a gap, and so is a manifest with no entry in the table. The run today: **113
of Arco's 118 tags covered, 5 not carried, 0 gaps** — and 22 manifests here
that Arco does not have.

**Nine components are the library's own.** `no gaps` does not mean *every
component is aligned* — it means every component that **has** a counterpart is
fully covered by it. Nine of the ninety have no counterpart in either library:
`banner`, `border`, `chat`, `code`, `color`, `date-strip`, `footer`,
`infinite-scroll` and `status-bar`. They are public — a host may use them —
but there is no other library's API table to hold them to, so what holds them
is **this library's own rule**: the manifest and the stylesheet must agree, the
stylesheet holds no literal, every pixel comes from a theme role, and the
browser measures the result.

The membership is written down in
[`schemas/library-owned.json`](./schemas/library-owned.json) and read out in
[`docs/library-owned.md`](./docs/library-owned.md). A gate keeps the two ends
together — a component listed as the library's own must have no counterpart in
either table, and a component with no counterpart in either table **must** be
listed, or a component could drift out of both comparisons and stop being
measured by anything at all:

```bash
npm run audit-owned            # write docs/library-owned.md, fail if the membership does not add up
```

The same reasoning applies to states a reference library does not have:
`um-space` is an Element Plus component, and its `block` state — the one that
makes a vertical stack fill its parent — is an addition this library makes. An
addition is not a gap. The comparison asks whether everything the reference
declares is carried, not whether this library carries nothing else.

A prop name is only half of a prop. The same comparison is made again for the
**values** each prop accepts. Element Plus writes them in the prop's own type
(`'primary' | 'success'`), this library writes them in the manifest's `values`,
and both are published — so both are compared.

```bash
npm run audit-ep-values         # write the report, fail while gaps are left
node tools/ep-value-parity.mjs --check   # fail if the report is out of date
```

Every value gets a verdict too: **covered**, **renamed** (the same value under
this library's spelling — Element Plus's `large` is `lg` here, and its `left`
is `start`), **equivalent** (the same thing expressed somewhere else — the
`date-picker-panel` component rather than a `type` value), **skipped** with a
stated reason, or a **gap**. The report lives in
[`docs/ep-value-parity.md`](./docs/ep-value-parity.md).

### The app packs are being moved onto the component layer

The app packs are the reference library: real product screens, described as
data and rendered against a mood. They are also the sharpest test the
component layer has — a screen the library cannot carry is a component the
library is missing.

So they are being moved onto it, block by block. The table in
`schemas/app-migration.json` says where each of the 47 block types stands:

- **migrated** — the block is the component's own markup;
- **planned** — the library has the counterpart and the block is on the list;
- **own** — there is no counterpart, and the reason is written down.

`node tools/app-migration.mjs` writes the report, and `validate` checks it
against the code: a block marked *migrated* has to paint that component's
class, a block marked anything else has to paint no `um-` class at all, and
a component named in the table has to be a manifest that exists. The run
today: **47 of 47 block types on the component layer** — 776 of the 776 block
instances — with **none left planned** and **none left the app pack's own**.

The last five were the ones that had no counterpart, and the library grew
what they needed: a **code block** for the program a screen shows, a **status
bar** for the band a phone wears at the top of a screen, a **footer** for the
foot of a page, and the **space** component's block form for a column of
fields. The fifth — a spacer, a gap of a given height that nothing used — was
deleted instead: the library's answer to a gap is a run of things with a space
between them, and a component that draws nothing has no place in the library.
What the migration did to the screens is written down, measured pixel by
pixel, in [`docs/app-migration-notes.md`](./docs/app-migration-notes.md).

The first is the row layout: the frame, the row, and the three parts of a
row. The second is the notice: the panel, the state chip in front of it and
the message behind it are the library's `alert` now. The third is the card —
the frame, the picture at the top of it, the title and the line under it, and
the row of actions at the end — and with it the progress bar, the price panel
and the carousel's slides, which had been borrowing the card's frame. The
fourth is the form: the label, the control and the line of help text are the
library's `field`, and the control inside it is the library's own input,
textarea or select. A settings row is that same field laid out inline, and
the control at the end of the row is a real switch, radio, checkbox or number
field — **48 controls that only looked like controls are the browser's own
now**, so the keyboard reaches every one of them and the browser draws them.

The fifth, sixth and seventh are the three rows of choices: the search bar is
the library's input field — a real field the reader can type into, where the
pack's was a row of words that only looked like one — the row of segments is
the library's segmented, a group of radios the browser keeps one of, and the
strip of tabs is the library's tabs, with the indicator under the picked tab
drawn by the stylesheet. **24 more rows of spans that only looked like
controls.**

The eighth and the ninth are the last two hands: the run of steps is the
library's steps — a number in a round slot above its title, centred — and the
track is the library's slider, a real range input the reader can drag where
the pack's was a picture of one.

The library's own centred run was the half of Element Plus's `align-center`
that had not been written: it centred the title but left the icon beside it.
It stands the icon above the title now, and the line between two steps runs
between their icons, so the run the app packs draw is the run the library
draws.

The last three are the ones that were pictures of things: the timeline is the
library's timeline — the node, the rail under it and the column the text
stands in, with a thing that has not happened yet drawn as the hollow run,
the ring rather than the dot — the empty state is the library's empty state,
and the skeleton bars are the library's skeleton. The tree stays the pack's
own: the library's tree is a disclosure, and a flat list of files is not a
tree.

The tenth is the heading, and it is the largest of them: the page's own title
is the library's page header at its large size, and a section's title is the
same header at its small size — the row, the title, and the place the
trailing word stands. The title is a real heading now, an `<h1>` for the page
and an `<h2>` for the section, so the document has an outline at all: every
title in the sixty screens used to be a `<span>`. And the trailing word is a
real link, so a reader can reach it with the keyboard. **130 rows of spans
that only looked like headings and links are the browser's own now.**

The library's page header had no sizes of its own, so it grew a ladder: the
small form is a heading inside a page, with no band of its own; the middle one
is the band; and the large one is the title a page opens with. The small form
is a `<div>` and not a `<header>`, because a page has one banner and a
section is not one — a screen with three section heads would tell a reader
"banner" three times and mean it once.

The eleventh is the figure on a tile: the name of what it counts and the
number itself are the library's statistic, at a small size of its own — the
display size is a number a dashboard leads with, and this is a number on a
tile. The statistic had no sizes either, so it took one. The tile around it
stays the app's own: a card that fits three across a phone is not the
library's card, and the delta under it is the app's too, because it is a
figure with a tone.

The twelfth is a label and a value — the row that says what a thing is and
what it came to. It is the library's description list, in a form the library
did not have: the **rows** form, a grouped list. The label takes the width
its own words need, the value stands at the end of the row in the strong
weight, and a rule runs between two rows. It is the form a phone's own
summary lists take, and twenty-five rows in the app packs were drawing it by
hand. The tone of a row — the muted lines of a price panel and the line that
carries the total — is the app's own, because which row matters is the host's
decision.

The thirteenth is the chip. The pack's own `.badge` was a filled pill painted
from the mood's state layer; the library's `badge` is the same chip — the
filled member of the chip family, the one that carries a state — and it reads
the same mood colours, the same radius and the same caption size. Measured
over the seventy-five chips in the sixty screens: the radius and the type size
are the same in seventy-five of seventy-five, and the colour in seventy-four
of seventy-five. The one that changed is a delta chip the pack had never given
a rule, so it wore the neutral fill; it now says what the pack's own deltas
say. What did change is the box: the library's chip is as tall as a small
control, and its label takes the medium weight instead of the semibold.

The fourteenth is the filter chip, and the library had to learn something for
it. The pack's chip was a span that only looked like a toggle: one filled with
the brand colour, the rest outlined, and nothing about it was a control. A
chip you can tick is Element Plus's `el-check-tag`, and the library's tag was
not one — the parity table carried it as a difference. It is one now: the tag
grew a **checkable** run, a real label around a real checkbox, so the keyboard
reaches the chip and the browser keeps its state, and a ticked chip takes the
brand's fill the way the dark run does.

Measured over the sixty-eight chips in the sixty screens, the fill, the
foreground, the radius and the type size are the same in sixty-eight of
sixty-eight. What changed is that the chip is a control now: the cursor is a
pointer, and the box it is drawn in is the library's — thirty pixels tall
against the pack's thirty-two, the label at the medium weight, and the padding
at the library's. The row that holds them is still the pack's own, because a
strip that scrolls sideways is a layout and the library's group is a form field
with a panel and a legend.

The table grew a field with it: a block may be built from more than one
component. `component` is the one that carries the block's frame and `also`
names the ones it stands on — a card with a description list in it, say — and
the check now holds a migrated block to every component it names. The claim is
about the type, so it is checked against every real block of that type: a card
that carries a chip in some of its instances still carries it.

The fifteenth is the media cell, and it was a card the whole time. The pack's
cell was a picture with a caption under it and a mark standing on the picture,
which is the same three parts a card is made of — the picture at the top of it,
the caption and the line under it. The cell is the library's card now, so a
grid of media reads the same way as every other card in the packs. The grid
that holds the cells is still the pack's own: two columns across, or three, is
a layout. The mark on the picture is the pack's own too, because the library
ships no glyph.

What changed is the box: the cell takes the card's surface, the card's radius
and the card's shadow, the caption takes the title size the card's title takes
and the line under it the description size, and the picture decides how tall
the cover is — the way every other card in the packs works. Measured over the
hundred and seventeen cells in the thirty screens, the picture keeps its own
proportions instead of being stretched into the thumb, and the cell is four
pixels taller.

The sixteenth is the chrome — the furniture around a screen. The app bar's back
mark, the app bar's action and the tab bar's entries were spans that only
looked like controls: **395 of them, painted on all sixty screens**. The mark in
front of a title is the library's button now, in its circle run, and the action
at the end of the bar is the library's primary button — the filled one the pack
drew by hand. The entries of the bottom bar are the library's menu: links, the
way a navigation bar is, stacked so the glyph stands above the word, with the
count that stands on a glyph the library's badge in its small run. The bar
across the top and the strip pinned to the bottom are the pack's own: a phone's
frame is the phone's, and so is the status bar with its clock and its battery.

The library had to learn two things for that. A stacked menu is a shape of its
own — the **stacked** run, where the mark stands above the word — and the badge
had no small run, so it grew one: the size a count on a glyph is drawn at.

What changed is the box: the mark in front of a title becomes a disc instead of
a rounded square, the bottom bar's entries take the library's padding and the
library's type size — the word under the glyph goes from ten pixels to twelve —
and the current page takes the library's soft fill instead of a coloured glyph.
Measured over the sixty screens: the bar across the top is three pixels
shorter on fifty-six of them and within half a pixel on the other four, the
bar at the bottom is fifteen pixels taller on every one, and the mark is a
disc of the library's own diameter.

The seventeenth is the score, and it was broken before it moved. The pack's
rating was a row of stars the pack drew itself, and it did not read: the stars
were outlines, so a score of four and a score of one looked the same at a
glance. The library's rate in its **read-only** form is the fix, and the
library had to learn the form to get it: a rate the reader works is a group of
radios, but a rate the reader only reads has nothing for them to choose, so
the radios leave the tab order and the accessibility tree while the stars keep
their colour — a score is a figure, not an unavailable control. Element Plus
has no read-only rate; Arco's does.

Measured over the five screens that carry a score: the star goes from fourteen
pixels to twenty-three, the gap between two stars from two pixels to four,
the filled star takes the library's warning tone rather than the pack's text
tone, and the words beside the stars come back onto the same line as the
stars — they had been pushed onto a line of their own.

The eighteenth is the ring, and it was broken in five moods before it moved.
The pack's score ring was an SVG arc the pack drew itself: the mood's own
accent over the mood's own border colour. In five of the thirty-two moods the
sweep did not read against its own groove — **1.36:1 in retro, 1.74:1 in
pastel, 2.30:1 in anime, 2.54:1 in sakura and 2.75:1 in food** — and a ring
whose sweep cannot be seen is not a score. The library's progress grew a
**circle** form to carry it: the same groove drawn as a ring, the value the
angle of the sweep rather than the width of a bar, and the band cut out of the
sweep with a mask, so the middle of the ring is a hole and not a patch of the
page's colour. The sweep takes the graphic form of the tone and the groove the
light fill, and that pair clears 3:1 in all thirty-two moods.

The library had to learn the shape of it, and the shape of it is the number.
One number now fills both forms of the progress, and it rides in
`--um-progress-value` on the container: the bar takes it as a width, the ring
as an angle. The line form's carrier changed with it — the host wrote
`style="width: 68%"` on the fill and now writes `style="--um-progress-value:
68"` on the container — and the painted width is the same: measured, 228
pixels of a 300-pixel track under both.

Measured over the nine screens that carry a score: the sweep is the same angle
in every one of them — 331.2°, 244.8°, 180°, 316.8°, 309.6° — and so are the
number beside it, the gap between them and the block's own box. What changed
is the ring itself. It is the mood's tall control high now — fifty-four pixels
in the instrument mood, forty-five in the others — where the pack's was a
fixed fifty-eight, and the band is half the mood's tightest gap where the
pack's was a fixed seven. The ends of the sweep are square where the pack's
arc was round, because a gradient has no cap to round.

The nineteenth is the sheet, and the library had to learn a form to carry it. The
pack's sheet was a panel that rises from the bottom with a handle on it, and the
library's drawer is a page's: it is told how big it is, and it hangs off the edge
of the screen. So the drawer grew a **sheet** form — a panel that measures itself,
framed and rounded on every side, with the grip at the top drawn by the panel
itself, because a sheet without a grip does not read as a sheet and a host that
forgot to write one would have got a panel instead. The rows in it are the
library's list, in a form the library did not have either: the **inset** run,
where the rows are set in from the edge of the panel they stand in and the frame
around them is that panel's own — so the rule between two rows runs the whole
width of the sheet, the way the pack's did.

Measured over the seven screens that carry a sheet: the panel is the same width,
the same radius and the same surface in all of them, the title is the same size
and the same weight, the words in the rows are the same colour, and the last
row's tone is the same tone. What changed is the box. The panel is six pixels
taller, the rows stand two to four pixels further in, the rules between them are
the library's lighter rule rather than the mood's border, and the panel has the
library's shadow, which the pack's did not. The grip is the mood's own spacing
rather than a fixed thirty-four pixels: thirty-two in four moods and thirty-seven
in three.

The documentation pages were leaking their own typography into the examples while
that was being measured. A rule that matched every `h2` on the site reached into
a component's title and gave it the page's margins and the page's rule above it —
so a picture of a drawer showed a drawer no host would ever draw. The site's own
headings are styled by their class now, and a picture of a component shows the
component.

The app packs' own classes for all of them are gone, and the shared screen
stylesheet is **14 062 bytes shorter** than it was before the app packs stood
on the component layer (44 228 → 30 166 bytes). What is *inside* a row, a
notice or a
card stays the app pack's own — the glyph, the value and the tone it carries —
because the library ships no glyphs and no numbers. A picture is the library's
`image`: the frame that holds it, the shape and the rule around it and the
fill under it are the component's, and the drawing inside them is the pack's
own, because the library ships no image assets. The score
ring is the same case: the ring is the library's now, and the number beside it
and the word under it are still the pack's. So is the mark in front of a sheet's
row: the library draws no glyphs, so the truck and the bolt are the pack's.

### The pictures are compared pixel by pixel

A screen is a picture, and "the reader sees the same thing" is a claim about
pixels, not about markup. So the migration of the pictures was measured that
way: `node tools/app-pixels.mjs shot <dir>` photographs all seventy-four app
screens in one browser at one viewport, and `node tools/app-pixels.mjs diff
<a> <b>` compares two sets of those photographs pixel by pixel.

Seventy-two of the seventy-four screens came out of the migration **exactly
as they were**. The two that did not are the screens that carry a standalone
picture, and the difference is the library's box model: the picture's frame
measures itself from the outside in, so the rule around it is drawn *inside*
the height the block asked for instead of outside it. The picture is two pixels
narrower and two pixels shorter — one pixel of rule on each side — and the
box, which used to stick out of its column by the width of that rule, no
longer does. Everything under it moved up by two pixels; that is the whole of
it, and it is the difference between the pack's hand-rolled box and the
library's.

The last batch — the status bar, the code block, the footer and the column of
fields — was measured the same way, and what it did to the screens is written
down in [`docs/app-migration-notes.md`](./docs/app-migration-notes.md).

## What is left

The migration is finished: every block type the app packs use stands on the
component layer now. `node tools/own-audit.mjs` reads the migration table, the
app packs' own stylesheet and the sixty built screens, and writes
[`docs/migration-backlog.md`](docs/migration-backlog.md): every block that is
still the app pack's own, how many times it appears, which pack classes it
paints, and how many bytes of hand-written CSS those classes carry. The build
checks that the report is up to date, so the numbers cannot drift.

It says there is nothing left to migrate: **0 block types the app pack's own,
and 0 bytes of hand-written CSS that belong to a block that has not moved.**
The bytes that are left — 11 724 of the stylesheet's 12 545 — belong to the
blocks that already moved and to the drawings the library does not ship: the
banner (a wash behind the banner's copy), the charts (a chart is data, and
drawing it is the host's), the map's own mark, the chat's bubbles. Those stay
on purpose, and each row of the table says why.

What the last batch did to the screens is in
[`docs/app-migration-notes.md`](./docs/app-migration-notes.md): 74
photographs, before and after, compared pixel by pixel — fourteen of them
identical, and the rest changed by one measured thing, the status bar's band
growing from the pack's hand-tuned 28 pixels to the theme's own small control
height (1.8 to 6.4 pixels across the fourteen packs, median 2.8).

## Current moods

32 style specimens, from quiet editorial to loud arcade:

| Mood | nameZh | Appearance | Character |
| --- | --- | --- | --- |
| [anime](moods/anime/specimen.html) | 动漫 | light | kawaii stickers, thick outlines, candy energy |
| [archive](moods/archive/specimen.html) | 档案 | light | paper-and-ink serif, stamps and hairlines |
| [aurora](moods/aurora/specimen.html) | 极光 | dark | northern lights, teal glow, deep blue |
| [bauhaus](moods/bauhaus/specimen.html) | 包豪斯 | light | primary colors, geometric, constructivist |
| [blueprint](moods/blueprint/specimen.html) | 蓝图 | dark | drafting sheet, white ink, uppercase condensed |
| [brutal](moods/brutal/specimen.html) | 粗野派 | light | raw black-on-white, hard offset shadows, zero radius |
| [clay](moods/clay/specimen.html) | 陶土 | light | warm matte ceramics, pill buttons, soft shadows |
| [corporate](moods/corporate/specimen.html) | 企管 | light | clean SaaS, dense data, enterprise trust |
| [crypto](moods/crypto/specimen.html) | 加密 | dark | terminal lime, monospace, high-density readouts |
| [eco](moods/eco/specimen.html) | 环保 | light | moss and linen, botanical, calm |
| [fashion](moods/fashion/specimen.html) | 时装 | light | editorial serif, asymmetric, hairline |
| [finance](moods/finance/specimen.html) | 金融 | dark | noir and gold, banking, tabular numbers |
| [food](moods/food/specimen.html) | 美食 | light | warm and appetizing, rounded, menu-first |
| [forest](moods/forest/specimen.html) | 森系 | light | moss, wood and linen, botanical and calm |
| [gaming](moods/gaming/specimen.html) | 电竞 | dark | angular HUD, cyan on black, stepped motion |
| [glass](moods/glass/specimen.html) | 毛玻璃 | dark | frosted translucent panels, violet–cyan glow |
| [instrument](moods/instrument/specimen.html) | 仪表 | dark | precision monospace, hairline borders, zero radius |
| [ios](moods/ios/specimen.html) | 苹果风 | light | system type, rounded grouped cards, system blue |
| [luxury](moods/luxury/specimen.html) | 奢雅 | light | editorial serif, hairline rules, generous space |
| [medical](moods/medical/specimen.html) | 医疗 | light | clinical teal, calm, high legibility |
| [monochrome](moods/monochrome/specimen.html) | 素白 | light | pure greyscale, hairline, almost no radius |
| [neon](moods/neon/specimen.html) | 霓虹 | dark | magenta–cyan glow, cyberpunk, vivid |
| [night](moods/night/specimen.html) | 夜航 | dark | deep blue glow, monospace readouts |
| [nordic](moods/nordic/specimen.html) | 北欧 | light | scandi muted, functional, airy |
| [pastel](moods/pastel/specimen.html) | 粉彩 | light | low-saturation, soft, friendly |
| [retro](moods/retro/specimen.html) | 复古 | light | seventies paper, warm, chunky outlines |
| [sakura](moods/sakura/specimen.html) | 樱见 | light | japanese petal, gentle, soft pink |
| [swiss](moods/swiss/specimen.html) | 瑞士 | light | helvetica grid, red accent, whitespace |
| [travel](moods/travel/specimen.html) | 旅行 | light | airy sky blue, booking, friendly |
| [vaporwave](moods/vaporwave/specimen.html) | 蒸汽波 | dark | synthwave magenta–cyan, retro-future |
| [verdant](moods/verdant/specimen.html) | 磷光 | dark | phosphor terminal, scanline energy |
| [y2k](moods/y2k/specimen.html) | 千禧 | light | chrome and bubble, early-web optimism |

The registry index lives in `moods.json`; the library shows all registered
moods.

## Current app packs

14 industries, 60 mobile screens, each rendered with a mood:

| App | nameZh | Mood | Screens |
| --- | --- | --- | --- |
| [fintech](apps/fintech/screens/index.html) | 金融理财 | finance | 5 |
| [health](apps/health/screens/index.html) | 医疗健康 | medical | 5 |
| [commerce](apps/commerce/screens/index.html) | 电商零售 | corporate | 5 |
| [delivery](apps/delivery/screens/index.html) | 餐饮外卖 | food | 4 |
| [travel](apps/travel/screens/index.html) | 旅行出行 | travel | 4 |
| [education](apps/education/screens/index.html) | 在线教育 | y2k | 4 |
| [social](apps/social/screens/index.html) | 社交社区 | pastel | 4 |
| [fitness](apps/fitness/screens/index.html) | 运动健身 | gaming | 4 |
| [music](apps/music/screens/index.html) | 音乐娱乐 | vaporwave | 4 |
| [workspace](apps/workspace/screens/index.html) | 效率办公 | ios | 5 |
| [logistics](apps/logistics/screens/index.html) | 物流快递 | aurora | 4 |
| [realestate](apps/realestate/screens/index.html) | 房产家居 | nordic | 4 |
| [automotive](apps/automotive/screens/index.html) | 汽车出行 | instrument | 4 |
| [petcare](apps/petcare/screens/index.html) | 宠物生活 | sakura | 4 |

Known fidelity limits of the specimen sections and of the app pack layer are
tracked in [docs/known-gaps.md](./docs/known-gaps.md).

See [reports/m3](./reports/m3) for a qualitative comparison of text-only vs
bundle vs repo-reference delivery (the project's core motivation, measured).
*Illustrative comparison by the same agent — not double-blind, not a
published benchmark; numbers are a lower bound on text-only drift.*

## Contributing a new mood

```bash
npx ui-moods scaffold mood my-mood --name "My Mood" --name-zh "我的风格"
# edit moods/my-mood/tokens.json + prompt.md
npx ui-moods build-specimen my-mood
npx ui-moods validate --mood my-mood
```

See [docs/contribution-guide.md](./docs/contribution-guide.md). New moods must
pass `ui-moods validate` and be registered in `moods.json`.

## Contributing a new app pack

```bash
npx ui-moods scaffold app my-app --name "My App" --name-zh "我的应用" --mood glass
# edit apps/my-app/app.json  (screens are lists of blocks)
npx ui-moods build-apps my-app
npx ui-moods validate --app my-app
```

Register it in `apps.json`. The block vocabulary lives in
`tools/lib/blocks.mjs`; the shared screen stylesheet in
`templates/app/app.css`.

## License

MIT — see [LICENSE](./LICENSE).
