import { useMemo } from "react";

import { GAME_IDS } from "@/consts/games";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import type { GameId } from "@/types/Game";
import { isGameEnabledWith } from "@/utils/games";

// The games on for this visitor, in registry order: every game but the ones
// behind a feature flag that is off. Follows the flags as they come in.
export const useEnabledGames = (): GameId[] => {
  const flags = useFeatureFlags();
  return useMemo(
    () => GAME_IDS.filter((game) => isGameEnabledWith(game, flags)),
    [flags],
  );
};
