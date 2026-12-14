import { useMemo } from "react";

import { RECENT_EVENTS_FETCHED } from "@/consts/home";
import {
  getHomeSampleEvents,
  HOME_SAMPLE_TAG,
} from "@/consts/homePrototypes";
import { useUserEvents } from "@/hooks/user/useUserEvents";
import { useAuthUser } from "@/store/authStore";
import type { UserEvent } from "@/types/user/UserEvent";

export type HomeData = {
  // Null when nobody is logged in.
  tag: string | null;
  // Finished events, newest first.
  past: UserEvent[];
  // The soonest event still to come.
  next: UserEvent | null;
  loading: boolean;
};

// What a home page prototype shows about the player: the logged-in user's
// events (the home page's own request), or made-up ones with `sample`.
export const useHomeData = (sample: boolean): HomeData => {
  const user = useAuthUser();
  const { events, status } = useUserEvents({
    perPage: RECENT_EVENTS_FETCHED,
    maxPages: 1,
  });

  return useMemo(() => {
    const list = sample ? getHomeSampleEvents() : events;
    const now = Date.now();
    const past = list.filter((e) => e.startAt === null || e.startAt <= now);
    const upcoming = list.filter((e) => e.startAt !== null && e.startAt > now);
    return {
      tag: sample ? HOME_SAMPLE_TAG : (user?.gamerTag ?? null),
      past,
      next: upcoming[upcoming.length - 1] ?? null,
      loading: !sample && status === "loading" && events.length === 0,
    };
  }, [sample, events, status, user]);
};
