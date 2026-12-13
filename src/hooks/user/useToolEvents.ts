import { RECENT_EVENTS_FETCHED } from "@/consts/home";
import { useUserEvents } from "@/hooks/user/useUserEvents";
import { useAuthUser } from "@/store/authStore";

// Which of the logged-in user's events a tool offers to start from: the
// ones still to come (a prediction) or the ones they played (a recap).
export type ToolEventsKind = "upcoming" | "past";

// The logged-in user's latest events that a tool can start from, the best
// pick first. The same request as the home page's list, so arriving from
// there costs nothing. Empty for someone not logged in.
export const useToolEvents = (wanted: ToolEventsKind) => {
  const user = useAuthUser();
  const { events, status } = useUserEvents({
    perPage: RECENT_EVENTS_FETCHED,
    maxPages: 1,
  });

  const now = Date.now();
  const offered =
    wanted === "upcoming"
      ? events
          .filter((e) => e.startAt !== null && e.startAt > now)
          // Newest first as fetched: the soonest goes on top.
          .reverse()
      : events.filter(
          (e) => (e.startAt === null || e.startAt <= now) && e.entrantId,
        );

  return {
    events: offered,
    status,
    loading: !!user && status === "loading" && events.length === 0,
  };
};
