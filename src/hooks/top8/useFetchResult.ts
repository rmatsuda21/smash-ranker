import { rememberTournament } from "@/store/recentTournamentsStore";
import { useClient } from "urql";
import type { Client } from "urql";
import * as countryList from "country-list";

import { t } from "@lingui/core/macro";
import { graphql } from "@/gql";
import type { EntrantsSetsQuery, EventStandingsQuery } from "@/gql/graphql";
import {
  CharacerData,
  LineupSource,
  PlayerInfo,
  TeammateInfo,
} from "@/types/top8/Player";
import { TournamentInfo } from "@/types/top8/Tournament";
import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { preloadGraphicText } from "@/utils/fonts/graphicText";
import {
  assignPlacementsToPlayers,
  padPlayersWithBlanks,
} from "@/utils/top8/samplePlayers";
import { getMultiGroupError } from "@/consts/errors";
import { noCharacters } from "@/utils/top8/playerCharacters";
import { MAX_TEAM_SIZE } from "@/consts/top8/team";
import { isKnownCharacter } from "@/utils/top8/characterCatalog";
import {
  saveTournamentImage,
  tournamentImageName,
} from "@/utils/top8/tournamentImages";
import { getGameForStartggVideogame } from "@/utils/games";
import { useToast } from "@/components/Toast";
import { logError, logEvent, logWarning } from "@/utils/observability/log";
import {
  failureDetail,
  failureKindOf,
  isNetworkFailure,
  LoadError,
  reportLoadFailure,
} from "@/utils/loadError";
import { fetchTopSeeds, type TopSeed } from "@/utils/startgg/fetchTopSeeds";
import {
  loadPolicy,
  noteLoaded,
  withRequestPolicy,
} from "@/utils/startgg/loadCache";
import { isEventCompleted } from "@/utils/startgg/placement";
import { getLineupNotice } from "@/utils/top8/lineupNotice";
import {
  canLogInForOwnLimit,
  describeStartggError,
  startggLoadError,
} from "@/utils/startgg/describeError";
import {
  beginTournamentLoad,
  isCurrentTournamentLoad,
} from "@/utils/top8/loadGuard";
import { venueDate } from "@/utils/venueDate";

interface TournamentImage {
  url: string;
  type: string;
  id: string;
}

type Lineup = { ranked: Ranked[]; lineup: LineupSource };

type Event = NonNullable<EventStandingsQuery["event"]>;
type Standings = NonNullable<Event["standings"]>["nodes"];
type StandingNode = NonNullable<Standings>[number];
type StoredImagesMap = Map<string, string>;
type Sets = NonNullable<
  NonNullable<NonNullable<EntrantsSetsQuery["a"]>["paginatedSets"]>["nodes"]
>;
type Participant = NonNullable<
  NonNullable<NonNullable<StandingNode>["entrant"]>["participants"]
>[number];
type TournamentImages = NonNullable<NonNullable<Event["tournament"]>["images"]>;

const EventStandingsQueryDoc = graphql(`
  query EventStandings($slug: String!, $playerCount: Int!) {
    event(slug: $slug) {
      id
      name
      state
      startAt
      videogame {
        id
      }
      tournament {
        id
        name
        addrState
        city
        countryCode
        timezone
        url(tab: "", relative: false)
        images(type: "profile") {
          url
          type
          id
        }
      }
      teamRosterSize {
        maxPlayers
        minPlayers
      }
      entrants(query: {}) {
        pageInfo {
          total
        }
      }
      phases {
        id
        numSeeds
        bracketType
        groupCount
      }
      standings(query: { perPage: $playerCount, page: 1 }) {
        pageInfo {
          total
        }
        nodes {
          placement
          isFinal
          entrant {
            id
            name
            initialSeedNum
            participants {
              id
              gamerTag
              prefix
              user {
                id
                authorizations(types: [TWITTER]) {
                  id
                  externalId
                  externalUsername
                }
                location {
                  country
                  countryId
                }
              }
            }
          }
          player {
            gamerTag
            prefix
            user {
              id
              authorizations(types: [TWITTER]) {
                id
                externalId
                externalUsername
              }
              location {
                country
                countryId
              }
            }
          }
        }
      }
    }
  }
`);

