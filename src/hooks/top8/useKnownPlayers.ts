import { useCallback, useState } from "react";

import { GAMES } from "@/consts/games";
import { GameId } from "@/types/Game";
import {
  KnownPlayer,
  loadKnownPlayers,
  searchKnownPlayers,
} from "@/utils/top8/playersTable/knownPlayers";

/**
 * Players to suggest while a tag is typed, for a game the player dataset
 * covers. The dataset is large, so nothing is fetched until `prime` is
 * called (when the user first focuses a tag).
 */
export const useKnownPlayers = (game: GameId) => {
  const enabled = GAMES[game].hasPlayerDataset;
  const [players, setPlayers] = useState<KnownPlayer[] | null>(null);

  const prime = useCallback(() => {
    if (!enabled) return;
    void loadKnownPlayers().then(setPlayers);
  }, [enabled]);

  const search = useCallback(
    (query: string): KnownPlayer[] =>
      enabled && players ? searchKnownPlayers(players, query) : [],
    [enabled, players],
  );

  return { prime, search };
};
