import type { CombinedError } from "urql";

import { graphql } from "@/gql";
import type { RecapSetPicksQuery, RecapSetsQuery } from "@/gql/graphql";
import type { RecapEvent, RecapSet } from "@/types/recap/Recap";
import { startggClient } from "@/utils/startgg/client";
import { startggLoadError } from "@/utils/startgg/describeError";

// The year's sets are read as two queries over the same pages of sets, joined
// by set id. Who played, the score and the round are 13 of start.gg's
// objects a singles set (17 or more in doubles), the same from one set to
// the next of its kind, so pages can be large; the picks are
// anything from none to 26 a set (five games, a pick each, and whose it was).
// Asked for together a page had to be sized for the heaviest set and held 18:
// 80 requests for 1,440 sets, where this is about 66.
const RecapSetsQueryDoc = graphql(`
  query RecapSets(
    $playerId: ID!
    $page: Int!
    $perPage: Int!
    $eventIds: [ID]
  ) {
    player(id: $playerId) {
      id
      sets(page: $page, perPage: $perPage, filters: { eventIds: $eventIds }) {
        pageInfo {
          total
        }
        nodes {
          id
          winnerId
          displayScore
          completedAt
          fullRoundText
          event {
            id
          }
          slots {
            entrant {
              id
              name
              initialSeedNum
              participants {
                player {
                  id
                  gamerTag
                }
              }
            }
          }
        }
      }
    }
  }
`);

const RecapSetPicksQueryDoc = graphql(`
  query RecapSetPicks(
    $playerId: ID!
    $page: Int!
    $perPage: Int!
    $eventIds: [ID]
  ) {
    player(id: $playerId) {
      id
      sets(page: $page, perPage: $perPage, filters: { eventIds: $eventIds }) {
        nodes {
          id
          games {
            selections {
              selectionType
              selectionValue
              entrant {
                id
              }
            }
          }
        }
      }
    }
  }
`);

type SetNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<RecapSetsQuery["player"]>["sets"]>["nodes"]
  >[number]
>;
type PicksNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<RecapSetPicksQuery["player"]>["sets"]>["nodes"]
  >[number]
>;

const SCORE_RE = /^(.*) (\d+) - (.*) (\d+)$/;

const toRecapSet = (
  node: SetNode,
  playerId: string,
  eventStart: Map<string, number>,
  games: PicksNode["games"],
): RecapSet | null => {
  if (!node.id || !node.winnerId || node.displayScore === "DQ") return null;
  const eventId = node.event?.id ? String(node.event.id) : null;
  if (!eventId) return null;

  const entrants = (node.slots ?? []).map((slot) => slot?.entrant);
  const mine = entrants.find((entrant) =>
    entrant?.participants?.some((p) => String(p?.player?.id) === playerId),
  );
  const theirs = entrants.find((entrant) => entrant && entrant !== mine);
  // Team sets have no single opponent to attribute them to.
  if (
    !mine?.id ||
    !theirs?.id ||
    mine.participants?.length !== 1 ||
    theirs.participants?.length !== 1
  ) {
    return null;
  }

  const match = node.displayScore?.match(SCORE_RE);
  const first = match ? Number(match[2]) : 0;
  const second = match ? Number(match[4]) : 0;
  const opponent = theirs.participants[0];
  const myEntrantId = String(mine.id);

  return {
    id: String(node.id),
    eventId,
    won: String(node.winnerId) === myEntrantId,
    completedAt: node.completedAt
      ? node.completedAt * 1000
      : (eventStart.get(eventId) ?? 0),
    score: match
      ? match[1] === mine.name
        ? { mine: first, theirs: second }
        : { mine: second, theirs: first }
      : null,
    round: node.fullRoundText || "",
    seed: mine.initialSeedNum ?? null,
    opponent: {
      playerId: opponent?.player?.id ? String(opponent.player.id) : null,
      tag: opponent?.player?.gamerTag || theirs.name || "",
      // Asked for afterwards, for the few opponents the story shows
      // (`fetchRecapAvatars`).
      avatarUrl: null,
      seed: theirs.initialSeedNum ?? null,
    },
    characterIds: (games ?? []).flatMap((game) =>
      (game?.selections ?? [])
        .filter(
          (selection) =>
            selection?.selectionType === "CHARACTER" &&
            String(selection.entrant?.id) === myEntrantId &&
            selection.selectionValue != null,
        )
        .map((selection) => String(selection!.selectionValue)),
    ),
  };
};

// A singles set is 13 objects, but a doubles set is 17 or more (two players
// an entrant) and a player's year can be mostly doubles: 70 a page, sized for
// singles, was refused for them. 40 of the heaviest are about 720.
const PER_PAGE = 40;
// Picks vary: 48 sets were 270 to 680 objects when measured.
const PICKS_PER_PAGE = 48;
// A page start.gg still refuses as too complex is asked for again as two
// halves, down to this many sets: nothing here relies on a page size being
// right for every player.
const MIN_PER_PAGE = 10;
const CONCURRENCY = 4;
// 83 requests at most; past 70 the rest wait for start.gg's next minute.
const MAX_SETS = 1800;

