import { MAX_TEAM_SIZE } from "@/consts/top8/team";
import type { HiveeEntrant } from "@/types/hivee/Hivee";
import type { PlayerInfo, TeammateInfo } from "@/types/top8/Player";
import { noCharacters } from "@/utils/top8/playerCharacters";

type TeamFields = Pick<
  PlayerInfo,
  "name" | "gamerTag" | "twitter" | "teamName" | "teammates"
>;

const toMember = (entrant: HiveeEntrant): TeammateInfo => ({
  name: entrant.display_name,
  gamerTag: entrant.display_name,
  twitter: entrant.x_handle || undefined,
  characters: noCharacters(),
});

/**
 * What a team's slot shows: its first player with the others as teammates,
 * under the team's name. `undefined` for an entrant who is not a team, and
 * for a team none of whose players Hivee lists (their names are not
 * public), which is then drawn under the team's name alone.
 */
export const buildHiveeTeam = (
  entrantId: string,
  entrants: Map<string, HiveeEntrant>,
): TeamFields | undefined => {
  const team = entrants.get(entrantId);
  if (!team?.is_team) return undefined;

  const members = (team.member_ids ?? [])
    .map((id) => entrants.get(id))
    .filter((member): member is HiveeEntrant => Boolean(member))
    .slice(0, MAX_TEAM_SIZE)
    .map(toMember);
  if (members.length === 0) return undefined;

  const [first, ...teammates] = members;
  return {
    name: team.display_name || first.gamerTag,
    gamerTag: first.gamerTag,
    twitter: first.twitter,
    teamName: team.display_name || undefined,
    teammates,
  };
};
