import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import { PREF_KEYS } from "@/consts/prefKeys";
import { TOUR_TARGET } from "@/consts/top8/tour";
import { useEditorStore } from "@/store/editorStore";
import { EditorTab } from "@/types/top8/Editor";
import { getPref, setPref } from "@/utils/prefs";
import {
  startTour,
  stopTour,
  type TourStep,
  type TourTrigger,
} from "@/utils/tour/runTour";
import { getDeviceRenderProfile } from "@/utils/top8/renderProfile";

// The ranker's walkthrough for someone new (see src/utils/tour/runTour.ts).
// A step's data is the side panel tab it is about, opened as it shows.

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

const getSteps = (): TourStep<EditorTab>[] => [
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
    data: EditorTab.PLAYERS,
    title: msg`Players`,
    body: msg`Pick a player from the row at the top, then fix their name, choose characters and costumes, or add a sponsor and country.`,
  },
  {
    target: TOUR_TARGET.EDITOR,
    data: EditorTab.TEMPLATES,
    title: msg`Templates`,
    body: msg`Choose a layout. Your players and tournament carry over, so try as many as you like.`,
  },
  {
    target: TOUR_TARGET.EDITOR,
    data: EditorTab.DESIGN,
    title: msg`Design`,
    body: msg`Change the colors, font and background to match your event. The Tournament and Texts tabs hold the event details and the wording.`,
  },
  {
    target: TOUR_TARGET.EXPORT,
    title: msg`Save or share`,
    body: msg`Download the finished image or share it straight from here. The gear beside the tabs can replay this tour.`,
  },
];

export const hasSeenRankerTour = (): boolean =>
  getPref(PREF_KEYS.RANKER_TOUR_SEEN) !== undefined;

export const stopRankerTour = stopTour;

const showTab = (tab: EditorTab, refresh: () => void) => {
  const { activeTab, isSidePanelOpen, dispatch } = useEditorStore.getState();
  if (activeTab === tab && isSidePanelOpen) return;
  dispatch({ type: "SET_ACTIVE_TAB", payload: tab });
  // The highlight was measured while the panel was still opening.
  if (!isSidePanelOpen) window.setTimeout(refresh, PANEL_TRANSITION_MS);
};

export const startRankerTour = (trigger: TourTrigger): Promise<void> => {
  let before: { activeTab: EditorTab | null; isSidePanelOpen: boolean };

  return startTour({
    surface: "ranker",
    trigger,
    steps: getSteps(),
    onStart: () => {
      const editor = useEditorStore.getState();
      before = {
        activeTab: editor.activeTab ?? null,
        isSidePanelOpen: editor.isSidePanelOpen,
      };
      setPref(PREF_KEYS.RANKER_TOUR_SEEN, "1");
    },
    onStep: (step, refresh) => {
      if (step.data) showTab(step.data, refresh);
    },
    // The tab that was open comes back.
    onEnd: () => {
      const { dispatch } = useEditorStore.getState();
      if (before.isSidePanelOpen) {
        dispatch({
          type: "SET_ACTIVE_TAB",
          payload: before.activeTab ?? EditorTab.PLAYERS,
        });
      } else {
        dispatch({ type: "CLOSE_SIDE_PANEL" });
      }
    },
  });
};