// Asked of the entrant rather than of the event's set list filtered by
// entrant, and with the pick as a plain value: the same sets for about a
// quarter fewer objects, and a faster answer.
//
// Up to four entrants a request, the unused ones switched off. start.gg
// counts the objects that come back (1000 at most): four players of a top 8
// are 470 to 780 of them (measured on Genesis, Kagaribi, Port Priority and a
// 41-player local), eight are over the limit more often than not.
const EntrantsSetsQueryDoc = graphql(`
  query EntrantsSets(
    $a: ID!
    $b: ID!
    $c: ID!
    $d: ID!
    $hasB: Boolean!
    $hasC: Boolean!
    $hasD: Boolean!
  ) {
    a: entrant(id: $a) {
      id
      paginatedSets(perPage: 50, page: 1, filters: { hideEmpty: true }) {
        nodes {
          games {
            selections {
              selectionType
              selectionValue
              entrant {
                id
              }
              participant {
                id
              }
            }
          }
        }
      }
    }
    b: entrant(id: $b) @include(if: $hasB) {
      id
      paginatedSets(perPage: 50, page: 1, filters: { hideEmpty: true }) {
        nodes {
          games {
            selections {
              selectionType
              selectionValue
              entrant {
                id
              }
              participant {
                id
              }
            }
          }
        }
      }
    }
    c: entrant(id: $c) @include(if: $hasC) {
      id
      paginatedSets(perPage: 50, page: 1, filters: { hideEmpty: true }) {
        nodes {
          games {
            selections {
              selectionType
              selectionValue
              entrant {
                id
              }
              participant {
                id
              }
            }
          }
        }
      }
    }
    d: entrant(id: $d) @include(if: $hasD) {
      id
      paginatedSets(perPage: 50, page: 1, filters: { hideEmpty: true }) {
        nodes {
          games {
            selections {
              selectionType
              selectionValue
              entrant {
                id
              }
              participant {
                id
              }
            }
          }
        }
      }
    }
  }
`);

const LOOKUP_BATCH_SIZE = 4;
const LOOKUP_ALIASES = ["a", "b", "c", "d"] as const;

const isTooComplex = (message: string | undefined): boolean =>
  /complexity/i.test(message ?? "");

const upgradeToHttps = (url: string): string => {
  if (url.startsWith("http://")) {
    return url.replace("http://", "https://");
  }
  return url;
};

const fetchImage = async (image: TournamentImage): Promise<Blob> => {
  const url = upgradeToHttps(image.url);
  // The same file is shown elsewhere as a plain <img>, and a copy the
  // browser cached from a request without CORS makes this one fail: ask the
  // network again before giving up.
  const response = await fetch(url).catch(() =>
    fetch(url, { cache: "reload" }),
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }

  return response.blob();
};

const storeTournamentImages = async (
  images: TournamentImage[],
  tournamentName: string,
): Promise<StoredImagesMap> => {
  const results = await Promise.allSettled(
    images.map((image) =>
      saveTournamentImage({
        platform: "startgg",
        key: image.id,
        name: tournamentImageName(tournamentName, image.type),
        load: () => fetchImage(image),
      }),
    ),
  );

  const storedImages: StoredImagesMap = new Map();
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      storedImages.set(images[index].type, result.value);
    } else if (!isNetworkFailure(result.reason)) {
      // The icon is a bonus: the graphic loads without it.
      logWarning("tournament image save failed", {
        area: "tournament-image-store",
        error:
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
      });
    }
  });

  return storedImages;
};

const isValidStanding = (standing: StandingNode): boolean => {
  return Boolean(standing?.entrant?.id);
};

