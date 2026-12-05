import { useEffect, useState } from "react";

import type { GameId } from "@/types/Game";
import type {
  Recap,
  RecapEvent,
  RecapPlayer,
  RecapSet,
} from "@/types/recap/Recap";
import { reportLoadFailure } from "@/utils/loadError";
import { computeRecap } from "@/utils/recap/computeRecap";
import {
  fetchRecapAvatars,
  markAvatars,
  shownAvatarIds,
  withAvatars,
} from "@/utils/recap/fetchRecapAvatars";
import { fetchRecapEvents } from "@/utils/recap/fetchRecapEvents";
import { fetchRecapSets } from "@/utils/recap/fetchRecapSets";
import { isKnownCharacter } from "@/utils/top8/characterCatalog";

export type RecapState = {
  status: "idle" | "loading" | "done" | "error";
  // 0–1 while loading.
  progress: number;
  recap: Recap | null;
};

const IDLE: RecapState = { status: "idle", progress: 0, recap: null };
// Events are one or two requests; the sets are the long part.
const EVENTS_SHARE = 0.15;

// In development the year that was fetched is kept for the tab's lifetime, so
// reloading a slide over and over does not spend the app token's requests.
const devCacheKey = (key: string) => `recap-dev:${key}`;
const readDevCache = (
  key: string,
): { events: RecapEvent[]; sets: RecapSet[] } | null => {
  if (!import.meta.env.DEV) return null;
  try {
    const stored = sessionStorage.getItem(devCacheKey(key));
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};
const writeDevCache = (key: string, events: RecapEvent[], sets: RecapSet[]) => {
  if (!import.meta.env.DEV) return;
  try {
    sessionStorage.setItem(devCacheKey(key), JSON.stringify({ events, sets }));
  } catch {
    // Too big to keep: the next reload fetches it again.
  }
};

// Finished recaps, so leaving and coming back does not fetch a year again.
const finished = new Map<string, Recap>();

// One player's year in one game: every event and set, turned into the stats
// the story shows.
export const useRecap = (
  player: RecapPlayer | null,
  game: GameId,
  year: number,
): RecapState => {
  const key = player ? `${player.slug}:${game}:${year}` : null;
  const [state, setState] = useState<{ key: string } & RecapState>();

  useEffect(() => {
    if (!player || !key || finished.has(key)) return;
    let cancelled = false;
    const update = (next: RecapState) => {
      if (!cancelled) setState({ key, ...next });
    };

    (async () => {
      update({ status: "loading", progress: 0, recap: null });
      try {
        const cached = readDevCache(key);
        const events =
          cached?.events ?? (await fetchRecapEvents(player, game, year));
        update({ status: "loading", progress: EVENTS_SHARE, recap: null });
        const compute = (sets: RecapSet[]) =>
          computeRecap(player, year, events, sets, isKnownCharacter);
        let sets = cached?.sets;
        if (!sets) {
          const fetched = await fetchRecapSets(
            player.playerId,
            events,
            (done) =>
              update({
                status: "loading",
                progress: EVENTS_SHARE + done * (1 - EVENTS_SHARE),
                recap: null,
              }),
          );
          // Pictures only for the opponents the story turns out to show.
          const shown = shownAvatarIds(compute(markAvatars(fetched)));
          sets = withAvatars(fetched, await fetchRecapAvatars(shown));
          writeDevCache(key, events, sets);
        }
        const recap = compute(sets);
        finished.set(key, recap);
        update({ status: "done", progress: 1, recap });
      } catch (err) {
        // With start.gg's own words and the kind of failure: the message
        // the user would read is translated, and the same for every cause.
        reportLoadFailure("recap fetch failed", err, { area: "recap" });
        update({ status: "error", progress: 0, recap: null });
      }
    })();

    return () => {
      cancelled = true;
    };
    // `key` stands for the player, the game and the year.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!key) return IDLE;
  const done = finished.get(key);
  if (done) return { status: "done", progress: 1, recap: done };
  return state?.key === key
    ? state
    : { status: "loading", progress: 0, recap: null };
};
