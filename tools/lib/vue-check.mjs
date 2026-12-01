// ui-moods · Vue component checks
//
// The Vue package is a thin layer over the stylesheet: a wrapper renders the
// same markup the documentation shows and lets the CSS decide what it looks
// like. That is only true if the wrapper and the manifest agree, so the
// agreement is checked rather than assumed.
//
// What is checked, per component:
//
//   1. The wrapper exists and exports the component under its agreed name
//      (`um-button` → `UMButton`).
//   2. The wrapper's props are the manifest's props — same names, same
//      types, same defaults. A prop the manifest does not declare is a prop
//      the documentation will never mention.
//   3. The wrapper's events are the manifest's events — same names, spelled
//      the same way. An event the wrapper emits and the manifest does not
//      declare is an event the documentation never mentions; an event the
//      manifest declares and the wrapper does not emit is an event a host can
//      listen for and never hear.
//   4. Rendering the wrapper produces only class names that the component's
//      stylesheet actually declares. A wrapper that emits `um-button--ghost`
//      when no such variant exists would paint nothing, silently.
//   5. Rendering the wrapper produces every part the manifest declares, and
//      no part it does not. A part that is documented but never rendered is
//      a part nobody can use.
//   6. Every reference the wrapper writes points at an id the wrapper also
//      writes. A wrapper that names itself with `aria-labelledby` but writes
//      no element with that id names nothing at all — the browser drops the
//      whole attribute — and the reader is left with an unnamed thing.
//
// Vue is a dev dependency. When it is not installed the check is skipped
// rather than failed — the library itself does not need it.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadManifests, declaredClasses } from "./manifest.mjs";

/** `input-number` → `InputNumber` */
const pascal = (id) =>
  id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

/** The name a wrapper has to export. */
export const componentName = (id) => `UM${pascal(id)}`;

/**
 * Every class name in a piece of HTML.
 */