// A team's entrant is named "A / B", and start.gg lists a game's picks in
// that order, which is not always the order of `participants`. Members are
// put in name order so the first one is the first name and the first pick.
const inNameOrder = (
  participants: NonNullable<Participant>[],
  entrantName: string,
): NonNullable<Participant>[] => {
  const position = (participant: NonNullable<Participant>) => {
    const index = participant.gamerTag
      ? entrantName.indexOf(participant.gamerTag)
      : -1;
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...participants].sort((a, b) => position(a) - position(b));
};

// A doubles entrant is named after its players ("A / B"); a crew has a name
// of its own ("Yellow Team"), which is the one that does not spell out its
// players.
const getTeamName = (
  entrantName: string,
  members: NonNullable<Participant>[],
): string | undefined => {
  const name = entrantName.trim();
  if (!name) return undefined;
  const namesPlayers = members.every(
    (member) => member.gamerTag && name.includes(member.gamerTag),
  );
  return namesPlayers ? undefined : name;
};

const toTeammate = (participant: NonNullable<Participant>): TeammateInfo => {
  const gamerTag = participant.gamerTag || "";
  const countryCode = countryList.getCode(
    participant.user?.location?.country ?? "",
  );

  return {
    name: gamerTag,
    gamerTag,
    prefix: participant.prefix || undefined,
    twitter:
      participant.user?.authorizations?.[0]?.externalUsername || undefined,
    characters: noCharacters(),
    country: countryCode || undefined,
  };
};

// A standing's player, and for a team the participant ids of its members
// (first player, then teammates in order), which picks are matched against.
type ParsedStanding = { player: PlayerInfo; memberIds: string[] };

// A standing, or a seed standing in for one: a seed has no `player`, only the
// entrant's participants.
type Ranked = {
  placement: number;
  seed: number;
  entrant: NonNullable<NonNullable<StandingNode>["entrant"]>;
  player?: NonNullable<StandingNode>["player"];
};

const extractPlayer = (ranked: Ranked): ParsedStanding => {
  const { entrant, placement } = ranked;
  const members = inNameOrder(
    (entrant.participants ?? []).filter((p) => p !== null),
    entrant.name ?? "",
  );

  // A team's standing has no player of its own, only the entrant's
  // participants: two in doubles, any number in a crew (rosters go past the
  // event's own maximum).
  if (members.length > 1) {
    const [first, ...teammates] = members
      .slice(0, MAX_TEAM_SIZE)
      .map(toTeammate);
    const userId = members[0].user?.id;
    const teamName = getTeamName(entrant.name ?? "", members);

    return {
      player: {
        ...first,
        id: userId ? String(userId) : `entrant-${entrant.id}`,
        entrantId: entrant.id as string,
        name: entrant.name || first.gamerTag || "Unknown",
        gamerTag: first.gamerTag || entrant.name || "Unknown",
        placement,
        ...(teamName && { teamName }),
        teammates,
      },
      memberIds: members
        .slice(0, MAX_TEAM_SIZE)
        .map((member) => String(member.id)),
    };
  }

  const player = ranked.player ?? members[0];
  const twitterHandle = player?.user?.authorizations?.[0]?.externalUsername;

  const countryName = player?.user?.location?.country;
  const countryCode = countryList.getCode(countryName ?? "");

  const id = player?.user?.id
    ? String(player.user.id)
    : `entrant-${entrant.id}`;
  const gamerTag = player?.gamerTag || entrant.name || "Unknown";

  return {
    player: {
      id,
      entrantId: entrant.id as string,
      name: gamerTag,
      gamerTag,
      prefix: player?.prefix || undefined,
      twitter: twitterHandle || undefined,
      characters: noCharacters(),
      placement,
      country: countryCode || undefined,
    },
    memberIds: [],
  };
};

type ParsedStandings = {
  players: PlayerInfo[];
  // Participant ids of each team's members, by entrant id.
  memberIds: Map<string, string[]>;
};

