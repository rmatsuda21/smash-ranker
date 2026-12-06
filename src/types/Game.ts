import { type MessageDescriptor } from "@lingui/core";

import type { FeatureFlagKey } from "@/hooks/useFeatureFlags";

// Every game the site has character art for. Adding an id here makes the
// compiler ask for its entry in `GAMES` (src/consts/games.ts) and its
// character list in the catalog (src/utils/top8/characterCatalog.ts).
export type GameId = "ultimate" | "melee" | "rivals2";

// A set of full-size character art. Every game has "standard"; a game can
// offer more (Ultimate's mural art, Rivals 2's 2D artwork). Head icons are
// the same for all of them.
export type RenderStyleId = "standard" | "mural" | "art";

export type RenderStyleDefinition = {
  id: RenderStyleId;
  label: MessageDescriptor;
  // Folder of the asset repo holding this style's renders.
  assetFolder: string;
};

export type GameDefinition = {
  id: GameId;
  // Short name shown in game switches.
  label: MessageDescriptor;
  // The feature flag the game is behind, while it is. With the flag off the
  // game is offered nowhere and its events and characters are not recognised
  // (`isGameEnabled` in src/utils/games.ts).
  flag?: FeatureFlagKey;
  // start.gg `videogame.id`.
  startggVideogameId: string;
  // Lowercase fragments of the game's name as Challonge and Tonamel write
  // it; those platforms have no game id.
  nameFragments: string[];
  // Hivee's code for the game (a program's `content`), when Hivee has it.
  hiveeContent?: string;
  // The render styles this game has art for, default first.
  renderStyles: RenderStyleId[];
  // Whether a character's small icon is different for each costume. Where it
  // is not (Rivals 2's icon is the character's emblem), costume pickers show
  // the render instead.
  hasCostumeIcons: boolean;
  // Character a newly added slot starts with.
  defaultCharacterId: string;
  // Whether the better-gg player dataset (each player's main) covers this
  // game. It holds one game's characters, so it must not be read for others.
  hasPlayerDataset: boolean;
};
