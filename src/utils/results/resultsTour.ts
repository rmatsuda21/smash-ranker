import { msg } from "@lingui/core/macro";

import { PREF_KEYS } from "@/consts/prefKeys";
import { RESULTS_TOUR_TARGET } from "@/consts/results/tour";
import type { TourStep, TourTrigger } from "@/utils/tour/runTour";
import { startToolTour, type TourTabs } from "@/utils/tour/toolTour";

// The two panes of the tournament recap, which are tabs on a phone.
export type ResultsTourTab = "entrants" | "results";

// The tournament recap's walkthrough, shown the first time a tournament is
// loaded (see src/utils/tour/toolTour.ts). A step's data is the pane it is
// about. Steps name no position: the layout differs by screen.
const steps: TourStep<ResultsTourTab>[] = [
  {
    title: msg`Welcome to the Tournament Recap`,
    body: msg`Turn one player's run at a tournament into an image: placement, record and every set.`,
  },
  {
    target: RESULTS_TOUR_TARGET.PICKER,
    data: "entrants",
    title: msg`Pick a player`,
    body: msg`Everyone who entered. Search for a name and pick the player whose run you want.`,
  },
  {
    target: RESULTS_TOUR_TARGET.RUN,
    data: "results",
    title: msg`Their run`,
    body: msg`The player's placement, record and sets in the order they were played. Generate Graphic turns it into an image to download or copy.`,
  },
  {
    target: RESULTS_TOUR_TARGET.TOURNAMENT,
    title: msg`The tournament`,
    body: msg`The button beside the tournament loads its latest results again, for an event still being played.`,
  },
];

export const startResultsTour = (
  trigger: TourTrigger,
  tabs: TourTabs<ResultsTourTab>,
): Promise<void> =>
  startToolTour({
    surface: "results",
    seenKey: PREF_KEYS.RESULTS_TOUR_SEEN,
    trigger,
    steps,
    tabs,
  });
