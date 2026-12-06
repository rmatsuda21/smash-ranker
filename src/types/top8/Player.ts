import { RenderStyleId } from "@/types/Game";

// What the players' order comes from: an event's final placements, its
// placements so far, its seeding, the order they entered in, or nothing (an
// event with neither results nor seeding, whose players are blank).
export type LineupSource = "final" | "live" | "seeds" | "entrants" | "none";

export type CharacerData = {
  id: string;
  // Costume number, from 0. How many a character has is in the catalog
  // (Ultimate: 8, Melee: 4 to 6, Rivals 2: up to 20).
  alt: number;
  // Which art the full render uses; unset means the standard render. Set by
  // the player store from the graphic's render style, only on characters
  // that have art in that style.
  style?: RenderStyleId;
};

// The second player of a doubles team. The team's entrant, placement and
// slot belong to the `PlayerInfo` that holds it.
export type TeammateInfo = {
  name: string;
  gamerTag: string;
  prefix?: string;
  characters: CharacerData[];
  country?: string;
  customFlagSrc?: string;
  twitter?: string;
  avatarImgSrc?: string;
};

// Which player of a team an element draws; the first one when unset.
export type TeamMember = "player" | "teammate";

export type PlayerInfo = {
  id: string;
  entrantId: string;
  name: string;
  characters: CharacerData[];
  country?: string;
  customFlagSrc?: string;
  twitter?: string;
  placement: number;
  gamerTag: string;
  prefix?: string;
  avatarImgSrc?: string;
  // Doubles: the other player of the team.
  teammate?: TeammateInfo;
};
