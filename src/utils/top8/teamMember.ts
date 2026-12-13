import type { ElementFactoryContext } from "@/types/top8/ElementFactory";
import { PlayerInfo, TeamMember, TeammateInfo } from "@/types/top8/Player";

/** The player of the team that an element with this `member` draws:
 *  `undefined` for the teammate of a player who has none. */
export const getTeamMember = (
  player: PlayerInfo | undefined,
  member?: TeamMember,
): TeammateInfo | undefined =>
  member === "teammate" ? player?.teammates?.[0] : player;

/** How many players a slot holds: 1 for a player on their own. */
export const getTeamSize = (player: PlayerInfo | undefined): number =>
  player ? 1 + (player.teammates?.length ?? 0) : 0;

/** Whether the slot is a team: more than one player, or a team name. */
export const isTeam = (player: PlayerInfo | undefined): boolean =>
  getTeamSize(player) > 1 || Boolean(player?.teamName);

// A team's players, each as a player of their own, kept per `PlayerInfo`
// object so a member keeps its identity from one render to the next.
const memberCache = new WeakMap<PlayerInfo, PlayerInfo[]>();

/**
 * Every player of the slot's team as a `PlayerInfo` of their own, first
 * player first: what a `teamMembers` element hands its template, so the
 * ordinary player placeholders and character elements draw that member.
 * Each carries the team's placement and none of its teammates.
 */
export const getTeamMembers = (
  player: PlayerInfo | undefined,
): PlayerInfo[] => {
  if (!player) return [];

  const cached = memberCache.get(player);
  if (cached) return cached;

  const first: PlayerInfo = {
    ...player,
    // On their own, a player's name is theirs, not the team's.
    name: player.gamerTag,
    teamName: undefined,
    teammates: undefined,
  };
  const members = [
    first,
    ...(player.teammates ?? []).map((teammate, index): PlayerInfo => ({
      ...teammate,
      id: `${player.id}-member-${index + 1}`,
      entrantId: player.entrantId,
      placement: player.placement,
    })),
  ];

  memberCache.set(player, members);
  return members;
};

/** The player at `index` of the team (0 is the slot's own player). */
export const getMemberAt = (
  player: PlayerInfo | undefined,
  index: number,
): TeammateInfo | undefined =>
  index === 0 ? player : player?.teammates?.[index - 1];

/**
 * Players saved before teams could be any size kept their second player
 * under `teammate`. The same list when no player has one.
 */
export const withTeammateLists = (players: PlayerInfo[]): PlayerInfo[] => {
  type Saved = PlayerInfo & { teammate?: TeammateInfo };
  if (!players.some((player) => "teammate" in player)) return players;

  return players.map((player) => {
    const { teammate, ...rest } = player as Saved;
    if (!teammate || rest.teammates?.length) return rest;
    return { ...rest, teammates: [teammate] };
  });
};

// One context per member, kept per slot context, so a member's elements are
// handed the same context object from one render to the next.
const contextCache = new WeakMap<
  ElementFactoryContext,
  Map<PlayerInfo, ElementFactoryContext>
>();

/**
 * The context a `teamMembers` template is drawn with for the member at
 * `index`: the slot's context with that member as its player. `undefined`
 * when the team has no such member.
 */
export const getMemberContext = (
  context: ElementFactoryContext,
  index: number,
): ElementFactoryContext | undefined => {
  const member = getTeamMembers(context.player)[index];
  if (!member) return undefined;

  let contexts = contextCache.get(context);
  if (!contexts) {
    contexts = new Map();
    contextCache.set(context, contexts);
  }
  let memberContext = contexts.get(member);
  if (!memberContext) {
    memberContext = { ...context, player: member };
    contexts.set(member, memberContext);
  }
  return memberContext;
};
