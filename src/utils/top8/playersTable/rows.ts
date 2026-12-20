import { PlayerInfo } from "@/types/top8/Player";
import { PlayersTableRow } from "@/types/top8/PlayersTable";
import { getRoster } from "@/utils/top8/teamRoster";

/** The table's lines for the first `count` slots: a line per player, so a
 *  team takes as many as it has players. */
export const getTableRows = (
  players: PlayerInfo[],
  count: number,
): PlayersTableRow[] => {
  const rows: PlayersTableRow[] = [];
  players.slice(0, count).forEach((player, slot) => {
    const teamSize = getRoster(player).length;
    for (let member = 0; member < teamSize; member++) {
      rows.push({
        key: `${slot}:${member}`,
        row: rows.length,
        slot,
        member,
        placement: player.placement,
        teamSize,
      });
    }
  });
  return rows;
};

/** `players` with the one in slot `from` moved to slot `to`. Placements stay
 *  with their slots: moving a player up is giving them a better result. */
export const movePlayer = (
  players: PlayerInfo[],
  from: number,
  to: number,
): PlayerInfo[] => {
  if (from === to || !players[from] || !players[to]) return players;
  const moved = [...players];
  const [player] = moved.splice(from, 1);
  moved.splice(to, 0, player);
  return moved.map((entry, index) =>
    entry.placement === players[index].placement
      ? entry
      : { ...entry, placement: players[index].placement },
  );
};
