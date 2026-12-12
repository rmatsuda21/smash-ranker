import { useEffect, useState } from "react";

import { useLatestCallback } from "@/hooks/useLatestCallback";
import {
  hasSeenThumbnailTour,
  startThumbnailTour,
  stopThumbnailTour,
  type ThumbnailTourPage,
} from "@/utils/thumbnail/thumbnailTour";
import { readToolLink } from "@/utils/user/toolLinks";

// Long enough for the page to be laid out.
const START_DELAY_MS = 600;

// Starts the thumbnail maker's walkthrough on someone's first visit, ends a
// running one when the page goes away, and returns a way to play it again.
export const useThumbnailTour = (page: ThumbnailTourPage) => {
  const start = useLatestCallback((trigger: "auto" | "manual") => {
    void startThumbnailTour(trigger, page);
  });

  // Decided during the first render: the page takes a tool link out of the
  // address in an effect of its own.
  const [shouldStart] = useState(
    () =>
      !hasSeenThumbnailTour() &&
      // A link that loads an event has the visitor busy already.
      !readToolLink() &&
      // Scripted browsers (the promo recorders).
      !navigator.webdriver,
  );

  useEffect(() => {
    if (!shouldStart) return stopThumbnailTour;
    const timer = window.setTimeout(() => start("auto"), START_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      stopThumbnailTour();
    };
  }, [shouldStart, start]);

  return () => start("manual");
};