const toPlayers = (ranked: Ranked[]): ParsedStandings => {
  const memberIds = new Map<string, string[]>();
  const players = ranked.map((entry) => {
    const parsed = extractPlayer(entry);
    if (parsed.memberIds.length > 0) {
      memberIds.set(parsed.player.entrantId, parsed.memberIds);
    }
    return parsed.player;
  });
  return { players: assignPlacementsToPlayers(players), memberIds };
};

const fromSeed = (seed: TopSeed, placement: number): Ranked => ({
  placement,
  seed: seed.seedNum ?? Number.MAX_SAFE_INTEGER,
  entrant: seed.entrant,
});

// The event's first `count` players and what their order is worth.
const getLineup = async (
  client: Client,
  event: Event,
  count: number,
): Promise<Lineup> => {
  // By entrant: start.gg can list one twice in a round robin.
  const byEntrant = new Map<string, Ranked>();
  let hasOpenPlacement = false;
  for (const standing of event.standings?.nodes ?? []) {
    if (!standing || !isValidStanding(standing)) continue;
    if (!standing.isFinal) hasOpenPlacement = true;
    byEntrant.set(String(standing.entrant!.id), {
      placement: standing.placement || 0,
      seed: standing.entrant!.initialSeedNum ?? Number.MAX_SAFE_INTEGER,
      entrant: standing.entrant!,
      player: standing.player,
    });
  }

  // Not started: the seeding, if there is one yet.
  if (byEntrant.size === 0) {
    const seeds = await fetchTopSeeds(client, event.phases ?? [], count);
    return {
      ranked: seeds.map((seed, index) => fromSeed(seed, index + 1)),
      lineup: seeds.length > 0 ? "seeds" : "none",
    };
  }

  const isLive = hasOpenPlacement && !isEventCompleted(event.state);
  if (!isLive) {
    return {
      ranked: [...byEntrant.values()].sort((a, b) => a.placement - b.placement),
      lineup: "final",
    };
  }

  // Being played: everyone who can still finish equally low is tied, in no
  // useful order, and a tie can go on past the page (all 1500 entrants of a
  // major before round 1). The best seeds among them are the ones to show.
  const total = event.standings?.pageInfo?.total ?? 0;
  if (total > (event.standings?.nodes?.length ?? 0)) {
    const tied = Math.max(
      ...[...byEntrant.values()].map(({ placement }) => placement),
    );
    try {
      const seeds = await fetchTopSeeds(client, event.phases ?? [], count * 2);
      for (const seed of seeds) {
        const id = String(seed.entrant.id);
        if (byEntrant.has(id)) continue;
        if (seed.entrant.standing?.placement !== tied) continue;
        byEntrant.set(id, fromSeed(seed, tied));
      }
    } catch (error) {
      // The order among the tied is a bonus: the standings load without it.
      logWarning("live standings seeds fetch failed", {
        area: "tournament-fetch",
        tournament_platform: "startgg",
        failure_kind: failureKindOf(error),
        error: failureDetail(error),
      });
    }
  }
  return {
    ranked: [...byEntrant.values()]
      .sort((a, b) => a.placement - b.placement || a.seed - b.seed)
      .slice(0, count),
    lineup: "live",
  };
};

// What a batch of character lookups ran into. start.gg turning lookups down
// for its request limit leaves players without characters, which the user
// has to be told: it looks the same as nobody having reported any.
type LookupReport = { rateLimited: boolean };

