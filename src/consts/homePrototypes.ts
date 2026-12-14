import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

import type { Platform } from "@/consts/platforms";
import type { UserEvent } from "@/types/user/UserEvent";

// The home page prototypes (`/?home=a|b|c`): what they share.

export const HOME_PROTOTYPE_IDS = ["a", "b", "c"] as const;
export type HomePrototypeId = (typeof HOME_PROTOTYPE_IDS)[number];

export const HOME_PROTOTYPE_PARAM = "home";
// `&user=1` shows a prototype as a logged-in player would see it, with the
// sample tournaments below: nobody can log in on a plain `bun dev`.
export const HOME_SAMPLE_USER_PARAM = "user";

export type HomeToolId = "ranker" | "tier" | "recap" | "thumbnail" | "predict";

export type HomeTool = {
  id: HomeToolId;
  to: string;
  title: MessageDescriptor;
  caption: MessageDescriptor;
  // The platforms whose tournament links the tool loads; none for a tool
  // that takes no tournament.
  platforms: Platform[];
};

export const HOME_TOOLS: HomeTool[] = [
  {
    id: "ranker",
    to: "/ranker",
    title: msg`Tournament Ranker`,
    caption: msg`Top 8 graphics`,
    platforms: ["startgg", "challonge", "tonamel", "hivee"],
  },
  {
    id: "tier",
    to: "/tier",
    title: msg`Tier List Maker`,
    caption: msg`Character tier lists`,
    platforms: [],
  },
  {
    id: "recap",
    to: "/results",
    title: msg`Tournament Recap`,
    caption: msg`Your run, set by set`,
    platforms: ["startgg", "hivee"],
  },
  {
    id: "thumbnail",
    to: "/thumbnail",
    title: msg`Thumbnail Maker`,
    caption: msg`Video thumbnails`,
    platforms: ["startgg", "hivee"],
  },
  {
    id: "predict",
    to: "/predict",
    title: msg`Predictions`,
    caption: msg`Bracket predictions`,
    platforms: ["startgg", "challonge", "tonamel", "hivee"],
  },
];

// Template previews shown as a sample of what the ranker makes (ids of
// `defaultPreviews`), front one first.
export const HOME_SAMPLE_TEMPLATES = ["kagaribi", "neon-sign", "swiss"];

const DAY = 24 * 60 * 60 * 1000;

const sampleEvent = (
  id: number,
  tournament: string,
  daysAgo: number,
  placement: number | null,
  numEntrants: number,
  seed: number,
): UserEvent => ({
  id: `sample-${id}`,
  name: "Ultimate Singles",
  slug: `tournament/sample-${id}/event/ultimate-singles`,
  startAt: Date.now() - daysAgo * DAY,
  numEntrants,
  isOnline: false,
  isCompleted: daysAgo > 0,
  videogameName: "Super Smash Bros. Ultimate",
  entrantId: `sample-entrant-${id}`,
  seed,
  placement,
  tournament: {
    id: `sample-${id}`,
    name: tournament,
    city: "Tokyo",
    state: null,
    countryCode: "JP",
    iconUrl: null,
  },
});

export const HOME_SAMPLE_TAG = "SamplePlayer";

export const getHomeSampleEvents = (): UserEvent[] => [
  sampleEvent(1, "Sample Major 12", 6, 5, 512, 9),
  sampleEvent(2, "Friday Night Weekly #88", 13, 1, 48, 2),
  sampleEvent(3, "Sample Regional: Winter", 27, 17, 256, 14),
  sampleEvent(4, "Sample Open 2027", -20, null, 190, 12),
];
