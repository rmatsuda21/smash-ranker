export type PlayersTableColumn =
  "prefix" | "gamerTag" | "characters" | "country";

// One line of the table. A slot on its own is one `player` line. A team is
// a `team` line (its name), a `player` line per player, and an `add` line
// while the design has room for another player.
export type PlayersTableRow = {
  key: string;
  kind: "team" | "player" | "add";
  // Position in the table, which is what the arrow keys move by.
  row: number;
  slot: number;
  // The player of the slot, for a `player` line.
  member: number;
  placement: number;
  teamSize: number;
  // Whether the slot is shown as a team (name and add lines).
  inTeam: boolean;
  // The slot's first line, which carries its placement and move buttons.
  isHead: boolean;
  // How many more players the add line may take.
  room: number;
};
