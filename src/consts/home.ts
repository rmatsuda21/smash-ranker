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
  // What the tool does, in a sentence or two, under the open panel's name.
  // The home page is the one page every link to the site reaches, so this
  // is where a search engine reads what each tool is: name the games and
  // platforms, and keep it true.
  about: MessageDescriptor;
};

// The home page's panels, in order.
export const HOME_TOOLS: HomeTool[] = [
  {
    id: "ranker",
    to: "/ranker",
    title: msg`Tournament Ranker`,
    caption: msg`Top 8 graphic generator`,
    about: msg`Paste a start.gg, Challonge, Tonamel or Hivee bracket link and get a Super Smash Bros. Top 8 graphic. Pick a template, edit the players and characters, and save the results image.`,
  },
  {
    id: "tier",
    to: "/tier",
    title: msg`Tier List Maker`,
    caption: msg`Character tier lists`,
    about: msg`Drag every Smash Ultimate, Melee or Rivals 2 character into your own tiers, choose a layout and colors, and save the tier list as an image.`,
  },
  {
    id: "recap",
    to: "/results",
    title: msg`Tournament Recap`,
    caption: msg`Your run, set by set`,
    about: msg`Pick a player from a start.gg or Hivee event and get their whole tournament run as one image: placement, record, and every set with characters and scores.`,
  },
  {
    id: "thumbnail",
    to: "/thumbnail",
    title: msg`Thumbnail Maker`,
    caption: msg`Video thumbnails`,
    about: msg`Make YouTube thumbnails for tournament sets. A start.gg or Hivee link fills in the players, characters and round, and saves a whole event's thumbnails at once.`,
  },
  {
    id: "predict",
    to: "/predict",
    title: msg`Predictions`,
    caption: msg`Bracket predictions`,
    about: msg`Predict a tournament's final placements before it starts. Load the entrants from a bracket link, drag them into order and share your predictions as an image.`,
  },
];
