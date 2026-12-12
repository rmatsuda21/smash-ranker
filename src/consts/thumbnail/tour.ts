// The parts of the thumbnail maker its walkthrough points at; the steps are
// in src/utils/thumbnail/thumbnailTour.ts.
export const THUMBNAIL_TOUR_TARGET = {
  URL: "thumbnail-url",
  SETS: "thumbnail-sets",
  PREVIEW: "thumbnail-preview",
  ARRANGE: "thumbnail-arrange",
  TEMPLATES: "thumbnail-templates",
  PANEL: "thumbnail-panel",
  SAVE: "thumbnail-save",
} as const;

// The event the walkthrough loads to show how an event's sets work, for
// someone with none loaded: the latest Kagaribi. Changed by hand when there
// is a newer one.
export const THUMBNAIL_TOUR_SAMPLE = {
  name: "Kagaribi #16",
  url: "https://www.start.gg/tournament/16-kagaribi-16/event/singles",
};

// From here the thumbnail maker is three columns; below it, tabs.
export const THUMBNAIL_WIDE_QUERY = "(min-width: 1024px)";
