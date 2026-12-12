// Shared by every tool's walkthrough (src/utils/tour/runTour.ts). A
// component marks itself with `data-tour="<target>"`.
export const tourSelector = (target: string): string =>
  `[data-tour="${target}"]`;

// The class the walkthrough's popover carries; styled in
// src/components/shared/Tour/tour.module.scss.
export const TOUR_POPOVER_CLASS = "ranker-tour";
// The skip button the tour adds to that popover's footer.
export const TOUR_SKIP_CLASS = "ranker-tour-skip";
