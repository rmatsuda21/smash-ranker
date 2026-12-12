import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";

import { PREF_KEYS } from "@/consts/prefKeys";
import {
  THUMBNAIL_TOUR_SAMPLE,
  THUMBNAIL_TOUR_TARGET,
  THUMBNAIL_WIDE_QUERY,
} from "@/consts/thumbnail/tour";
import type { ThumbnailTab } from "@/types/thumbnail/Thumbnail";
import {
  startTour,
  stopTour,
  type TourStep,
  type TourTrigger,
} from "@/utils/tour/runTour";
import { getPref, setPref } from "@/utils/prefs";

// The thumbnail maker's walkthrough for someone new (see
// src/utils/tour/runTour.ts). A step's data is the tab it is about, opened
// as it shows. Steps name no position: the layout differs by screen.

const previewBody = (): MessageDescriptor =>
  window.matchMedia("(pointer: coarse)").matches
    ? msg`Every change shows up here right away. Drag a character or the logo to move it, and tap a text to style it.`
    : msg`Every change shows up here right away. Drag a character or the logo to move it, scroll over it to resize it, and click a text to style it.`;

const getSteps = (page: ThumbnailTourPage): TourStep<ThumbnailTab>[] => {
  // On a wide screen the templates are a strip under the preview; below
  // that they are a tab.
  const wide = window.matchMedia(THUMBNAIL_WIDE_QUERY).matches;
  // Someone with no event gets an example loaded, to see what a link does.
  const sample = !page.hasEvent();
  let loading: Promise<unknown> | null = null;
  const steps: TourStep<ThumbnailTab>[] = [
    {
      title: msg`Welcome to the Thumbnail Maker`,
      body: msg`Make a "Player A vs Player B" thumbnail for a match video. This tour takes less than a minute.`,
    },
    {
      target: THUMBNAIL_TOUR_TARGET.URL,
      title: msg`Start with your event`,
      body: sample
        ? msg`Paste a start.gg or Hivee event link to list its sets, each with its players, characters and round filled in. To show you how, this tour loads ${THUMBNAIL_TOUR_SAMPLE.name} as an example.`
        : msg`Paste a start.gg or Hivee event link to list its sets, each with its players, characters and round filled in. You can also skip this and type a match in yourself.`,
    },
    {
      // A column of its own on a wide screen, a tab below that.
      target: wide ? THUMBNAIL_TOUR_TARGET.SETS : THUMBNAIL_TOUR_TARGET.PANEL,
      data: wide ? undefined : "sets",
      title: msg`The event's sets`,
      body: sample
        ? msg`These are the sets of ${THUMBNAIL_TOUR_SAMPLE.name}. Pick one to fill in the match, and tick the ones you want to save all at once. Close event, in the list, takes the example away.`
        : msg`Every set of the event, newest first. Pick one to fill in the match, and tick the ones you want to save all at once.`,
      // The example is loaded as the step before shows.
      ready: () => loading ?? Promise.resolve(),
      // Nothing to show when it could not be loaded.
      skip: () => !page.hasEvent(),
    },
    {
      target: THUMBNAIL_TOUR_TARGET.PREVIEW,
      title: msg`Your thumbnail`,
      body: previewBody(),
    },
    {
      target: THUMBNAIL_TOUR_TARGET.ARRANGE,
      title: msg`Move text and grid`,
      body: msg`Turn on Move text to drag the names, the round and the event name where you want them. Grid shows lines to place things by.`,
    },
    {
      target: THUMBNAIL_TOUR_TARGET.PANEL,
      data: "match",
      title: msg`Match`,
      body: msg`The two players: names, sponsors, characters and costumes, and the round they played.`,
    },
    {
      target: wide
        ? THUMBNAIL_TOUR_TARGET.TEMPLATES
        : THUMBNAIL_TOUR_TARGET.PANEL,
      data: wide ? undefined : "template",
      title: msg`Templates`,
      body: msg`Choose a layout. Your match and colors carry over, so try as many as you like.`,
    },
    {
      target: THUMBNAIL_TOUR_TARGET.PANEL,
      data: "look",
      title: msg`Look`,
      body: msg`Set the two side colors, the logo and the font, and give each text its own color, outline and size.`,
    },
    {
      target: THUMBNAIL_TOUR_TARGET.SAVE,
      title: msg`Save`,
      body: msg`Download or copy the finished image. With an event loaded you can save every ticked set at once.`,
    },
  ];
  return steps.map((step) =>
    sample && step.target === THUMBNAIL_TOUR_TARGET.URL
      ? {
          ...step,
          // Started as the step shows, so it is usually in by Next.
          begin: () => {
            loading ??= page.loadEvent(THUMBNAIL_TOUR_SAMPLE.url);
          },
        }
      : step,
  );
};

export const hasSeenThumbnailTour = (): boolean =>
  getPref(PREF_KEYS.THUMBNAIL_TOUR_SEEN) !== undefined;

export const stopThumbnailTour = stopTour;

// The tabs and the loaded event are the page's own: it hands over how to
// read and set the tab, whether an event is loaded, and how to load one.
export type ThumbnailTourPage = {
  getTab: () => ThumbnailTab;
  setTab: (tab: ThumbnailTab) => void;
  hasEvent: () => boolean;
  loadEvent: (url: string) => Promise<unknown>;
};

export const startThumbnailTour = (
  trigger: TourTrigger,
  page: ThumbnailTourPage,
): Promise<void> => {
  let before: ThumbnailTab = "match";

  return startTour({
    surface: "thumbnail",
    trigger,
    steps: getSteps(page),
    onStart: () => {
      before = page.getTab();
      setPref(PREF_KEYS.THUMBNAIL_TOUR_SEEN, "1");
    },
    onStep: (step, refresh) => {
      step.begin?.();
      if (!step.data || step.data === page.getTab()) return;
      page.setTab(step.data);
      // The tab's content is drawn after this; measure the target again.
      window.setTimeout(refresh, 50);
    },
    // The tab that was open comes back.
    onEnd: () => page.setTab(before),
  });
};