// A page that fails is asked for again after a pause. (A rate limit or a
// dropped connection has already been waited out by the client.)
const RETRY_DELAYS_MS = [1500, 4000];

const wait = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

const isTooComplex = (message: string | undefined) =>
  /complexity/i.test(message ?? "");

type PageAnswer<Node> = {
  nodes: Node[] | null;
  total: number | null;
  error: CombinedError | undefined;
};

// One page of the player's sets through `ask`, whatever it takes: halved
// while start.gg finds it too complex, tried again after a pause otherwise.
const fetchSetsPage = async <Node>(
  ask: (
    page: number,
    perPage: number,
    requestPolicy: "cache-first" | "network-only",
  ) => Promise<PageAnswer<Node>>,
  page: number,
  perPage: number,
): Promise<{ nodes: Node[]; total: number | null }> => {
  for (let attempt = 0; ; attempt++) {
    // A retry must not be answered from the failed attempt.
    const answer = await ask(
      page,
      perPage,
      attempt ? "network-only" : "cache-first",
    );
    if (!answer.error && answer.nodes) {
      return { nodes: answer.nodes, total: answer.total };
    }
    const half = Math.floor(perPage / 2);
    if (
      isTooComplex(answer.error?.message) &&
      perPage % 2 === 0 &&
      half >= MIN_PER_PAGE
    ) {
      // Page n of a size is pages 2n-1 and 2n of half that size.
      const [first, second] = await Promise.all([
        fetchSetsPage(ask, page * 2 - 1, half),
        fetchSetsPage(ask, page * 2, half),
      ]);
      return {
        nodes: [...first.nodes, ...second.nodes],
        total: first.total,
      };
    }
    if (attempt >= RETRY_DELAYS_MS.length) {
      throw startggLoadError(answer.error, "Could not load sets");
    }
    await wait(RETRY_DELAYS_MS[attempt]);
  }
};

const present = <Node>(
  nodes: (Node | null)[] | null | undefined,
): Node[] | null =>
  nodes ? nodes.filter((node): node is Node => node !== null) : null;

// Every set the player finished in the given events, oldest first.
// `onProgress` is called with the share of requests that are in (0–1).
export const fetchRecapSets = async (
  playerId: string,
  events: RecapEvent[],
  onProgress?: (done: number) => void,
): Promise<RecapSet[]> => {
  // start.gg reads an empty `eventIds` as no filter at all.
  if (events.length === 0) return [];
  const eventIds = events.map((event) => event.id);
  const eventStart = new Map(events.map((event) => [event.id, event.startAt]));

  const askSets = async (
    page: number,
    perPage: number,
    requestPolicy: "cache-first" | "network-only",
  ): Promise<PageAnswer<SetNode>> => {
    const result = await startggClient
      .query(
        RecapSetsQueryDoc,
        { playerId, page, perPage, eventIds },
        { requestPolicy },
      )
      .toPromise();
    const connection = result.data?.player?.sets;
    return {
      nodes: present(connection?.nodes),
      total: connection?.pageInfo?.total ?? null,
      error: result.error,
    };
  };
  const askPicks = async (
    page: number,
    perPage: number,
    requestPolicy: "cache-first" | "network-only",
  ): Promise<PageAnswer<PicksNode>> => {
    const result = await startggClient
      .query(
        RecapSetPicksQueryDoc,
        { playerId, page, perPage, eventIds },
        { requestPolicy },
      )
      .toPromise();
    return {
      nodes: present(result.data?.player?.sets?.nodes),
      total: null,
      error: result.error,
    };
  };

  const first = await fetchSetsPage(askSets, 1, PER_PAGE);
  const total = Math.min(first.total ?? 0, MAX_SETS);
  const nodes = [...first.nodes];
  const games = new Map<string, PicksNode["games"]>();

  // The rest of the sets and all of the picks, a few requests at a time.
  const jobs: (() => Promise<void>)[] = [];
  for (let page = 2; page <= Math.ceil(total / PER_PAGE); page++) {
    jobs.push(async () => {
      nodes.push(...(await fetchSetsPage(askSets, page, PER_PAGE)).nodes);
    });
  }
  for (let page = 1; page <= Math.ceil(total / PICKS_PER_PAGE); page++) {
    jobs.push(async () => {
      const picks = await fetchSetsPage(askPicks, page, PICKS_PER_PAGE);
      for (const node of picks.nodes) {
        if (node.id) games.set(String(node.id), node.games);
      }
    });
  }

  let done = 1;
  const requests = jobs.length + 1;
  onProgress?.(done / requests);
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await job();
      onProgress?.(++done / requests);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  return nodes
    .map((node) =>
      toRecapSet(
        node,
        playerId,
        eventStart,
        games.get(String(node.id)) ?? null,
      ),
    )
    .filter((set): set is RecapSet => set !== null)
    .sort((a, b) => a.completedAt - b.completedAt);
};
