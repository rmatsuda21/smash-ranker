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
