import { useEffect, useMemo, useState } from "react";

import { PROFILE_LOAD_HOLD } from "@/consts/user/profile";
import { useUserEvents } from "@/hooks/user/useUserEvents";
import { useUserGameCounts } from "@/hooks/user/useUserGameCounts";
import { useUserSets } from "@/hooks/user/useUserSets";
import { useAuthUser } from "@/store/authStore";
import type { AuthUser } from "@/types/user/AuthUser";
import type { GameId } from "@/types/Game";
import type { UserEvent } from "@/types/user/UserEvent";
import type { UserSet } from "@/types/user/UserSet";
import { logEvent } from "@/utils/observability/log";
import {
  getPlayedGames,
  pickProfileGame,
  rememberProfileGame,
} from "@/utils/user/profileGame";
import {
  getSampleProfileEvents,
  getSampleProfileSets,
  SAMPLE_PROFILE_USER,
} from "@/utils/user/sampleProfile";

// 60 events is about 420 of start.gg's 1000-per-request complexity budget.
const EVENTS_PER_PAGE = 60;
// Up to 600 events: everything, for all but the most travelled players.
const MAX_EVENT_PAGES = 10;
// Five pages of sets (140) is enough for rivals and mains without walking a
// whole career of them.
const SET_PAGES = 5;

// The sample player's load, played slowly enough to judge: when each page of
// tournaments arrives, then the sets.
const SAMPLE_PAGE_MS = [900, 1500, 2100];
const SAMPLE_SETS_MS = 3200;

export type ProfileData = {
  user: AuthUser;
  sample: boolean;
  game: GameId;
  playedGames: GameId[];
  selectGame: (game: GameId) => void;
  // Newest first; grows while `eventsStatus` is "loading".
  events: UserEvent[];
  // How many there are in all, 0 until known.
  total: number;
  eventsStatus: "loading" | "done" | "error";
  // Everything at once, when `setsStatus` is "done".
  sets: UserSet[];
  setsStatus: "loading" | "done" | "error";
  retry: () => void;
};

// What the profile page shows: the logged-in player's tournaments and sets
// in one game, or (in a dev build) the sample player's, whose load is played
// back in stages. `load` is the address's load parameter:
// "hold" keeps the sample in its loading state, any other value restarts it.
export const useProfileData = (
  wantSample: boolean,
  load: string | null,
): ProfileData => {
  const authUser = useAuthUser();
  const sample = wantSample || authUser === null;

  // The real player. These hooks ask for nothing when nobody is logged in.
  const gameCounts = useUserGameCounts();
  const [chosen, setChosen] = useState<GameId | null>(null);
  const game = chosen ?? pickProfileGame(gameCounts);
  const real = useUserEvents({
    game,
    perPage: EVENTS_PER_PAGE,
    maxPages: MAX_EVENT_PAGES,
    expectedTotal: gameCounts?.[game],
  });
  const setEventIds = useMemo(
    () =>
      real.status === "idle" ||
      (real.status === "loading" && real.events.length === 0)
        ? null
        : real.events
            .slice(0, EVENTS_PER_PAGE)
            .map((event) => event.id)
            .join(","),
    [real.status, real.events],
  );
  const realSets = useUserSets(SET_PAGES, setEventIds);

  // The sample player: how far the pretend load has got, 0 to 4.
  const sampleEvents = useMemo(() => getSampleProfileEvents(), []);
  const sampleSets = useMemo(() => getSampleProfileSets(), []);
  const [stage, setStage] = useState({ load, at: 0 });
  const at = stage.load === load ? stage.at : 0;
  useEffect(() => {
    if (!sample || load === PROFILE_LOAD_HOLD) return;
    const timers = [...SAMPLE_PAGE_MS, SAMPLE_SETS_MS].map((ms, i) =>
      window.setTimeout(() => setStage({ load, at: i + 1 }), ms),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [sample, load]);

  if (sample) {
    const pageSize = Math.ceil(sampleEvents.length / SAMPLE_PAGE_MS.length);
    return {
      user: SAMPLE_PROFILE_USER,
      sample,
      game: "ultimate",
      playedGames: ["ultimate"],
      selectGame: () => {},
      events: sampleEvents.slice(0, Math.min(at, 3) * pageSize),
      total: at > 0 ? sampleEvents.length : 0,
      eventsStatus: at >= 3 ? "done" : "loading",
      sets: at >= 4 ? sampleSets : [],
      setsStatus: at >= 4 ? "done" : "loading",
      retry: () => {},
    };
  }

  const eventsSettled = real.status === "done" || real.status === "error";
  return {
    user: authUser,
    sample,
    game,
    playedGames: getPlayedGames(gameCounts),
    selectGame: (next) => {
      setChosen(next);
      rememberProfileGame(next);
      logEvent("profile_game_switch", { game: next });
    },
    events: real.events,
    total: real.total,
    eventsStatus: real.status === "idle" ? "loading" : real.status,
    sets: realSets.sets,
    // Sets cannot start before the first page of events is in.
    setsStatus:
      realSets.status === "idle"
        ? eventsSettled && real.events.length === 0
          ? "done"
          : "loading"
        : realSets.status,
    retry: () => {
      if (real.status === "error") real.retry();
      else realSets.retry();
    },
  };
};
