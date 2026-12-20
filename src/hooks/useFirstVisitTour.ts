import { useEffect, useState } from "react";

import { useLatestCallback } from "@/hooks/useLatestCallback";
import { stopTour, type TourTrigger } from "@/utils/tour/runTour";
import { hasSeenTour, markTourSeen } from "@/utils/tour/toolTour";

// Long enough for the page to be laid out.
const START_DELAY_MS = 600;

// Starts a tool's walkthrough the first time its screen is shown, ends a
// running one when the screen goes away, and returns a way to play it again.
// `returning` is someone whose work here is older than the tour (the screen
// came up filled in from storage): they are not shown it.
export const useFirstVisitTour = (
  seenKey: string,
  run: (trigger: TourTrigger) => void,
  { returning = false }: { returning?: boolean } = {},
) => {
  const start = useLatestCallback(run);

  // Decided once, as the screen first shows.
  const [plan] = useState<"start" | "mark" | "none">(() => {
    if (hasSeenTour(seenKey)) return "none";
    if (returning) return "mark";
    // Scripted browsers (the promo recorders, the golden tests).
    return navigator.webdriver ? "none" : "start";
  });

  useEffect(() => {
    if (plan === "mark") markTourSeen(seenKey);
    if (plan !== "start") return stopTour;
    const timer = window.setTimeout(() => start("auto"), START_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      stopTour();
    };
  }, [plan, seenKey, start]);

  return () => start("manual");
};
