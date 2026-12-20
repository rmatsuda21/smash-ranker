import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

// How many of the user's events the home page asks start.gg for: enough to
// find the latest finished one past a few upcoming registrations, and still
// show a short list under it. The tools' landing screens ask for the same
// page, so it is fetched once.
export const RECENT_EVENTS_FETCHED = 8;

export type HomeToolId = "ranker" | "tier" | "recap" | "thumbnail" | "predict";

export type HomeTool = {
  id: HomeToolId;
  to: string;
  title: MessageDescriptor;
  // A few words at most: the pictures do the explaining.
  caption: MessageDescriptor;
};

// The home page's panels, in order.
export const HOME_TOOLS: HomeTool[] = [
  {
    id: "ranker",
    to: "/ranker",
    title: msg`Tournament Ranker`,
    caption: msg`Top 8 graphic generator`,
  },
  {
    id: "tier",
    to: "/tier",
    title: msg`Tier List Maker`,
    caption: msg`Character tier lists`,
  },
  {
    id: "recap",
    to: "/results",
    title: msg`Tournament Recap`,
    caption: msg`Your run, set by set`,
  },
  {
    id: "thumbnail",
    to: "/thumbnail",
    title: msg`Thumbnail Maker`,
    caption: msg`Video thumbnails`,
  },
  {
    id: "predict",
    to: "/predict",
    title: msg`Predictions`,
    caption: msg`Bracket predictions`,
  },
];
