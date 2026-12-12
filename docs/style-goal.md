# Style goal · v1.2

*What this file is:* the goal for the style side of UI-Moods — the moods,
their tokens, their type, and the instruments that measure them. It states
where the style side stands today, what "done" means, and how each milestone
will be checked. Every number in it was measured by a tool in this
repository, and the tool that measured it is named.

Scope: the **style** side — 32 moods, their tokens, their specimens, the
theme and app pack generated from them, and the instruments that measure
those. The component library's API coverage is tracked elsewhere
(`docs/library-owned.md`, `docs/ep-api-parity.md`).

---

## The goal

> Turn UI-Moods from *32 skins that look good* into *32 style systems that
> can be shipped*: every skin is readable in the artefacts a user actually
> sees, is distinguishable from its neighbours there, and can be applied by
> an agent without the agent inventing a colour — and every one of those
> properties is held by a gate that CI runs.

Three words carry the goal: **readable**, **distinguishable**, **applicable**.
Each has an instrument, each has a floor, and each floor is checked in CI.

### Why this goal, and not the previous one

The previous goal was "ship the library". That goal is met — the library is
out — and it no longer says anything about whether what it ships is good.
The style side now has its properties measured, so the interesting work is
the part that is **not yet true**:

| Property | Measured today | Floor | State |
| --- | --- | --- | --- |
| Readable — the 102-role contract, all 32 moods | worst pair 4.55:1 | 4.5:1 | **held** (`tools/audit-contrast.mjs`) |
| Readable — what the browser really paints | worst 4.47:1 on a travel link | 4.5:1 | **one regression found and fixed** (`tools/pixel-contrast-audit.mjs`) |
| Distinguishable — two specimens side by side | 496 pairs, lowest **17.29**, median 67.09 | 15 | **held** (`tools/audit-distinctness.mjs`) |
| Distinguishable — two *screens* side by side | 60 screens, 14 moods, 91 pairs: lowest **37.20**, median 104.22 | 25 | **held** (`tools/audit-distinctness-apps.mjs`) |
| Applicable — every mood answers the same questions | 0 of 32 moods have a different component shape | 0 odd | **held** (`tools/audit-vocabulary.mjs`) |
| Applicable — a gate runs on every change | CI runs three gates that need no browser; the four that paint pages run locally | every gate, run by whoever can | **held, in two halves** (`npm run verify` / `npm run verify:light`) |

### A correction worth recording

An earlier draft of this goal listed "15 pairs of unreadable secondary text"
as a gap. That reading was wrong, and the way it was wrong is the point: it
measured the **mood token layer** (`colors.muted` on `colors.bg`) and called
the result a defect of the product.

The shipped system does not paint that pair. `tokens/roles.json` derives
`text-secondary` from `colors.muted` with a `contrast` operation, moved
toward the text colour until it clears 4.5:1 against every surface it can
land on. The contract's own note says it plainly: *"The mood owns a muted
colour chosen for looks, and it is often below 4.5:1 as text. The library
does not change the mood; it moves this role toward the text colour just far
enough to read."* The same applies to `color-primary-text` — the contract
already says that brutal's yellow is *"readable as a fill, unreadable as
text"*.

The rule this repository keeps re-learning, now written down: **measure the
layer that paints.** A number about a token that no surface ever uses is a
number about nothing.

---

## Milestones

### M1 · The semantic layer answers one question the same way everywhere — **closed**

An agent reading `moods/<id>/tokens.json` must get the same answer for
"what does a danger button look like in this mood" whichever mood it opens.
It used not to:

- **Three dialects of the danger button.** 16 moods drew it as an outline
  (transparent ground, danger text, danger border); 6 drew it solid (danger
  ground, text on it); `archive` drew it as a soft tint with its own
  `dangerSoft` and `dangerBorder`; and `clay` and `luxury` declared no
  danger button at all.
- **The solid variant used the wrong foreground.** Those 6 moods pointed the
  button at `{colors.onAccent}` — the foreground for the *accent* fill, not
  for the danger fill. On `anime` that is white on `#ff5c6a`: **3.00:1**. On
  `y2k`, **3.21:1**.
- **22 of 32 moods had a different component shape** from the majority — a
  `radius` here, a `backdropFilter` there, a missing slot somewhere else.
- **The specimen painted the buttons from raw colours** while the tokens
  said something else, so the two layers could drift apart unnoticed.

The rules that closed it:

1. **One schema.** Every mood declares the same slots for the same parts: a
   button has a ground, a word, an edge and a corner; a card has a ground, a
   corner and a shadow. An agent finds the same questions in every mood,
   answered by that mood.
2. **The danger button speaks the mood's own button language.** A mood
   whose primary button is solid has a solid danger button; `luxury`, whose
   primary button is a hairline outline, has an outlined one. The shape
   follows the identity — what must not vary is the readability: a solid
   danger button uses `onDangerSolid`, an outlined one prints the mood's
   danger colour on the ground, and that colour is deepened until it reads.
   `luxury`'s danger went from `#a04040` to `#8d3d3c` for exactly this
   reason (4.51:1 on its parchment).
3. **The word on a button is always legible on that button.** Measured
   across all 32: the worst is **4.51:1**, the best 21.00:1.
4. **The specimen paints what the tokens say.** The buttons are drawn from
   `--mood-components-button-*`, so the declaration an agent reads is the
   picture a reader sees.

