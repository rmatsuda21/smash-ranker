import { tourSelector } from "@/consts/tour";
import { getPref, setPref } from "@/utils/prefs";
import {
  startTour,
  type TourStep,
  type TourTrigger,
} from "@/utils/tour/runTour";

// A tool's walkthrough as most tools need it (see runTour.ts): shown once,
// remembered under a pref, and able to open the tab a step is about. A
// step's `data` is that tab.

// How a page with tabs lets a tour read and set the open one.
export type TourTabs<Tab> = {
  get: () => Tab;
  set: (tab: Tab) => void;
};

export const hasSeenTour = (seenKey: string): boolean =>
  getPref(seenKey) !== undefined;

export const markTourSeen = (seenKey: string): void => setPref(seenKey, "1");

export const startToolTour = <Tab = undefined>({
  surface,
  seenKey,
  trigger,
  steps,
  tabs,
}: {
  surface: string;
  seenKey: string;
  trigger: TourTrigger;
  steps: TourStep<Tab>[];
  tabs?: TourTabs<Tab>;
}): Promise<void> => {
  let before: Tab | undefined;

  return startTour<Tab>({
    surface,
    trigger,
    // A step whose target is not on the page is left out.
    steps: steps.map((step) => ({
      ...step,
      skip: () =>
        (step.skip?.() ?? false) ||
        (step.target !== undefined &&
          document.querySelector(tourSelector(step.target)) === null),
    })),
    onStart: () => {
      before = tabs?.get();
      markTourSeen(seenKey);
    },
    onStep: (step, refresh) => {
      step.begin?.();
      if (!tabs || step.data === undefined || step.data === tabs.get()) return;
      tabs.set(step.data);
      // The tab's content is drawn after this; measure the target again.
      window.setTimeout(refresh, 50);
    },
    // The tab that was open comes back.
    onEnd: () => {
      if (tabs && before !== undefined) tabs.set(before);
    },
  });
};
