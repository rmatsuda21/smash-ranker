import { GAME_IDS, GAMES } from "@/consts/games";
import { DEFAULT_FLAGS, type FeatureFlags } from "@/hooks/useFeatureFlags";
import { GameDefinition, GameId } from "@/types/Game";

export const isGameId = (value: unknown): value is GameId =>
  typeof value === "string" && value in GAMES;

// The flags the games are checked against. Fetchers and stores ask about
// games outside React, so `FeatureFlagsProvider` hands every change of the
// flags over here; components use `useEnabledGames` instead.
let currentFlags: FeatureFlags = DEFAULT_FLAGS;

export const setGameFlags = (flags: FeatureFlags) => {
  currentFlags = flags;
};

export const isGameEnabledWith = (game: GameId, flags: FeatureFlags) => {
  const flag = GAMES[game].flag;
  return !flag || Boolean(flags[flag]);
};

// Whether a game is on for this visitor. A game behind a flag that is off is
// treated like one the site does not have: not offered, and neither its
// events nor its characters are recognised.
export const isGameEnabled = (game: GameId): boolean =>
  isGameEnabledWith(game, currentFlags);

// The games on for this visitor, in registry order.
export const getEnabledGames = (): GameId[] => GAME_IDS.filter(isGameEnabled);

const enabledDefinitions = (): GameDefinition[] =>
  getEnabledGames().map((game) => GAMES[game]);

// The game of a start.gg event, or undefined for one the site has no art for.
export const getGameForStartggVideogame = (
  videogameId: string | number | null | undefined,
): GameDefinition | undefined => {
  if (videogameId == null) return undefined;
  const id = String(videogameId);
  return enabledDefinitions().find((game) => game.startggVideogameId === id);
};

// The game of a Hivee program, from its `content` code.
export const getGameForHiveeContent = (
  content: string | null | undefined,
): GameDefinition | undefined => {
  if (!content) return undefined;
  return enabledDefinitions().find((game) => game.hiveeContent === content);
};

// The game behind a free-text name ("Super Smash Bros. Melee",
// "大乱闘スマッシュブラザーズ SPECIAL"), for platforms without game ids.
export const getGameForName = (
  name: string | null | undefined,
): GameDefinition | undefined => {
  if (!name) return undefined;
  const normalized = name.toLowerCase().replace(/\s+/g, "");
  return enabledDefinitions().find((game) =>
    game.nameFragments.some((fragment) => normalized.includes(fragment)),
  );
};
