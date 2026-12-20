import { msg } from "@lingui/core/macro";

import { PREF_KEYS } from "@/consts/prefKeys";
import { TIER_TOUR_TARGET } from "@/consts/tierlist/tour";
import type { TourStep, TourTrigger } from "@/utils/tour/runTour";
import { startToolTour } from "@/utils/tour/toolTour";

// The tier list maker's walkthrough for someone new (see
// src/utils/tour/toolTour.ts). Steps name no position: the layout differs
// by screen.
const steps = (): TourStep[] => [
  {
    title: msg`Welcome to the Tier List Maker`,
    body: msg`Rank a game's characters by dragging them into tiers. This tour takes less than a minute.`,
  },
  {
    target: TIER_TOUR_TARGET.POOL,
    title: msg`The characters`,
    body: window.matchMedia("(pointer: coarse)").matches
      ? msg`Everyone who is not ranked yet. Drag a character into a tier.`
      : msg`Everyone who is not ranked yet. Drag a character into a tier, and right-click one to change its costume.`,
  },
  {
    target: TIER_TOUR_TARGET.LIST,
    title: msg`Your tiers`,
    body: msg`Drag characters between tiers and along a row to order them. Each tier's name and color can be changed, and tiers added or removed.`,
  },
  {
    target: TIER_TOUR_TARGET.DESIGN,
    title: msg`The look`,
    body: msg`Pick the game, the layout, how characters are drawn, the colors and the label font.`,
  },
  {
    target: TIER_TOUR_TARGET.SAVE,
    title: msg`Save`,
    body: msg`Download or copy the finished list as an image.`,
  },
];

export const startTierListTour = (trigger: TourTrigger): Promise<void> =>
  startToolTour({
    surface: "tierlist",
    seenKey: PREF_KEYS.TIER_LIST_TOUR_SEEN,
    trigger,
    steps: steps(),
  });
