import { i18n } from "@lingui/core";
import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import type { Driver, DriveStep } from "driver.js";

import { PREF_KEYS } from "@/consts/prefKeys";
import {
  TOUR_POPOVER_CLASS,
  TOUR_SKIP_CLASS,
  TOUR_TARGET,
  tourSelector,
  type TourTarget,
} from "@/consts/top8/tour";
import { useEditorStore } from "@/store/editorStore";
import { EditorTab } from "@/types/top8/Editor";
import { logError, logEvent } from "@/utils/observability/log";
import { getPref, setPref } from "@/utils/prefs";
import { isChunkLoadError } from "@/utils/staleChunk";
import { getDeviceRenderProfile } from "@/utils/top8/renderProfile";

// The ranker's walkthrough for someone new: a handful of popovers, each
// pointing at one part of the screen. driver.js draws them; it and its
// stylesheet are fetched only when a tour starts.

type TourStep = {
  // Nothing to point at: the popover sits in the middle of the screen.
  target?: TourTarget;
  // The side panel tab the step is about, opened as the step shows.
  tab?: EditorTab;
  title: MessageDescriptor;
  body: MessageDescriptor;
};

const NARROW_QUERY = "(max-width: 768px)";
// The side panel takes this long to open (--duration-slow).
const PANEL_TRANSITION_MS = 350;

const previewBody = (): MessageDescriptor => {
  if (getDeviceRenderProfile().interactive) {
    return msg`Every change shows up here right away. Click a player on the graphic to edit them.`;
  }
  // The phone layout's preview is a strip with a button to enlarge it.
  if (window.matchMedia(NARROW_QUERY).matches) {
    return msg`Every change shows up here right away. The button in its corner enlarges the preview.`;
  }
  return msg`Every change shows up here right away.`;
};

const getSteps = (): TourStep[] => [
  {
    title: msg`Welcome to the Ranker`,
    body: msg`Turn tournament results into a Top 8 graphic you can post. This tour takes less than a minute.`,
  },
  {
    target: TOUR_TARGET.URL,
    title: msg`Start with your tournament`,
    body: msg`Paste a start.gg, Challonge, Tonamel or Hivee event link to fill in the players, their characters and the event details.`,
  },
  {
    target: TOUR_TARGET.PREVIEW,
    title: msg`Your graphic`,
    body: previewBody(),
  },
  {
    target: TOUR_TARGET.EDITOR,
    tab: EditorTab.PLAYERS,
    title: msg`Players`,
    body: msg`Pick a player from the row at the top, then fix their name, choose characters and costumes, or add a sponsor and country.`,
  },
  {
    target: TOUR_TARGET.EDITOR,
    tab: EditorTab.TEMPLATES,
    title: msg`Templates`,
    body: msg`Choose a layout. Your players and tournament carry over, so try as many as you like.`,
  },
  {
    target: TOUR_TARGET.EDITOR,
    tab: EditorTab.DESIGN,
    title: msg`Design`,
    body: msg`Change the colors, font and background to match your event. The Tournament and Texts tabs hold the event details and the wording.`,
  },
  {
    target: TOUR_TARGET.EXPORT,
    title: msg`Save or share`,
    body: msg`Download the finished image or share it straight from here. The gear beside the tabs can replay this tour.`,
  },
];

type Trigger = "auto" | "manual";

let active: Driver | null = null;
// Raised by every start and stop, so a start still waiting for driver.js
// knows it has been overtaken.
let generation = 0;

export const hasSeenRankerTour = (): boolean =>
  getPref(PREF_KEYS.RANKER_TOUR_SEEN) !== undefined;

export const stopRankerTour = (): void => {
  generation += 1;
  active?.destroy();
  active = null;
};

const showTab = (tab: EditorTab, tour: Driver) => {
  const { activeTab, isSidePanelOpen, dispatch } = useEditorStore.getState();
  if (activeTab === tab && isSidePanelOpen) return;
  dispatch({ type: "SET_ACTIVE_TAB", payload: tab });
  // The highlight was measured while the panel was still opening.
  if (!isSidePanelOpen) {
    window.setTimeout(() => {
      if (active === tour) tour.refresh();
    }, PANEL_TRANSITION_MS);
  }
};

export const startRankerTour = async (trigger: Trigger): Promise<void> => {
  stopRankerTour();
  const mine = generation;

  let createDriver: typeof import("driver.js").driver;
  try {
    const [module] = await Promise.all([
      import("driver.js"),
      import("driver.js/dist/driver.css"),
    ]);
    createDriver = module.driver;
  } catch (error) {
    // A stale deploy is handled by the page's own reload; the tour is
    // offered again on the next visit either way.
    if (!isChunkLoadError(error)) {
      logError(error, { area: "ranker_tour", stage: "load" });
    }
    return;
  }
  if (mine !== generation) return;

  const editor = useEditorStore.getState();
  const before = {
    activeTab: editor.activeTab,
    isSidePanelOpen: editor.isSidePanelOpen,
  };

  const tourSteps = getSteps();
  const steps: DriveStep[] = tourSteps.map((step, index) => ({
    element: step.target ? tourSelector(step.target) : undefined,
    data: { tab: step.tab },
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
    onPopoverRender: (popover) => {
      if (popover.footer.querySelector(`.${TOUR_SKIP_CLASS}`)) return;
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = TOUR_SKIP_CLASS;
      skip.textContent = i18n._(msg`Skip tour`);
      skip.addEventListener("click", () => tour.destroy());
      popover.footer.insertBefore(skip, popover.footerButtons);
    },
    onHighlightStarted: (_element, step) => {
      const tab = step.data?.tab as EditorTab | undefined;
      if (tab) showTab(tab, tour);
    },
    onDestroyed: (_element, _step, { reason, index }) => {
      if (active === tour) active = null;

      const { dispatch } = useEditorStore.getState();
      if (before.isSidePanelOpen) {
        dispatch({
          type: "SET_ACTIVE_TAB",
          payload: before.activeTab ?? EditorTab.PLAYERS,
        });
      } else {
        dispatch({ type: "CLOSE_SIDE_PANEL" });
      }

      if (reason === "done") {
        logEvent("tour_finish", { surface: "ranker", trigger });
      } else {
        logEvent("tour_dismiss", {
          surface: "ranker",
          trigger,
          step_index: index ?? 0,
          step_count: steps.length,
        });
      }
    },
  });

  active = tour;
  setPref(PREF_KEYS.RANKER_TOUR_SEEN, "1");
  logEvent("tour_start", { surface: "ranker", trigger });
  tour.drive();
};
