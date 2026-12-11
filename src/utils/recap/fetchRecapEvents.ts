import { GAMES } from "@/consts/games";
import { graphql } from "@/gql";
import type { RecapEventsQuery } from "@/gql/graphql";
import type { GameId } from "@/types/Game";
import type { RecapEvent, RecapPlayer } from "@/types/recap/Recap";
import { reportLoadFailure } from "@/utils/loadError";
import { startggClient } from "@/utils/startgg/client";
import { finalPlacement } from "@/utils/startgg/placement";
import { startggLoadError } from "@/utils/startgg/describeError";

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

// start.gg leaves a tournament its organizer has hidden from listings out of
// `user.events`, for everyone in it. The player's own standings still name
// its events, so the newest 20 of the game are read as well.
const RecapStandingsQueryDoc = graphql(`
  query RecapStandings($playerId: ID!, $videogameId: ID!, $limit: Int!) {
    player(id: $playerId) {
      id
      recentStandings(videogameId: $videogameId, limit: $limit) {
        placement
        isFinal
        entrant {
          id
          initialSeedNum
        }
        container {
          ... on Event {
            id
            name
            type
            startAt
            numEntrants
            isOnline
            state
            tournament {
              id
              name
              city
              countryCode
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

// start.gg's maximum for `recentStandings`.
const STANDINGS_LIMIT = 20;

// The events of the player's newest standings in the game, in the shape of
// `user.events`. Only an addition to that list, so a failure here is no
// events, not a failed recap.
const fetchStandingEvents = async (
  playerId: string,
  game: GameId,
): Promise<EventNode[]> => {
  try {
    const result = await startggClient
      .query(RecapStandingsQueryDoc, {
        playerId,
        videogameId: GAMES[game].startggVideogameId,
        limit: STANDINGS_LIMIT,
      })
      .toPromise();
    if (result.error) throw result.error;
    return (result.data?.player?.recentStandings ?? []).flatMap((standing) => {
      const event = standing?.container;
      if (!standing || event?.__typename !== "Event") return [];
      return [
        {
          ...event,
          userEntrant: {
            id: standing.entrant?.id ?? null,
            initialSeedNum: standing.entrant?.initialSeedNum ?? null,
            standing: {
              placement: standing.placement,
              isFinal: standing.isFinal,
            },
          },
        },
      ];
    });
  } catch (err) {
    reportLoadFailure("recap standings fetch failed", err, { area: "recap" });
    return [];
  }
};

// Every event the player entered in `year` in one game, up to now, read page
// by page until one holds only tournaments that ended before the year, plus
// the ones only the player's standings name.
export const fetchRecapEvents = async (
  player: Pick<RecapPlayer, "slug" | "userId" | "playerId">,
  game: GameId,
  year: number,
  now: number = Date.now(),
): Promise<RecapEvent[]> => {
  const from = new Date(year, 0, 1).getTime();
  const until = Math.min(new Date(year + 1, 0, 1).getTime(), now);
  const events: RecapEvent[] = [];
  const inYear = (event: RecapEvent) =>
    event.startAt >= from && event.startAt < until;
  // Asked for alongside the first page.
  const standingEvents = fetchStandingEvents(player.playerId, game);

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

  const listed = new Set(events.map((event) => event.id));
  for (const node of await standingEvents) {
    const event = toRecapEvent(node);
    if (event && inYear(event) && !listed.has(event.id)) {
      listed.add(event.id);
      events.push(event);
    }
  }

  return events.sort((a, b) => a.startAt - b.startAt);
};
