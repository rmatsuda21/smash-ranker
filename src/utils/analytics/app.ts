// Which part of the site an event belongs to: the `app` property every event
// carries, so one filter or breakdown covers a tool in PostHog.

import { stripLocale } from "@/utils/locale/localePath";

const APP_BY_SEGMENT: Record<string, string> = {
  "": "home",
  ranker: "ranker",
  tier: "tier",
  predict: "predict",
  results: "results",
  thumbnail: "thumbnail",
  studio: "studio",
  recap: "recap",
  me: "profile",
  tournament: "tournament",
  oauth: "login",
  tos: "terms",
};

// Surfaces named after something smaller than a page.
const APP_BY_SURFACE: Record<string, string> = {
  player_card: "profile",
};

const APPS = new Set(Object.values(APP_BY_SEGMENT));

// Events only one tool sends. A load that finishes after the visitor has gone
// to another page still belongs to the tool that started it.
const APP_BY_PREFIX: [string, string][] = [
  ["results_", "results"],
  ["prediction_", "predict"],
  ["tier_", "tier"],
  ["recap_", "recap"],
  ["profile_", "profile"],
  ["tournament_page_", "tournament"],
  ["tournament_tab_", "tournament"],
];

export const resolveApp = (
  event: string,
  props: Record<string, unknown>,
): string => {
  const surface = props.export_surface ?? props.surface;
  if (typeof surface === "string") {
    const app = APP_BY_SURFACE[surface] ?? surface;
    if (APPS.has(app)) return app;
  }
  const owner = APP_BY_PREFIX.find(([prefix]) => event.startsWith(prefix));
  if (owner) return owner[1];
  // `/ja/ranker` is the ranker: the language is not part of which tool it is.
  const segment =
    stripLocale(String(props.$pathname ?? "")).split("/")[1] ?? "";
  return APP_BY_SEGMENT[segment] ?? "other";
};
