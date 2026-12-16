import { graphql } from "@/gql";
import type { ThumbnailEventSetsQuery } from "@/gql/graphql";
import { SETS_PER_PAGE } from "@/consts/thumbnail/thumbnail";
import type { GameId } from "@/types/Game";
import type { ThumbnailSet } from "@/types/thumbnail/Thumbnail";
import { getGameForStartggVideogame } from "@/utils/games";
import type { RequestPolicy } from "urql";

import { startggClient } from "@/utils/startgg/client";
import { isEventCompleted } from "@/utils/startgg/placement";
import { makeSide } from "@/utils/thumbnail/match";
import { isKnownCharacter } from "@/utils/top8/characterCatalog";
import { startggLoadError } from "@/utils/startgg/describeError";
import { venueDate } from "@/utils/venueDate";

const ThumbnailEventMetaQueryDoc = graphql(`
  query ThumbnailEventMeta($slug: String!) {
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
        timezone
        images {
          id
          url
          type
        }
      }
    }
  }
`);

// Newest sets first, so the first pages hold the finals and the streamed
// sets before them. A set with players and per-game picks is about 30
// objects (measured: 24 sets = 724), hence the small page.
const ThumbnailEventSetsQueryDoc = graphql(`
  query ThumbnailEventSets($slug: String!, $page: Int!, $perPage: Int!) {
    event(slug: $slug) {
      id
      sets(
        page: $page
        perPage: $perPage
        sortType: RECENT
        filters: { hideEmpty: true }
      ) {
        pageInfo {
          total
          totalPages
        }
        nodes {
          id
          state
          fullRoundText
          lPlacement
          stream {
            streamName
          }
          slots {
            entrant {
              id
              name
              participants {
                gamerTag
                prefix
              }
            }
          }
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

// start.gg's number for a finished set.
const COMPLETED_SET = 3;

type SetNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<ThumbnailEventSetsQuery["event"]>["sets"]>["nodes"]
  >[number]
>;

// The character each entrant picked most in the set. Picks the site has no
// art for (another game, Random) are left out.
const mostPicked = (games: SetNode["games"]): Map<string, string> => {
  const counts = new Map<string, Map<string, number>>();
  for (const game of games ?? []) {
    for (const selection of game?.selections ?? []) {
      if (selection?.selectionType !== "CHARACTER") continue;
      const entrantId = selection.entrant?.id;
      const characterId = String(selection.selectionValue ?? "");
      if (entrantId == null || !isKnownCharacter(characterId)) continue;
      const byCharacter = counts.get(String(entrantId)) ?? new Map();
      byCharacter.set(characterId, (byCharacter.get(characterId) ?? 0) + 1);
      counts.set(String(entrantId), byCharacter);
    }
  }
  const picks = new Map<string, string>();
  for (const [entrantId, byCharacter] of counts) {
    const [top] = [...byCharacter].sort((a, b) => b[1] - a[1]);
    if (top) picks.set(entrantId, top[0]);
  }
  return picks;
};

const toSet = (node: SetNode): ThumbnailSet | null => {
  const entrants = (node.slots ?? []).map((slot) => slot?.entrant);
  const [first, second] = entrants;
  if (!node.id || !first?.id || !second?.id) return null;

  const picks = mostPicked(node.games);
  const side = (entrant: NonNullable<typeof first>) => {
    const players = entrant.participants ?? [];
    // A team keeps its entrant name; a single player splits into sponsor
    // and tag.
    const solo = players.length === 1 ? players[0] : null;
    return makeSide({
      name: solo?.gamerTag || entrant.name || "",
      sponsor: solo?.prefix || "",
      characterId: picks.get(String(entrant.id)) ?? "",
    });
  };

  const onStream = !!node.stream;
  // The loser of a top 8 set places 8th or better.
  const top8 = node.lPlacement != null && node.lPlacement <= 8;
  return {
    id: String(node.id),
    sides: [side(first), side(second)],
    round: node.fullRoundText ?? "",
    onStream,
    top8,
    // A set still to be played can be made by hand, but is not saved with
    // the rest.
    included: node.state === COMPLETED_SET && (onStream || top8),
  };
};

export type ThumbnailEventMeta = {
  tournamentId: string;
  tournamentName: string;
  eventName: string;
  date: string;
  iconUrl: string;
  // What tells the icon apart from every other on its platform, the same
  // key the ranker saves it under: start.gg's image id, Hivee's URL.
  iconKey: string;
  game: GameId | null;
  // Whether the event is over: how long its load may be reused.
  finished: boolean;
};

// `policy` on both fetchers: "cache-first" reads what an earlier load of
// the same event fetched (loadCache.ts).
export const fetchThumbnailEventMeta = async (
  slug: string,
  policy: RequestPolicy = "network-only",
): Promise<ThumbnailEventMeta | null> => {
  const result = await startggClient
    .query(ThumbnailEventMetaQueryDoc, { slug }, { requestPolicy: policy })
    .toPromise();
  if (result.error) throw startggLoadError(result.error, "");
  const event = result.data?.event;
  if (!event) return null;
  const icon = event.tournament?.images?.find(
    (image) => image?.type === "profile",
  );
  return {
    tournamentId: event.tournament?.id ? String(event.tournament.id) : "",
    tournamentName: event.tournament?.name ?? "",
    eventName: event.name ?? "",
    date: venueDate(event.startAt, event.tournament?.timezone),
    iconUrl: icon?.url?.replace("http://", "https://") ?? "",
    iconKey: icon?.id ?? "",
    game: getGameForStartggVideogame(event.videogame?.id)?.id ?? null,
    finished: isEventCompleted(event.state),
  };
};

// Pages `from` to `from + count - 1` of the event's sets, requested
// together. Pages past the end come back empty.
export const fetchThumbnailSetPages = async (
  slug: string,
  from: number,
  count: number,
  policy: RequestPolicy = "network-only",
): Promise<{ sets: ThumbnailSet[]; total: number }> => {
  const pages = await Promise.all(
    Array.from({ length: count }, (_, i) =>
      startggClient
        .query(
          ThumbnailEventSetsQueryDoc,
          {
            slug,
            page: from + i,
            perPage: SETS_PER_PAGE,
          },
          { requestPolicy: policy },
        )
        .toPromise(),
    ),
  );

  const sets: ThumbnailSet[] = [];
  let total = 0;
  for (const page of pages) {
    if (page.error) throw startggLoadError(page.error, "");
    const connection = page.data?.event?.sets;
    total = Math.max(total, connection?.pageInfo?.total ?? 0);
    for (const node of connection?.nodes ?? []) {
      const set = node ? toSet(node) : null;
      if (set) sets.push(set);
    }
  }
  return { sets, total };
};
