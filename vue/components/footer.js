// ui-moods · Footer
//
// The foot of a page: a brand, a row of links and a line of small print. The
// library paints the panel, the rule above it and the three places the words
// go; the brand, the links and the small print are the caller's.
//
// Every part is always rendered, because the part classes are what the
// stylesheet paints: a part that is missing from the markup is a part that
// comes out unstyled. The content of each part comes from a slot, so a
// caller that only wants a brand and a line of small print simply fills
// those two.

import { defineComponent, h } from "vue";

export const UMFooter = defineComponent({
  name: "UMFooter",
  example: "the-foot",
  setup(props, { slots }) {
    return () =>
      h("footer", { class: "um-footer" }, [
        h("div", { class: "um-footer__brand" }, slots.brand ? slots.brand() : []),
        h("nav", { class: "um-footer__links" }, slots.links ? slots.links() : []),
        h("div", { class: "um-footer__copy" }, slots.copy ? slots.copy() : []),
      ]);
  },
});
