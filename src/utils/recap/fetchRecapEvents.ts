import { GAMES } from "@/consts/games";
import { graphql } from "@/gql";
import type { RecapEventsQuery } from "@/gql/graphql";
import type { GameId } from "@/types/Game";
import type { RecapEvent, RecapPlayer } from "@/types/recap/Recap";
import { reportLoadFailure } from "@/utils/loadError";
import { startggClient } from "@/utils/startgg/client";
import { finalPlacement } from "@/utils/startgg/placement";
import { startggLoadError } from "@/utils/startgg/describeError";
import { venueDay } from "@/utils/venueDate";

const RecapEventsQueryDoc = graphql(`
  query RecapEvents(
    $slug: String!
    $userId: ID!
    $page: Int!
    $perPage: Int!
    $videogameIds: [ID]
  ) {
    user(slug: $slug) {
      id
      events(
        query: {
          page: $page
          perPage: $perPage
          filter: { videogameId: $videogameIds }
        }
      ) {
        pageInfo {
          totalPages
        }
        nodes {
          id
          name
          type
          startAt
          numEntrants
          isOnline
          state
          userEntrant(userId: $userId) {
            id
            initialSeedNum
            standing {
              placement
              isFinal
            }
          }
          tournament {
            id
            name
            city
            countryCode
            timezone
            lat
            lng
            endAt
            images(type: "profile") {
              url
            }
          }
        }
      }
    }
  }
`);

// start.gg leaves some events out of `user.events` for everyone in them: the
// events of a tournament its organizer hid from listings, and an event that
// was never marked complete. The player's sets still name them, so the year's
// sets are read for their events alone. One object a set and one more for
// its event: 400 sets is about 800 of the 1000-object budget.
const RecapSetEventsQueryDoc = graphql(`
  query RecapSetEvents(
    $playerId: ID!
    $page: Int!
    $perPage: Int!
    $updatedAfter: Timestamp!
  ) {
    player(id: $playerId) {
      id
      sets(
        page: $page
        perPage: $perPage
        filters: { updatedAfter: $updatedAfter }
      ) {
        pageInfo {
          totalPages
        }
        nodes {
          event {
            id
            videogame {
              id
            }
          }
        }
      }
    }
  }
`);

// One event with the player's entry, as `user.events` gives it.
const RecapEventQueryDoc = graphql(`
  query RecapEvent($eventId: ID!, $userId: ID!) {
    event(id: $eventId) {
      id
      name
      type
      startAt
      numEntrants
      isOnline
      state
      userEntrant(userId: $userId) {
        id
        initialSeedNum
        standing {
          placement
          isFinal
        }
      }
      tournament {
        id
        name
        city
        countryCode
        timezone
        lat
        lng
        endAt
        images(type: "profile") {
          url
        }
      }
    }
  }
`);

type EventNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<RecapEventsQuery["user"]>["events"]>["nodes"]
  >[number]
>;

// Brackets beside the main one. start.gg has no flag for them, so this goes
// by the name; team events are also told by `type`.
const SIDE_EVENT = /redemption|amateur|doubles|squad|ladder|teams|crew/i;
const TEAM_EVENT_TYPE = 5;

const toRecapEvent = (node: EventNode): RecapEvent | null => {
  if (!node.id || !node.startAt || !node.tournament?.id) return null;
  return {
    id: String(node.id),
    name: node.name || "",
    startAt: node.startAt * 1000,
    day: venueDay(node.startAt * 1000, node.tournament.timezone),
    numEntrants: node.numEntrants ?? 0,
    isOnline: Boolean(node.isOnline),
    isSide: SIDE_EVENT.test(node.name || "") || node.type === TEAM_EVENT_TYPE,
    placement: finalPlacement(node.userEntrant?.standing, node.state),
    seed: node.userEntrant?.initialSeedNum ?? null,
    tournament: {
      id: String(node.tournament.id),
      name: node.tournament.name || "",
      city: node.tournament.city || null,
      countryCode: node.tournament.countryCode || null,
      lat: node.tournament.lat ?? null,
      lng: node.tournament.lng ?? null,
      iconUrl:
        node.tournament.images?.[0]?.url?.replace("http://", "https://") ||
        null,
    },
  };
};

// 60 events is about 450 of start.gg's 1000-object budget.
const PER_PAGE = 60;
// 1,200 events: the year's own and the older ones start.gg lists among them.
const MAX_PAGES = 20;