function classesIn(html) {
  const out = new Set();
  for (const m of html.matchAll(/class="([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  return out;
}

/** The class names a single class attribute holds. */
function classList(html) {
  const out = new Set();
  for (const m of html.matchAll(/class="([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  return out;
}

/** The attributes that point at another element by its id. */
const REFERENCE_ATTRS = new Set([
  "aria-labelledby",
  "aria-describedby",
  "aria-controls",
  "aria-owns",
  "aria-activedescendant",
  "aria-errormessage",
  "aria-details",
  "aria-flowto",
]);

/** The ids a piece of HTML writes down. */
function idsIn(html) {
  const out = new Set();
  for (const m of html.matchAll(/\sid="([^"]*)"/g)) out.add(m[1]);
  return out;
}

/**
 * The references a piece of HTML makes, and what each one points at.
 *
 * `aria-labelledby` may hold several ids and `for` holds one, so every id in
 * the value is a reference of its own.
 */
function referencesIn(html) {
  const out = [];
  for (const m of html.matchAll(/\s(aria-[a-z]+|for)="([^"]*)"/g)) {
    const attr = m[1];
    if (attr === "for") {
      out.push({ attr, id: m[2] });
      continue;
    }
    if (!REFERENCE_ATTRS.has(attr)) continue;
    for (const id of m[2].trim().split(/\s+/).filter(Boolean)) out.push({ attr, id });
  }
  return out;
}

/** The manifest prop type → the Vue prop constructor. */
const VUE_TYPE = {
  boolean: "Boolean",
  number: "Number",
  string: "String",
  enum: "String",
  array: "Array",
};

/**
 * `controls-position` → `controlsPosition`.
 *
 * The manifest may spell a prop the way the HTML attribute is spelled; a Vue
 * prop is camelCased, so that is what the wrapper declares and what the check
 * compares.
 */
const propName = (name) =>
  /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
    ? name
    : name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

/**
 * Whether a wrapper's source fires an event.
 *
 * The name has to be inside the call, and it may be one arm of a conditional:
 * `emit(state ? "open" : "close", e)` fires both. One level of parentheses is
 * allowed inside the argument list, which is as deep as the wrappers go.
 */
function firesEvent(source, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const call = new RegExp(`emit\\((?:[^()]|\\([^()]*\\))*["']${escaped}["']`);
  return call.test(source);
}

/**
 * @param {string} root the repository root
 * @param {{ only?: string[] }} [options] `only` narrows the check to the
 *   named components, so an author can check their own wrappers while the rest
 *   of the library is still in flight.
 * @returns {Promise<{ errors: string[], warnings: string[], skipped?: boolean }>}
 */
export async function checkVueComponents(root, options = {}) {
  const errors = [];
  const warnings = [];

  const wrapperDir = join(root, "vue", "components");
  if (!existsSync(wrapperDir)) {
    return { errors: [], warnings: [], skipped: true };
  }

  let vue;
  let serverRenderer;
  try {
    vue = await import("vue");
    serverRenderer = await import("@vue/server-renderer");
  } catch (e) {
    // Vue is not installed: the Vue layer cannot be checked, but the library
    // itself is fine.
    return { errors: [], warnings: [], skipped: true };
  }

  const { manifests } = loadManifests(root);
  const wrappers = new Set(
    readdirSync(wrapperDir)
      .filter((f) => f.endsWith(".js") && f !== "index.js")
      .map((f) => f.replace(/\.js$/, "")),
  );

  const only = options.only?.length ? new Set(options.only) : null;

  for (const m of manifests) {
    if (only && !only.has(m.id)) continue;
    const file = join(wrapperDir, `${m.id}.js`);
    if (!wrappers.has(m.id)) {
      errors.push(`vue: no wrapper for "${m.id}" — write vue/components/${m.id}.js`);
      continue;
    }

    let mod;
    try {
      mod = await import(`file://${file.replace(/\\/g, "/")}`);
    } catch (e) {
      errors.push(`vue: vue/components/${m.id}.js does not load — ${e.message}`);
      continue;
    }

    const expected = componentName(m.id);
    const component = mod[expected];
    if (!component) {
      errors.push(
        `vue: vue/components/${m.id}.js does not export ${expected} ` +
          `(it exports ${Object.keys(mod).filter((k) => k !== "default").join(", ") || "nothing"})`,
      );
      continue;
    }

    // --- the props agree with the manifest ---------------------------------
    const declared = new Map((m.props ?? []).map((p) => [propName(p.name), p]));
    const actual = new Map(Object.entries(component.props ?? {}));

    for (const [name, p] of declared) {
      if (!actual.has(name)) {
        errors.push(`vue: ${expected} has no "${name}" prop, but the manifest declares it`);
        continue;
      }
      const a = actual.get(name);
      const want = VUE_TYPE[p.type] ?? "String";
      const got = Array.isArray(a.type) ? a.type.map((t) => t.name).join("|") : a.type?.name;
      if (got !== want) {
        errors.push(`vue: ${expected} prop "${name}" is typed ${got}, the manifest says ${want}`);
      }
      if (p.default !== undefined && a.default !== undefined) {
        const wantDefault = p.type === "boolean" ? p.default === "true" : p.default;
        if (String(a.default) !== String(wantDefault)) {
          errors.push(
            `vue: ${expected} prop "${name}" defaults to ${JSON.stringify(a.default)}, ` +
              `the manifest says ${JSON.stringify(wantDefault)}`,
          );
        }
      }
    }
    for (const name of actual.keys()) {
      if (!declared.has(name)) {
        errors.push(`vue: ${expected} has a "${name}" prop the manifest does not declare`);
      }
    }

    // --- the events agree with the manifest ---------------------------------
    //
    // An event is a name Vue delivers to the host, so the spelling is part of
    // it: `onUpdate:modelValue` and `onUpdate:model-value` are two different
    // events as far as the host is concerned. The manifest is the library's
    // declared API, so an event the wrapper emits and the manifest does not
    // declare is an event the documentation never mentions, and an event the
    // manifest declares and the wrapper does not emit is an event a host can
    // listen for and never hear.
    const declaredEvents = (m.events ?? []).map((e) => e.name);
    const actualEvents = component.emits ?? [];
    for (const name of declaredEvents) {
      if (!actualEvents.includes(name)) {
        errors.push(`vue: ${expected} declares no "${name}" event, but the manifest declares it`);
      }
    }
    for (const name of actualEvents) {
      if (!declaredEvents.includes(name)) {
        errors.push(`vue: ${expected} emits "${name}", which the manifest does not declare`);
      }
    }

    // ...and it emits what it declares.
    //
    // The two checks above agree on names, and names are not enough: a
    // wrapper can declare an event, the manifest can declare the same one,
    // and the wrapper can never fire it. The documentation would then promise
    // an event that never happens. So the source is read as well, and every
    // event the wrapper declares has to be somewhere in it.
    //
    // The name may be written as a plain literal or as one arm of a
    // conditional — the menu publishes `open` or `close` from one call — so
    // the search is for the name inside the call, not for a call that is
    // nothing but the name.
    const source = readFileSync(file, "utf8");
    for (const name of actualEvents) {
      if (!firesEvent(source, name)) {
        errors.push(`vue: ${expected} declares the "${name}" event but never emits it`);
      }
    }

    // --- the example it reproduces exists -----------------------------------
    if (component.example && !(m.examples ?? []).some((e) => e.id === component.example)) {
      errors.push(
        `vue: ${expected} points at example "${component.example}", which the manifest does not have`,
      );
    }

    // --- rendering ----------------------------------------------------------
    //
    // The wrapper is rendered once for every shape it can take. A prop that
    // takes several values paints a class of its own for each of them, and a
    // wrapper that painted an undeclared class for one of them would pass
    // this check if that value was never rendered — the progress's circle was
    // exactly that: a shape nothing had ever drawn.
    let html = "";
    const renders = [];
    for (const props of renderProps(m)) {
      try {
        const app = vue.createSSRApp({
          render() {
            return vue.h(component, { ...props });
          },
        });
        const one = await serverRenderer.renderToString(app);
        html += one;
        renders.push({ props, html: one });
      } catch (e) {
        errors.push(`vue: ${expected} does not render — ${e.message}`);
        break;
      }
    }

    const painted = classList(html);
    const allowed = declaredClasses(m);

    // every class the wrapper paints has to exist in the stylesheet
    for (const c of painted) {
      if (!allowed.has(c)) {
        errors.push(`vue: ${expected} paints "${c}", which the stylesheet does not declare`);
      }
    }

    // every part the manifest declares has to be painted
    const partPrefix = m.class.part ?? `${m.class.base}__`;
    for (const p of m.parts ?? []) {
      const cls = `${partPrefix}${p.id}`;
      if (!painted.has(cls)) {
        errors.push(`vue: ${expected} never renders the "${p.id}" part (${cls})`);
      }
    }
    // ...and no part it does not declare
    //
    // Two kinds of class look like a part and are not one. A state selector
    // can start with the part prefix — `um-steps__item--active` — and so can
    // a variant modifier, when a component puts its variants on one of its
    // own parts — `um-timeline__item--success`. Both are declared, so both
    // are excluded before the parts are compared.
    const notParts = new Set(
      [
        ...(m.states ?? [])
          .map((s) => s.selector)
          .filter((s) => s && s.startsWith("."))
          .map((s) => s.slice(1)),
        ...(m.variants ?? [])
          .filter((v) => !v.default)
          .map((v) => `${m.class.modifier ?? `${m.class.base}--`}${v.id}`),
        ...(m.sizes ?? [])
          .filter((s) => !s.default)
          .map((s) => `${m.class.modifier ?? `${m.class.base}--`}${s.id}`),
      ],
    );
    for (const c of painted) {
      if (!c.startsWith(partPrefix)) continue;
      if (notParts.has(c)) continue;
      const id = c.slice(partPrefix.length);
      if (!(m.parts ?? []).some((p) => p.id === id)) {
        errors.push(`vue: ${expected} renders "${c}", which the manifest does not declare`);
      }
    }

    // --- the references point at something that is there --------------------
    //
    // A wrapper that writes `aria-labelledby="x"` and no element with the id
    // "x" names nothing at all: the browser drops the whole attribute, and
    // the thing it was meant to name ends up with no name. The drawer was
    // exactly that — with its header switched off it kept the reference and
    // lost the title, and the panel became a landmark with no name.
    //
    // Each shape is looked at on its own, because a reference is often
    // written in one shape and not in another: two renders of the same
    // wrapper write the same ids, so a reference may not be looked for in
    // the renders as a whole.
    for (const props of referenceProps(m)) {
      let one = "";
      try {
        const app = vue.createSSRApp({
          render() {
            return vue.h(component, { ...props });
          },
        });
        one = await serverRenderer.renderToString(app);
      } catch (e) {
        errors.push(`vue: ${expected} does not render — ${e.message}`);
        break;
      }
      const ids = idsIn(one);
      for (const ref of referencesIn(one)) {
        if (ids.has(ref.id)) continue;
        const shape = Object.entries(props)
          .map(([k, v]) => `${k}=${v}`)
          .join(" ");
        errors.push(
          `vue: ${expected} writes ${ref.attr}="${ref.id}" but no element has that id` +
            (shape ? ` (${shape})` : ""),
        );
      }
    }
  }

  return { errors, warnings };
}

/**
 * The props a component is rendered with by default.
 *
 * Every boolean prop is switched on, so that the state modifiers — a
 * loading button, a disabled field — are painted and can be checked against
 * the stylesheet too.
 */
function componentProps(m) {
  const props = {};
  for (const p of m.props ?? []) {
    const name = propName(p.name);
    if (p.type === "boolean") props[name] = true;
    else if (p.type === "number") {
      // A number with no default is left out rather than set to zero: a
      // `model-value` that was not declared has to stay `undefined`, because
      // that is how a wrapper tells "the caller did not bind it" from "the
      // caller bound a zero".
      if (p.default !== undefined) props[name] = Number(p.default);
    } else if (p.type === "array") {
      // An array prop has no single default to render with.
    } else if (p.default !== undefined) {
      props[name] = p.default;
    }
  }
  return props;
}

/**
 * Every set of props a component is rendered with.
 *
 * The default set, and then one set for each value of each enumerated prop.
 * An enumerated prop is a shape the component can take — a tone, a size, a
 * form — and each of those shapes paints classes of its own. Rendering only
 * the default leaves every other shape unchecked, and a wrapper that painted
 * something the stylesheet does not declare would go unnoticed.
 */
function renderProps(m) {
  const base = componentProps(m);
  const out = [base];
  for (const p of m.props ?? []) {
    if (!Array.isArray(p.values)) continue;
    const name = propName(p.name);
    for (const value of p.values) {
      if (base[name] === value) continue;
      out.push({ ...base, [name]: value });
    }
  }
  return out;
}

/**
 * The shapes a component is rendered with for the reference check.
 *
 * The default set, and then the default set with every boolean switched off,
 * one at a time. A reference is written in one shape and not in another:
 * the drawer named itself with its own title, and lost the name the moment
 * the header was switched off — so the shape that switches a thing off has
 * to be looked at too.
 */
function referenceProps(m) {
  const base = componentProps(m);
  const out = [base];
  for (const p of m.props ?? []) {
    if (p.type !== "boolean") continue;
    out.push({ ...base, [propName(p.name)]: false });
  }
  return out;
}