**Acceptance.** `tools/audit-vocabulary.mjs` reports **0 odd shapes and 0
unreadable buttons** across the 32 moods, and the gate's floor is now zero —
a change that adds a fourth dialect fails it.

### M2 · Distinguishability is measured where people look — **closed**

A specimen is a poster. A product is a screen. The metric must cover both,
with the same definition.

- The distinctness instrument runs over the app pack's screens as well as
  the 32 specimens, using the same module (`tools/lib/distinctness.mjs`).
  The picture is the phone, not the page around it: the frame is measured
  and clipped to, so the fingerprint is of the screen a user would hold.
- A mood has several screens. Two moods are as far apart as their *least*
  distinguishable pair of screens, so the number the gate checks is the
  worst pair of screens between two moods.
- The app floor is **25**: a mood pair below it fails the gate, the way a
  specimen pair below 15 does now.
- The pairs the instrument finds are split the way the last seven rounds
  were split — by token edits, keeping each mood's identity.

The app pack covers **14 of the 32 moods** (one mood per app). The other
eighteen are covered by the specimen measurement; this milestone is about
the fourteen that ship as products.

**Acceptance.** `tools/audit-distinctness-apps.mjs` prints the worst ten
mood pairs — and the two screens that made each pair worst — and exits
non-zero when the lowest is under the floor.

**Measured.** 14 moods, 60 screens, 91 mood pairs: highest 186.42, median
**104.22**, lowest **37.20**, 10th percentile 51.21 — against a floor of
**25**. The three worst pairs are `commerce/cart ~ education/progress`
(37.20), `commerce/cart ~ travel/booking` (40.46) and
`realestate/detail ~ travel/hotel` (43.55). Three pages in the app pack are
screen *listings* rather than screens; the instrument says so and skips
them rather than measuring a page that is not a phone.

### M3 · One command proves it, and CI proves the part it can

A contributor must be able to run one command and know the style side is
intact — locally and in CI.

- `npm run verify` runs, in order: `validate`, the vocabulary audit, the
  102-role contract, the pixel contrast audit, axe over every page, and the
  two distinctness measurements. Cheap checks first, so a broken registry
  fails in seconds rather than minutes.
- **CI runs the three gates that need no browser** — `npm run verify:light`
  (`validate --no-browser`, the vocabulary audit, the contract): the
  registry and its schemas, the vocabulary, the contract. They take five
  seconds and they need nothing but Node.
- **The four gates that paint pages are not in CI.** They need a real
  browser, and a runner that cannot measure a picture must not pretend to:
  a gate that cannot run is not a gate. They run locally, by whoever
  changed the thing they measure. `validate --no-browser` skips its two
  drawing checks the same way and **says so in its output** — a skipped
  check that prints PASS is worse than no check.

This milestone exists because of a concrete miss: a palette change of mine
put a travel link at **4.47:1** — under the 4.5 bar — and every gate CI ran
was green. The pixel audit found it; CI never called it. And it exists
because of a second, duller miss: CI had been failing on **every push** for
weeks, on `WebSocket is not defined` — the workflow pinned Node 20, which
has no global `WebSocket`. Nothing was ever measured; the pipeline simply
crashed, and the owner got a failure mail each time.

**Acceptance.** One green run locally — `npm run verify`, seven of seven —
and one green run in CI, `npm run verify:light`, three of three.

### M4 · The system is handed over, not just shipped

- The contribution guide documents the full path for adding a mood: the
  template, the token roles, the semantic schema (one set of slots, the
  danger button speaking the mood's own button language, no dead roles),
  the typeface rule, and the gates a new mood has to pass.
- The host guide documents which layer to read — the component layer's
  derived roles to *draw* with, the mood layer's tokens to *describe* a
  mood with — and why the difference matters: brutal's yellow accent is a
  good fill and an unreadable word.
- The type strategy is written down: 26 families are self-hosted as latin
  subsets, and CJK glyphs are deliberately left to the system stack. A
  document that says so is a decision; a document that stays silent is a
  surprise waiting to happen.
- Publishing the package is a separate decision, taken when M1–M3 hold.

**Acceptance.** A contributor follows the guide and lands a new mood that
passes `npm run verify` without asking a question.

---

## How this goal is kept honest

- **One definition per measurement.** The distinctness metric lives in
  `tools/lib/distinctness.mjs` and is imported by every probe that quotes a
  number. A figure from two instruments is not a comparison.
- **Every instrument proves itself before it measures.** The distinctness
  audit checks a picture against itself (must be 0), a green mood against a
  pink one (must not be 0), and a neon mood against a brutal one (must be
  high). The vocabulary audit checks that it can find a role the contract
  never names. A number that cannot fail is not a measurement.
- **A floor is a regression guard, not a target.** The floors above are set
  below today's measurement so an ordinary change does not fail the gate,
  and above the measurement that motivated them so a regression does.
- **Nothing is claimed before it is measured.** The table above is what the
  instruments report today, including the rows this goal has not fixed yet.

---

## What this goal does not ask for

- A runtime theme switcher. The library ships tokens; what renders them is
  the host's business.
- 3D, particles or effect showcases. A mood has to be readable first.
- More moods. Thirty-two is enough to be a registry; the twenty-third mood
  is worth less than the first twenty being right.
