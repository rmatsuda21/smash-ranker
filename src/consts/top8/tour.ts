// The parts of the ranker its walkthrough points at. A component marks
// itself with `data-tour={TOUR_TARGET.X}`; the steps are in
// src/utils/top8/rankerTour.ts.
export const TOUR_TARGET = {
  URL: "tournament-url",
  PREVIEW: "preview",
  EDITOR: "editor",
  EXPORT: "export",
} as const;

export type TourTarget = (typeof TOUR_TARGET)[keyof typeof TOUR_TARGET];

export const tourSelector = (target: TourTarget): string =>
  `[data-tour="${target}"]`;

// The class the walkthrough's popover carries; styled in Ranker.module.scss.
export const TOUR_POPOVER_CLASS = "ranker-tour";
// The skip button the tour adds to that popover's footer.
export const TOUR_SKIP_CLASS = "ranker-tour-skip";