// Whether nothing after this page can be from `from` on. start.gg has no date
// filter and orders a player's events by when their tournament ends, latest
// first, not by when the event was played: a tournament left open for years
// (a weekly run as one tournament) puts its old events at the top of the
// list. So the walk ends on the tournaments' end dates. Going by the events'
// own dates ended it on the first page for such a player.
const endsBefore = (nodes: EventNode[], from: number): boolean =>
  nodes.length > 0 &&
  nodes.every((node) => {
    const end = node.tournament?.endAt ?? node.startAt;
    return end != null && end * 1000 < from;
  });

const SET_EVENTS_PER_PAGE = 400;
// 8,000 sets, far past anyone's year.
const MAX_SET_EVENT_PAGES = 20;

// The ids of every event of the game the player has a set in since `from`.
const fetchPlayedEventIds = async (
  playerId: string,
  game: GameId,
  from: number,
): Promise<Set<string>> => {
  const videogameId = GAMES[game].startggVideogameId;
  const ids = new Set<string>();
  const readPage = async (page: number): Promise<number> => {
    const result = await startggClient
      .query(RecapSetEventsQueryDoc, {
        playerId,
        page,
        perPage: SET_EVENTS_PER_PAGE,
        updatedAfter: Math.floor(from / 1000),
      })
      .toPromise();
    const sets = result.data?.player?.sets;
    if (result.error || !sets) {
      throw startggLoadError(result.error, "Could not load sets");
    }
    for (const set of sets.nodes ?? []) {
      const event = set?.event;
      if (event?.id && String(event.videogame?.id) === videogameId) {
        ids.add(String(event.id));
      }
    }
    return sets.pageInfo?.totalPages ?? 1;
  };

  const pages = Math.min(await readPage(1), MAX_SET_EVENT_PAGES);
  await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
      readPage(index + 2),
    ),
  );
  return ids;
};

const fetchEventById = async (
  eventId: string,
  userId: string,
): Promise<EventNode | null> => {
  const result = await startggClient
    .query(RecapEventQueryDoc, { eventId, userId })
    .toPromise();
  if (result.error) {
    throw startggLoadError(result.error, "Could not load an event");
  }
  return result.data?.event ?? null;
};

// The played events `user.events` did not list. Only an addition to that
// list, so a failure here is no events, not a failed recap.
const fetchUnlistedEvents = async (
  played: Promise<Set<string>>,
  listed: Set<string>,
  userId: string,
): Promise<EventNode[]> => {
  try {
    const missing = [...(await played)].filter((id) => !listed.has(id));
    const events = await Promise.all(
      missing.map((id) => fetchEventById(id, userId)),
    );
    return events.filter((event): event is EventNode => event !== null);
  } catch (err) {
    reportLoadFailure("recap unlisted events fetch failed", err, {
      area: "recap",
    });
    return [];
  }
};

// Every event the player entered in `year` in one game, up to now, read page
// by page until one holds only tournaments that ended before the year, plus
// the ones only the player's sets name.
export const fetchRecapEvents = async (
  player: Pick<RecapPlayer, "slug" | "userId" | "playerId">,
  game: GameId,
  year: number,
  now: number = Date.now(),
): Promise<RecapEvent[]> => {
  const from = new Date(year, 0, 1).getTime();
  const events: RecapEvent[] = [];
  const listedIds = new Set<string>();
  const inYear = (event: RecapEvent) =>
    new Date(event.day).getFullYear() === year && event.startAt < now;
  // Asked for alongside the first page.
  const played = fetchPlayedEventIds(player.playerId, game, from);
  // Reported with the unlisted events, once the listed ones are in.
  played.catch(() => {});

  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await startggClient
      .query(RecapEventsQueryDoc, {
        slug: player.slug,
        userId: player.userId,
        page,
        perPage: PER_PAGE,
        videogameIds: [GAMES[game].startggVideogameId],
      })
      .toPromise();
    const connection = result.data?.user?.events;
    if (result.error || !connection) {
      throw startggLoadError(result.error, "Could not load tournaments");
    }

    const nodes = (connection.nodes ?? []).filter(
      (node): node is EventNode => node !== null,
    );
    for (const node of nodes) listedIds.add(String(node.id));
    events.push(
      ...nodes
        .map(toRecapEvent)
        .filter((event): event is RecapEvent => event !== null)
        .filter(inYear),
    );

    if (
      endsBefore(nodes, from) ||
      page >= (connection.pageInfo?.totalPages ?? 1)
    ) {
      break;
    }
  }

  // Every listed event, the ones outside the year too: those need no lookup.
  for (const node of await fetchUnlistedEvents(
    played,
    listedIds,
    player.userId,
  )) {
    const event = toRecapEvent(node);
    if (event && inYear(event)) events.push(event);
  }

  return events.sort((a, b) => a.startAt - b.startAt);
};
