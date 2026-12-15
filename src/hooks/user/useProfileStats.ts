import { useMemo } from "react";

import type { ProfileData } from "@/hooks/user/useProfileData";
import { isKnownCharacter } from "@/utils/top8/characterCatalog";
import { computeCareerStats, computeSetStats } from "@/utils/user/careerStats";

// What the profile page reads off a player's history, and how far along
// its loading is.
export const useProfileStats = (data: ProfileData) => {
  const { events, sets, eventsStatus, setsStatus } = data;
  const career = useMemo(() => computeCareerStats(events), [events]);
  const setStats = useMemo(
    () => computeSetStats(sets, isKnownCharacter),
    [sets],
  );
  return {
    career,
    setStats,
    // Something from the tournaments can be shown (the first page is in).
    hasEvents: events.length > 0 || eventsStatus !== "loading",
    eventsDone: eventsStatus !== "loading",
    setsDone: setsStatus !== "loading",
    incomplete:
      eventsStatus !== "loading" &&
      (eventsStatus === "error" || setsStatus === "error"),
  };
};
