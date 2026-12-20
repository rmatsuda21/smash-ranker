import { msg } from "@lingui/core/macro";

import { PREF_KEYS } from "@/consts/prefKeys";
import { PREDICT_TOUR_TARGET } from "@/consts/predict/tour";
import type { TourStep, TourTrigger } from "@/utils/tour/runTour";
import { startToolTour, type TourTabs } from "@/utils/tour/toolTour";

// The two panes of the prediction maker, which are tabs on a phone.
export type PredictTourTab = "entrants" | "predictions";

// The prediction maker's walkthrough, shown the first time a tournament is
// loaded (see src/utils/tour/toolTour.ts). A step's data is the pane it is
// about. Steps name no position: the layout differs by screen.
const steps: TourStep<PredictTourTab>[] = [
  {
    title: msg`Welcome to Predictions`,
    body: msg`Call the results before the tournament is played, and share your picks as an image.`,
  },
  {
    target: PREDICT_TOUR_TARGET.POOL,
    data: "entrants",
    title: msg`The entrants`,
    body: msg`Everyone entered, in seed order. Search for a player, and pick one to add them to your predictions.`,
  },
  {
    target: PREDICT_TOUR_TARGET.LIST,
    data: "predictions",
    title: msg`Your predictions`,
    body: msg`Choose how many places to call and drag players into order. Auto-fill completes the list by seed, and Generate Graphic makes the image.`,
  },
  {
    target: PREDICT_TOUR_TARGET.INVITE,
    title: msg`Invite others`,
    body: msg`Copy a link that opens this tournament for someone else to predict.`,
  },
];

export const startPredictTour = (
  trigger: TourTrigger,
  tabs: TourTabs<PredictTourTab>,
): Promise<void> =>
  startToolTour({
    surface: "predict",
    seenKey: PREF_KEYS.PREDICT_TOUR_SEEN,
    trigger,
    steps,
    tabs,
  });
