import "./_instrument.js";

import { createRouter } from "./_lib/router.js";

// The functions that render an image (satori, resvg, sharp, the fonts), as
// one bundle. See `_lib/router.ts`.
export default createRouter({
  "prediction-image": () => import("./_handlers/prediction-image.js"),
  "results-image": () => import("./_handlers/results-image.js"),
  "og-image": () => import("./_handlers/og-image.js"),
});
