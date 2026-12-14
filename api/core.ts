import "./_instrument.js";

import { createRouter } from "./_lib/router.js";

// Every endpoint that renders no image, as one bundle. See `_lib/router.ts`.
export default createRouter({
  auth: () => import("./_handlers/auth.js"),
  challonge: () => import("./_handlers/challonge.js"),
  flags: () => import("./_handlers/flags.js"),
  tonamel: () => import("./_handlers/tonamel.js"),
  "tonamel-image": () => import("./_handlers/tonamel-image.js"),
  "tournament-meta": () => import("./_handlers/tournament-meta.js"),
  "vercel-flags": () => import("./_handlers/vercel-flags.js"),
});
