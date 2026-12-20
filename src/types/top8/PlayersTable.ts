export type PlayersTableColumn =
  "prefix" | "gamerTag" | "characters" | "country";

// One line of the table: a player of a slot. A team has a row per player,
// the first of which carries the slot's placement.
export type PlayersTableRow = {
  key: string;
  // Position in the table, which is what the arrow keys move by.
  row: number;
  slot: number;
  member: number;
  placement: number;
  teamSize: number;
};
