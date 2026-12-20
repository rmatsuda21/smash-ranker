import { MAX_TEAM_SIZE } from "@/consts/top8/team";
import { PlayerInfo } from "@/types/top8/Player";
import { PlayersTableRow } from "@/types/top8/PlayersTable";
import { isTeam } from "@/utils/top8/teamMember";
import { getRoster } from "@/utils/top8/teamRoster";

export type TableTeams = {
  /** Whether every slot of the design is a team. */
  everySlot: boolean;
  /** How many players of a team the design draws. */
  capacity: number;
};

/** The table's lines for the first `count` slots: a line per player, and
 *  for a team (any slot of a team design, or a slot that holds one) its
 *  name before them and a line to add a player after, while the design
 *  draws more players than the team has. */
export const getTableRows = (
  players: PlayerInfo[],
  count: number,
  teams: TableTeams = { everySlot: false, capacity: 1 },
): PlayersTableRow[] => {
  const rows: PlayersTableRow[] = [];
  const capacity = Math.min(teams.capacity, MAX_TEAM_SIZE);

  players.slice(0, count).forEach((player, slot) => {
    const teamSize = getRoster(player).length;
    const inTeam = teams.everySlot || isTeam(player);
    const room = inTeam ? Math.max(0, capacity - teamSize) : 0;
    const line = {
      slot,
      member: 0,
      placement: player.placement,
      teamSize,
      inTeam,
      room,
    };

    if (inTeam) {
      rows.push({
        ...line,
        key: `${slot}:team`,
        kind: "team",
        row: rows.length,
        isHead: true,
      });
    }
    for (let member = 0; member < teamSize; member++) {
      rows.push({
        ...line,
        key: `${slot}:${member}`,
        kind: "player",
        row: rows.length,
        member,
        isHead: !inTeam && member === 0,
      });
    }
    if (room > 0) {
      rows.push({
        ...line,
        key: `${slot}:add`,
        kind: "add",
        row: rows.length,
        isHead: false,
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
