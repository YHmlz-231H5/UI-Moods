// ui-moods · the app packs, by accessibility.
//
//   measureAppA11y(app, screen)
//
// The screen is the page the driver has already loaded — the probe is a
// question asked of the document the reader would meet, not of a copy of it.

import { measureA11y } from "./a11y-measure.js";

export function measureAppA11y(app, screen) {
  const report = measureA11y(document.body, `${app}/${screen}`);
  return {
    ...report,
    rows: report.rows.map((r) => ({ ...r, screen: `${app}/${screen}` })),
  };
}