// The sets of up to `LOOKUP_BATCH_SIZE` entrants, by entrant id, in one
// request. One that start.gg refuses as too large (players with long runs
// of best-of-five sets) is asked again as two halves. An entrant whose sets
// could not be read is left out.
const fetchEntrantSets = async (
  client: Client,
  slug: string,
  entrantIds: string[],
  report?: LookupReport,
): Promise<Map<string, Sets>> => {
  const found = new Map<string, Sets>();
  if (entrantIds.length === 0) return found;

  const [a, b = a, c = a, d = a] = entrantIds;
  const result = await client
    .query(EntrantsSetsQueryDoc, {
      a,
      b,
      c,
      d,
      hasB: entrantIds.length > 1,
      hasC: entrantIds.length > 2,
      hasD: entrantIds.length > 3,
    })
    .toPromise();

  if (result.error && !result.data) {
    if (isTooComplex(result.error.message) && entrantIds.length > 1) {
      const half = Math.ceil(entrantIds.length / 2);
      const halves = await Promise.all([
        fetchEntrantSets(client, slug, entrantIds.slice(0, half), report),
        fetchEntrantSets(client, slug, entrantIds.slice(half), report),
      ]);
      return new Map(halves.flatMap((part) => [...part]));
    }

    const { kind } = describeStartggError(result.error);
    if (kind === "rate_limited") {
      // Reported once for the whole load by the caller.
      if (report) report.rateLimited = true;
    } else if (kind !== "network") {
      // Character lookups are best-effort; transient start.gg flakes
      // shouldn't inflate Sentry exception counts. Warning level keeps the
      // trail without a noisy alert.
      logWarning("player characters fetch failed", {
        area: "tournament-fetch",
        tournament_platform: "startgg",
        tournament_slug: slug,
        entrant_count: entrantIds.length,
        step: "player-characters",
        failure_kind: kind,
        error: result.error.message,
      });
    }
    return found;
  }

  entrantIds.forEach((entrantId, index) => {
    const nodes = result.data?.[LOOKUP_ALIASES[index]]?.paginatedSets?.nodes;
    if (nodes) found.set(entrantId, nodes);
  });
  return found;
};

// One count per member. A team's picks rarely name their player (start.gg
// fills `participant` in only sometimes): a game then lists one pick per
// member in the order of the entrant's name, so they are matched by
// position, and a game with any other number of picks for the team cannot
// be attributed and is left out.
const countCharacterUsage = (
  sets: Sets,
  entrantId: string,
  memberIds: string[],
): Map<string, number>[] => {
  const memberCount = Math.max(memberIds.length, 1);
  const usageCounts = Array.from(
    { length: memberCount },
    () => new Map<string, number>(),
  );
  const count = (member: number, value: number) => {
    const characterId = String(value);
    const usage = usageCounts[member];
    usage.set(characterId, (usage.get(characterId) || 0) + 1);
  };

  for (const set of sets) {
    if (!set?.games) continue;

    for (const game of set.games) {
      const picks = (game?.selections ?? []).filter(
        (selection) =>
          selection?.selectionType === "CHARACTER" &&
          selection.selectionValue != null &&
          String(selection.entrant?.id) === String(entrantId),
      );

      picks.forEach((pick, position) => {
        const named = memberIds.indexOf(String(pick?.participant?.id));
        const member =
          memberCount === 1
            ? 0
            : named !== -1
              ? named
              : picks.length === memberCount
                ? position
                : -1;
        if (member !== -1) count(member, pick!.selectionValue!);
      });
    }
  }

  return usageCounts;
};

const sortCharactersByUsage = (usageCount: Map<string, number>): string[] => {
  return (
    Array.from(usageCount.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([characterId]) => String(characterId))
      // Picks the site has no art for (another game, or Random) would draw
      // as broken images.
      .filter(isKnownCharacter)
  );
};

const toCharacters = (characterIds: string[]): CharacerData[] =>
  characterIds.length > 0
    ? characterIds.map((id) => ({ id, alt: 0 }))
    : noCharacters();

type MemberCharacters = {
  player: CharacerData[];
  // One list per teammate, in their order.
  teammates?: CharacerData[][];
};

