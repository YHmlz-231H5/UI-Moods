// ui-moods · the paint model: opacity makes an element a group.
//
// The browser does not paint an element with `opacity` the way it paints a
// colour with alpha. An element whose opacity is below 1 is a *group*: the
// browser paints the element and everything under it into a buffer, and then
// paints that buffer onto the page at the element's opacity. The word inside
// the group is therefore dimmed together with the surface it stands on, and
// the page behind the group shows through both.
//
// A probe that reads a colour and a background and divides their luminances
// sees none of that. It reads the word at full strength and the page at full
// strength, and the ratio it reports is a ratio the reader never sees — which
// is how a specimen's faded labels passed every contrast check in this
// repository while standing at 1.4:1 on the page.
//
// This module is the model the browser actually uses, so a probe can see a
// faint word for what it is.
//
// The arithmetic is premultiplied alpha. A colour carries its own alpha, and
// a layer painted over another is `src over dst`:
//
//     result = src + dst * (1 - src.a)
//
// A group's opacity multiplies both the colour and the alpha of everything
// the group holds: that is what "the buffer is painted at this opacity" means,
// and it is why the word and the surface it stands on have to be composited
// *inside* the group before the group is scaled. Compositing them after the
// scale would let the page behind the group show through a word that the
// browser paints solid.

/** Nothing painted at all. */
export const TRANSPARENT = { r: 0, g: 0, b: 0, a: 0 };

/**
 * A colour with its alpha folded into its channels.
 *
 * @param {{r:number,g:number,b:number,a:number}} colour
 * @returns {{r:number,g:number,b:number,a:number}}
 */
export function premult(colour) {
  return {
    r: colour.r * colour.a,
    g: colour.g * colour.a,
    b: colour.b * colour.a,
    a: colour.a,
  };
}

/**
 * One layer over another. `src` is the layer on top.
 *
 * @param {{r:number,g:number,b:number,a:number}} src premultiplied
 * @param {{r:number,g:number,b:number,a:number}} dst premultiplied
 */
export function overPremult(src, dst) {
  const keep = 1 - src.a;
  return {
    r: src.r + dst.r * keep,
    g: src.g + dst.g * keep,
    b: src.b + dst.b * keep,
    a: src.a + dst.a * keep,
  };
}

/**
 * A layer at a fraction of its own alpha.
 *
 * This is a group's buffer being painted onto the page: the colour and the
 * alpha of everything the group holds go down together.
 */
export function scaleAlpha(layer, k) {
  return { r: layer.r * k, g: layer.g * k, b: layer.b * k, a: layer.a * k };
}

/**
 * A colour at a fraction of its own alpha.
 *
 * The straight colour of a layer that is painted at less than full strength:
 * the same hue, less of it.
 */
export function attenuate(colour, k) {
  return { r: colour.r, g: colour.g, b: colour.b, a: colour.a * k };
}

/**
 * A layer as a plain colour: what the reader sees.
 *
 * @param {{r:number,g:number,b:number,a:number}} layer premultiplied
 */
export function flatten(layer) {
  if (layer.a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return { r: layer.r / layer.a, g: layer.g / layer.a, b: layer.b / layer.a, a: layer.a };
}

/**
 * The fills of a run of layers, painted together.
 *
 * The outermost layer of the run is painted first — it is the bottom of the
 * stack — and each layer inward is painted over it.
 */
function combinedFills(layers, from, to) {
  let out = TRANSPARENT;
  for (let j = to; j >= from; j--) {
    for (const c of layers[j].fills) out = overPremult(premult(c), out);
  }
  return out;
}

/** The first layer from the inside out that is a group. */
function firstGroup(layers, from) {
  for (let i = from; i < layers.length; i++) {
    if (layers[i].opacity < 1) return i;
  }
  return -1;
}

/**
 * What the reader sees: the word's colour and the colour it stands on.
 *
 * The chain is the stack of boxes between the thing being measured and the
 * page, innermost first. Each layer holds the colours that element paints
 * (its own fill, and the layers of a gradient painted over it) and the
 * opacity that makes it a group.
 *
 * Two things come back, and they are two different pixels: the word's own
 * pixel, and the pixel of the surface beside it. A word is read against the
 * surface it stands on, so the contrast is the ratio of those two.
 *
 * @param {Array<{fills: Array<{r:number,g:number,b:number,a:number}>, opacity: number}>} layers
 *   innermost first; layer 0 is the thing being measured
 * @param {{r:number,g:number,b:number,a:number}} ink
 *   the colour painted on the thing: a word's colour, or a shape's fill
 * @param {{r:number,g:number,b:number,a:number}} backdrop
 *   the opaque colour of the canvas, painted under everything
 * @returns {{ink: {r:number,g:number,b:number,a:number}, surface: {r:number,g:number,b:number,a:number}}}
 */
export function perceive(layers, ink, backdrop) {
  const inkP = premult(ink);
  const back = premult(backdrop);

  // The innermost group. Everything from the thing up to it is painted into
  // one buffer, and the buffer is then painted onto the page at the group's
  // opacity. The word is read inside that buffer, so the buffer is built
  // first and scaled afterwards.
  const g = firstGroup(layers, 0);

  let text;
  let surface;
  if (g === -1) {
    // No groups at all: one flat stack of fills with the word on top.
    const fills = combinedFills(layers, 0, layers.length - 1);
    text = overPremult(inkP, fills);
    surface = fills;
  } else {
    const fills = combinedFills(layers, 0, g);
    text = overPremult(inkP, fills);
    surface = fills;
    text = scaleAlpha(text, layers[g].opacity);
    surface = scaleAlpha(surface, layers[g].opacity);

    // Every group further out holds the one inside it, so the inner group's
    // buffer is a layer in the outer group's buffer.
    let i = g + 1;
    while (i < layers.length) {
      const h = firstGroup(layers, i);
      const end = h === -1 ? layers.length - 1 : h;
      const outer = combinedFills(layers, i, end);
      text = overPremult(text, outer);
      surface = overPremult(surface, outer);
      if (h !== -1) {
        text = scaleAlpha(text, layers[h].opacity);
        surface = scaleAlpha(surface, layers[h].opacity);
      }
      i = end + 1;
    }
  }

  return {
    ink: flatten(overPremult(text, back)),
    surface: flatten(overPremult(surface, back)),
  };
}
