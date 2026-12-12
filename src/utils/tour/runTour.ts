import { i18n } from "@lingui/core";
import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import type { Driver, DriveStep } from "driver.js";

import {
  TOUR_POPOVER_CLASS,
  TOUR_SKIP_CLASS,
  tourSelector,
} from "@/consts/tour";
import { logError, logEvent } from "@/utils/observability/log";
import { isChunkLoadError } from "@/utils/staleChunk";

// A tool's walkthrough for someone new: a handful of popovers, each
// pointing at one part of the screen. driver.js draws them; it and its
// stylesheets are fetched only when a tour starts. One tour runs at a time.

export type TourStep<Data = undefined> = {
  // Nothing to point at: the popover sits in the middle of the screen.
  target?: string;
  title: MessageDescriptor;
  body: MessageDescriptor;
  // Handed to `onStep` as the step shows (a tab to open).
  data?: Data;
  // Called as the step shows, before `onStep` (starting a load the next
  // step waits for).
  begin?: () => void;
  // Something the step needs before it can show (an event being loaded):
  // Next waits for it, with the button saying so.
  ready?: () => Promise<unknown>;
  // Asked as the tour reaches the step: true leaves it out (what it points
  // at is not there).
  skip?: () => boolean;
};

export type TourTrigger = "auto" | "manual";

type TourOptions<Data> = {
  // Which tool, for the analytics events and error logs.
  surface: string;
  trigger: TourTrigger;
  steps: TourStep<Data>[];
  // Called once driver.js has loaded and the tour is about to show.
  onStart?: () => void;
  // Called as a step is about to be shown. `refresh` measures the step's
  // target again, for a step that changes the layout.
  onStep?: (step: TourStep<Data>, refresh: () => void) => void;
  // Called when the tour ends, however it ends.
  onEnd?: () => void;
};

let active: Driver | null = null;
// Raised by every start and stop, so a start still waiting for driver.js
// knows it has been overtaken.
let generation = 0;

export const stopTour = (): void => {
  generation += 1;
  active?.destroy();
  active = null;
};

export const startTour = async <Data = undefined>({
  surface,
  trigger,
  steps: tourSteps,
  onStart,
  onStep,
  onEnd,
}: TourOptions<Data>): Promise<void> => {
  stopTour();
  const mine = generation;

  let createDriver: typeof import("driver.js").driver;
  try {
    const [module] = await Promise.all([
      import("driver.js"),
      import("driver.js/dist/driver.css"),
      import("@/components/shared/Tour/tour.module.scss"),
    ]);
    createDriver = module.driver;
  } catch (error) {
    // A stale deploy is handled by the page's own reload; the tour is
    // offered again on the next visit either way.
    if (!isChunkLoadError(error)) {
      logError(error, { area: `${surface}_tour`, stage: "load" });
    }
    return;
  }
  if (mine !== generation) return;

  const steps: DriveStep[] = tourSteps.map((step, index) => ({
    element: step.target ? tourSelector(step.target) : undefined,
    data: { index },
    popover: {
      title: i18n._(step.title),
      description: i18n._(step.body),
      ...(index === 0
        ? {
            nextBtnText: i18n._(msg`Start tour`),
            showButtons: ["next", "close"] as const,
          }
        : {}),
    },
  }));

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // Waiting for a step's `ready`, and whether the last step's Done ended it.
  let busy = false;
  let finished = false;

  const tour = createDriver({
    steps,
    popoverClass: TOUR_POPOVER_CLASS,
    animate: !reducedMotion,
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: i18n._(msg`Next`),
    prevBtnText: i18n._(msg`Back`),
    doneBtnText: i18n._(msg`Done`),
    closeBtnLabel: i18n._(msg`Close tour`),
    // A stray tap beside the popover must not end the tour: the close
    // button and Escape do.
    overlayClickBehavior: "none",
    // The tour shows; nothing under it reacts until it is over.
    disableActiveInteraction: true,
    // Targets reach the screen's edges on a phone.
    stagePadding: 4,
    stageRadius: 8,
    overlayOpacity: 0.6,
    // driver.js has no skip button of its own. It builds the popover once
    // or once a step, so the button is added only where it is missing; the
    // stylesheet hides it on the last step, where Done is the way out.
    // Next and Back are ours, so a step can be waited for or left out.
    onNextClick: () => {
      if (busy) return;
      const from = tour.getActiveIndex() ?? 0;
      const go = () => {
        let index = from + 1;
        while (index < tourSteps.length && tourSteps[index].skip?.()) index++;
        if (index >= tourSteps.length) {
          finished = true;
          tour.destroy();
        } else {
          tour.moveTo(index);
        }
      };
      const ready = tourSteps[from + 1]?.ready;
      if (!ready) return go();
      busy = true;
      const button = document.querySelector<HTMLButtonElement>(
        ".driver-popover-next-btn",
      );
      if (button) {
        button.disabled = true;
        button.textContent = i18n._(msg`Loading…`);
      }
      // A failed load is the step's to deal with (its `skip`).
      void ready()
        .catch(() => {})
        .then(() => {
          busy = false;
          if (active === tour && tour.getActiveIndex() === from) go();
        });
    },
    onPrevClick: () => {
      if (busy) return;
      let index = (tour.getActiveIndex() ?? 0) - 1;
      while (index > 0 && tourSteps[index].skip?.()) index--;
      if (index >= 0) tour.moveTo(index);
    },
    onPopoverRender: (popover) => {
      if (popover.footer.querySelector(`.${TOUR_SKIP_CLASS}`)) return;
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = TOUR_SKIP_CLASS;
      skip.textContent = i18n._(msg`Skip tour`);
      skip.addEventListener("click", () => tour.destroy());
      popover.footer.insertBefore(skip, popover.footerButtons);
    },
    onHighlightStarted: (_element, shown) => {
      const step = tourSteps[(shown.data?.index as number | undefined) ?? -1];
      if (step) {
        onStep?.(step, () => {
          if (active === tour) tour.refresh();
        });
      }
    },
    onDestroyed: (_element, _step, { index }) => {
      if (active === tour) active = null;
      onEnd?.();

      if (finished) {
        logEvent("tour_finish", { surface, trigger });
      } else {
        logEvent("tour_dismiss", {
          surface,
          trigger,
          step_index: index ?? 0,
          step_count: steps.length,
        });
      }
    },
  });

  active = tour;
  onStart?.();
  logEvent("tour_start", { surface, trigger });
  tour.drive();
};
