import { useMemo } from "react";

import { RECENT_EVENTS_FETCHED } from "@/consts/home";
import { useUserEvents } from "@/hooks/user/useUserEvents";
import { useAuthUser } from "@/store/authStore";
import type { AuthUser } from "@/types/user/AuthUser";
import type { UserEvent } from "@/types/user/UserEvent";
import { getHomeSample, wantsHomeSample } from "@/utils/home/sampleData";

export type HomeData = {
  // The logged-in player, as their avatar draws them; null when nobody is.
  user: Pick<AuthUser, "avatarUrl" | "gamerTag" | "prefix"> | null;
  // How many events the player has entered in all, 0 until known.
  total: number;
  // Finished events, newest first.
  past: UserEvent[];
  // The soonest event still to come.
  next: UserEvent | null;
  loading: boolean;
};

// What the home page shows about the logged-in player: their latest events
// (the page the tools' landing screens ask for too, so it is fetched once).
export const useHomeData = (): HomeData => {
  const user = useAuthUser();
  const { events, status, total } = useUserEvents({
    perPage: RECENT_EVENTS_FETCHED,
    maxPages: 1,
  });

  return useMemo(() => {
    if (wantsHomeSample()) return getHomeSample();
    const now = Date.now();
    const past = events.filter((e) => e.startAt === null || e.startAt <= now);
    const upcoming = events.filter(
      (e) => e.startAt !== null && e.startAt > now,
    );
    return {
      user,
      total,
      past,
      next: upcoming[upcoming.length - 1] ?? null,
      loading: status === "loading" && events.length === 0,
    };
  }, [events, status, total, user]);
};