// The characters each of `players` used, most used first, in their order.
// One request for every `LOOKUP_BATCH_SIZE` players, sent together.
const fetchMemberCharacters = async (
  client: Client,
  slug: string,
  players: PlayerInfo[],
  memberIds: Map<string, string[]>,
  report?: LookupReport,
): Promise<MemberCharacters[]> => {
  const batches: string[][] = [];
  for (let i = 0; i < players.length; i += LOOKUP_BATCH_SIZE) {
    batches.push(
      players.slice(i, i + LOOKUP_BATCH_SIZE).map((p) => p.entrantId),
    );
  }
  const answers = await Promise.all(
    batches.map((batch) => fetchEntrantSets(client, slug, batch, report)),
  );
  const sets = new Map(answers.flatMap((answer) => [...answer]));

  return players.map((player) => {
    // One list for a single player, one per member for a team.
    const [first = [], ...rest] = countCharacterUsage(
      sets.get(player.entrantId) ?? [],
      player.entrantId,
      memberIds.get(player.entrantId) ?? [],
    ).map(sortCharactersByUsage);
    return {
      player: toCharacters(first),
      teammates: player.teammates?.map((_, index) =>
        toCharacters(rest[index] ?? []),
      ),
    };
  });
};

const addCharactersToPlayers = async (
  client: Client,
  slug: string,
  players: PlayerInfo[],
  memberIds: Map<string, string[]>,
  report: LookupReport,
): Promise<void> => {
  const characters = await fetchMemberCharacters(
    client,
    slug,
    players,
    memberIds,
    report,
  );
  players.forEach((player, index) => {
    player.characters = characters[index].player;
    player.teammates?.forEach((teammate, member) => {
      const found = characters[index].teammates?.[member];
      if (found) teammate.characters = found;
    });
  });
};

// Players whose characters have not been looked up: the ones the design has
// no slot for (a load reads 32 players in its one standings request, so a
// bigger template can be switched to without loading again). Most designs
// show eight, so the others are looked up only when the design grows to show
// them (a bigger template, a higher player count), not after every load.
type DeferredLookups = {
  loadId: number;
  client: Client;
  slug: string;
  // In standings order; `firstSlot` is the slot of the first one.
  players: PlayerInfo[];
  firstSlot: number;
  memberIds: Map<string, string[]>;
};
let deferred: DeferredLookups | null = null;
let stopWatchingSlots: (() => void) | null = null;

const setDeferred = (next: DeferredLookups | null) => {
  deferred = next;
  stopWatchingSlots?.();
  stopWatchingSlots = null;
  if (!next) return;
  // The slot count is watched on the store, not from a component: a template
  // can be loaded while the Players tab, which shows the count, is closed.
  let slots = useCanvasStore.getState().design.players.length;
  stopWatchingSlots = useCanvasStore.subscribe((state) => {
    const count = state.design.players.length;
    if (count === slots) return;
    slots = count;
    void fillCharactersForSlots(count);
  });
};

// Looks up the characters of players the design now has slots for and did
// not when their tournament loaded. Does nothing when there are none.
const fillCharactersForSlots = async (slotCount: number): Promise<void> => {
  if (!deferred) return;
  if (!isCurrentTournamentLoad(deferred.loadId)) {
    setDeferred(null);
    return;
  }
  const take = slotCount - deferred.firstSlot;
  if (take <= 0) return;

  const { client, slug, memberIds, loadId } = deferred;
  // Taken off the list before the requests go out, so a second change of
  // the count does not ask for them again.
  const players = deferred.players.slice(0, take);
  if (players.length === 0) return;
  deferred = {
    ...deferred,
    players: deferred.players.slice(take),
    firstSlot: deferred.firstSlot + players.length,
  };
  if (deferred.players.length === 0) setDeferred(null);

  const characters = await fetchMemberCharacters(
    client,
    slug,
    players,
    memberIds,
  );
  if (!isCurrentTournamentLoad(loadId)) return;
  usePlayerStore.getState().dispatch({
    type: "FILL_PLAYER_CHARACTERS",
    payload: Object.fromEntries(
      players.map((player, index) => [player.entrantId, characters[index]]),
    ),
  });
};

const filterValidImages = (
  images?: TournamentImages | null,
): TournamentImage[] => {
  if (!images) return [];

  return images.filter((img): img is TournamentImage => img !== null);
};

