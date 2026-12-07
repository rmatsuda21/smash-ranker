import { useEffect, useState } from "react";

import {
  hasSeenRankerTour,
  startRankerTour,
  stopRankerTour,
} from "@/utils/top8/rankerTour";
import { readToolLink } from "@/utils/user/toolLinks";

// Long enough for the toolbar and side panel to be laid out.
const START_DELAY_MS = 600;

// Starts the ranker's walkthrough on someone's first visit, and ends a
// running one when the ranker goes away.
export const useRankerTourAutoStart = () => {
  // Decided during the first render: the tournament loader takes a tool
  // link out of the address in its own effect, which runs before this one.
  const [shouldStart] = useState(
    () =>
      !hasSeenRankerTour() &&
      // A link that loads an event opens with a question of its own; the
      // tour waits for a visit without one.
      !readToolLink() &&
      // Scripted browsers (the promo recorders, the golden tests).
      !navigator.webdriver,
  );

  useEffect(() => {
    if (!shouldStart) return stopRankerTour;
    const timer = window.setTimeout(() => {
      void startRankerTour("auto");
    }, START_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      stopRankerTour();
    };
  }, [shouldStart]);
};
