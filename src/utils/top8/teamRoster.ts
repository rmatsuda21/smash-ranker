import { MAX_TEAM_SIZE } from "@/consts/top8/team";
import type { Design, ElementConfig } from "@/types/top8/Design";
import type { PlayerInfo, TeammateInfo } from "@/types/top8/Player";
import { noCharacters } from "@/utils/top8/playerCharacters";

// A slot's team as one list, first player first, and the edits the Players
// tab makes to it. The first player lives on the `PlayerInfo` itself and the
// others in `teammates`; these hide that, so a player can be moved to the
// front or taken from it like any other. Nothing is mutated.

const MEMBER_FIELDS = [
  "name",
  "gamerTag",
  "prefix",
  "characters",
  "country",
  "customFlagSrc",
  "twitter",
  "avatarImgSrc",
] as const satisfies readonly (keyof TeammateInfo)[];

export const createBlankMember = (gamerTag = ""): TeammateInfo => ({
  name: gamerTag,
  gamerTag,
  prefix: "",
  characters: noCharacters(),
  twitter: "",
  country: "",
});

const toMember = (player: PlayerInfo): TeammateInfo => {
  const member = {} as Record<string, unknown>;
  for (const field of MEMBER_FIELDS) member[field] = player[field];
  return member as TeammateInfo;
};

/** Everyone in the slot, first player first. */
export const getRoster = (player: PlayerInfo): TeammateInfo[] => [
  player,
  ...(player.teammates ?? []),
];

/** The slot with `members` as its team. An empty list changes nothing: a
 *  slot always has its first player. */
export const setRoster = (
  player: PlayerInfo,
  members: TeammateInfo[],
): PlayerInfo => {
  if (members.length === 0) return player;

  const [first, ...teammates] = members.slice(0, MAX_TEAM_SIZE);
  return {
    ...player,
    // Only when someone else is now first: the slot's own player keeps
    // fields a member does not have.
    ...(first !== player && toMember(first as PlayerInfo)),
    teammates: teammates.length > 0 ? teammates : undefined,
  };
};

/** The slot with one member's fields changed. */
export const patchMember = (
  player: PlayerInfo,
  index: number,
  fields: Partial<TeammateInfo>,
): PlayerInfo => {
  if (index === 0) return { ...player, ...fields };

  const teammates = [...(player.teammates ?? [])];
  const current = teammates[index - 1];
  if (!current) return player;
  const next = { ...current, ...fields };
  teammates[index - 1] = { ...next, name: next.gamerTag };
  return { ...player, teammates };
};

/** The slot with new players at the end of its team, named by `tags`. */
export const addMembers = (player: PlayerInfo, tags: string[]): PlayerInfo =>
  setRoster(player, [...getRoster(player), ...tags.map(createBlankMember)]);

/** The slot without one member. The last player cannot be removed. */
export const removeMember = (player: PlayerInfo, index: number): PlayerInfo => {
  const roster = getRoster(player);
  if (roster.length <= 1) return player;
  return setRoster(
    player,
    roster.filter((_, at) => at !== index),
  );
};

/** The slot with one member moved to another place in the order. */
export const moveMember = (
  player: PlayerInfo,
  from: number,
  to: number,
): PlayerInfo => {
  const roster = getRoster(player);
  if (from === to || !roster[from] || !roster[to]) return player;

  const [moved] = roster.splice(from, 1);
  roster.splice(to, 0, moved);
  // The first player's fields are read off the `PlayerInfo`, so it has to
  // be a plain member before it can be someone's teammate.
  return setRoster(
    player,
    roster.map((member) => (member === player ? toMember(player) : member)),
  );
};

/**
 * Names typed or pasted into the "add player" field, one per player: split
 * on line breaks, and on the " / " that joins a team's players in an entrant
 * name. A slash with no spaces round it is part of a name.
 */
export const parseMemberTags = (text: string): string[] =>
  text
    .split(/\r?\n|\s\/\s|\t/)
    .map((tag) => tag.trim())
    .filter(Boolean);

const drawsEveryMember = (elements: ElementConfig[] | undefined): boolean =>
  (elements ?? []).some(
    (element) =>
      element.type === "teamMembers" ||
      ("elements" in element && drawsEveryMember(element.elements)) ||
      ("elementTemplate" in element &&
        element.elementTemplate !== undefined &&
        drawsEveryMember([element.elementTemplate])),
  );

/**
 * How many players of a team the design draws: all of them when it has a
 * `teamMembers` element, two for a doubles design, otherwise one.
 */
export const getTeamCapacity = (
  design: Pick<Design, "basePlayer" | "players" | "doubles">,
): number => {
  const everyone =
    drawsEveryMember(design.basePlayer.elements) ||
    design.players.some((slot) => drawsEveryMember(slot.elements));
  if (everyone) return MAX_TEAM_SIZE;
  return design.doubles ? 2 : 1;
};