const buildTournamentInfo = (
  event: Event,
  storedImages?: StoredImagesMap,
): TournamentInfo => {
  const tournament = event.tournament;

  const eventDate =
    venueDate(event.startAt, tournament?.timezone) || new Date().toISOString();

  const entrantCount =
    event.entrants?.pageInfo?.total || event.teamRosterSize?.maxPlayers || 0;

  return {
    tournamentName: tournament?.name || "",
    eventName: event.name || "",
    location: {
      state: tournament?.addrState || "",
      city: tournament?.city || "",
      country: tournament?.countryCode || "",
    },
    date: eventDate,
    entrants: entrantCount,
    url: tournament?.url || "",
    startggId: tournament?.id ? String(tournament.id) : undefined,
    iconSrc: storedImages?.get("profile"),
  };
};

export const useFetchResult = () => {
  const sharedClient = useClient();
  const playerDispatch = usePlayerStore((state) => state.dispatch);
  const tournamentDispatch = useTournamentStore((state) => state.dispatch);
  const { showToast } = useToast();

  // `playerCount` players are loaded; the first `visibleCount` (the design's
  // slots) get their characters, the rest when the design shows them.
  const fetchResult = async (
    slug: string,
    playerCount: number = 8,
    visibleCount: number = playerCount,
  ) => {
    const loadId = beginTournamentLoad();
    setDeferred(null);
    playerDispatch({ type: "FETCH_PLAYERS" });

    // Loaded a moment ago: start.gg is asked only for what that load did
    // not fetch, such as more players' characters (loadCache.ts).
    const cacheKey = `ranker:${slug}`;
    const policy = loadPolicy(cacheKey);
    const client = withRequestPolicy(sharedClient, policy);

    const failLoad = (failure: LoadError) => {
      playerDispatch({ type: "FETCH_PLAYERS_FAIL", payload: failure.message });
      showToast(failure.message, { variant: "error" });
      // A bad slug or a deleted event is the user's input and stays out of
      // Sentry. start.gg is called from the browser, so its own failures
      // (rate limit, outage) are reported here: no server function sees them.
      const failureKind = reportLoadFailure(
        "startgg tournament fetch failed",
        failure,
        { area: "tournament-fetch", tournament_platform: "startgg" },
      );
      logEvent("tournament_fetch_fail", {
        tournament_platform: "startgg",
        failure_kind: failureKind,
        tournament_slug: slug,
      });
    };

    const result = await client
      .query(EventStandingsQueryDoc, { slug, playerCount })
      .toPromise();
    // A newer load has taken over: its answer is the one to show.
    if (!isCurrentTournamentLoad(loadId)) return;

    if (result.error || !result.data?.event) {
      failLoad(startggLoadError(result.error, t`Tournament not found`));
      return;
    }

    const event = result.data.event;

    const phases = event.phases ?? [];
    const allNonElimination =
      phases.length > 0 &&
      phases.every(
        (phase) =>
          phase?.bracketType === "ROUND_ROBIN" ||
          phase?.bracketType === "SWISS",
      );
    const hasMultipleGroups = phases.some(
      (phase) => (phase?.groupCount ?? 0) > 1,
    );

    if (allNonElimination && hasMultipleGroups) {
      const errorMessage = getMultiGroupError();
      playerDispatch({ type: "FETCH_PLAYERS_FAIL", payload: errorMessage });
      showToast(errorMessage, { variant: "error" });
      logEvent("tournament_fetch_fail", {
        tournament_platform: "startgg",
        failure_kind: "multi_group",
        tournament_slug: slug,
      });
      return;
    }

    const validImages = filterValidImages(event.tournament?.images ?? null);
    let resolved: Lineup;
    try {
      resolved = await getLineup(client, event, playerCount);
    } catch (error) {
      if (!isCurrentTournamentLoad(loadId)) return;
      failLoad(
        error instanceof LoadError
          ? error
          : new LoadError(
              t`Failed to fetch tournament data`,
              failureKindOf(error),
              failureDetail(error),
            ),
      );
      return;
    }
    if (!isCurrentTournamentLoad(loadId)) return;

    const { lineup } = resolved;
    const { players, memberIds } = toPlayers(resolved.ranked);
    // Nobody has picked a character before the event has results.
    const hasCharacters = lineup === "final" || lineup === "live";
    const visiblePlayers = hasCharacters ? players.slice(0, visibleCount) : [];
    const laterPlayers = hasCharacters ? players.slice(visibleCount) : [];
    for (const player of laterPlayers) {
      player.characters = toCharacters([]);
      player.teammates?.forEach((teammate) => {
        teammate.characters = toCharacters([]);
      });
    }

    const report: LookupReport = { rateLimited: false };
    try {
      const [storedImages] = await Promise.all([
        validImages.length > 0
          ? storeTournamentImages(validImages, event.tournament?.name ?? "")
          : undefined,
        addCharactersToPlayers(client, slug, visiblePlayers, memberIds, report),
      ]);
      if (!isCurrentTournamentLoad(loadId)) return;

      const tournamentInfo = buildTournamentInfo(event, storedImages);
      await preloadGraphicText(tournamentInfo, players);
      if (!isCurrentTournamentLoad(loadId)) return;
      const game = getGameForStartggVideogame(event.videogame?.id);
      if (game) tournamentDispatch({ type: "SET_GAME", payload: game.id });
      tournamentDispatch(
        {
          type: "SET_TOURNAMENT_INFO",
          payload: tournamentInfo,
        },
        true,
      );

      const paddedPlayers = padPlayersWithBlanks(players, playerCount);
      playerDispatch({
        type: "FETCH_PLAYERS_SUCCESS",
        payload: paddedPlayers,
      });
      const notice = getLineupNotice(lineup);
      if (notice) showToast(notice, { variant: "info" });
      if (report.rateLimited) {
        showToast(
          canLogInForOwnLimit()
            ? t`start.gg is receiving too many requests, so some characters are missing. Wait a minute and load the tournament again, or log in with start.gg.`
            : t`start.gg is receiving too many requests, so some characters are missing. Wait a minute and load the tournament again.`,
          { variant: "error" },
        );
        logWarning("player characters rate limited", {
          area: "tournament-fetch",
          tournament_platform: "startgg",
          step: "player-characters",
          failure_kind: "rate_limited",
        });
      }
      logEvent("tournament_load", {
        tournament_platform: "startgg",
        player_count: playerCount,
        lineup_source: lineup,
      });
      // A load that start.gg cut short is not one to keep.
      if (!report.rateLimited) {
        noteLoaded(cacheKey, policy, lineup === "final");
      }
      rememberTournament({
        platform: "startgg",
        slug,
        tournamentName: tournamentInfo.tournamentName,
        eventName: tournamentInfo.eventName,
        iconUrl: validImages.find((image) => image.type === "profile")?.url,
        date: tournamentInfo.date,
      });

      if (laterPlayers.length > 0 && !report.rateLimited) {
        setDeferred({
          loadId,
          client,
          slug,
          players: laterPlayers,
          firstSlot: visibleCount,
          memberIds,
        });
      }
    } catch (error) {
      if (!isCurrentTournamentLoad(loadId)) return;
      // Post-process failure: image storage, character fetch, IndexedDB write.
      // These are likely real bugs, not user-input issues — keep Sentry capture.
      logError(error, {
        area: "tournament-fetch",
        platform: "startgg",
        step: "post-process",
        slug,
      });
      playerDispatch({
        type: "FETCH_PLAYERS_FAIL",
        payload: t`Failed to fetch tournament data`,
      });
      showToast(t`Failed to fetch tournament data`, { variant: "error" });
      logEvent("tournament_fetch_fail", {
        tournament_platform: "startgg",
        failure_kind: "post_process",
        tournament_slug: slug,
      });
    }
  };

  return { fetchResult };
};
