import type { Recap, RecapSet } from "@/types/recap/Recap";
import { startggClient } from "@/utils/startgg/client";

// Opponents' pictures are not read with the sets: the story shows a handful
// of opponents (the rival, the upsets, the best run) out of hundreds, and a
// picture on every set was two more of start.gg's objects a set. They are
// asked for afterwards, for the players the finished recap shows, in one
// request.

const MARK = "recap-avatar:";
const MARKED = /recap-avatar:(\d+)/g;
// Three objects a player.
const PER_REQUEST = 100;

// The sets with each opponent's picture standing in as a mark naming the
// player. A recap computed from them carries the marks wherever it shows an
// opponent's picture, so no list of those places has to be kept here.
export const markAvatars = (sets: RecapSet[]): RecapSet[] =>
  sets.map((set) =>
    set.opponent.playerId
      ? {
          ...set,
          opponent: {
            ...set.opponent,
            avatarUrl: MARK + set.opponent.playerId,
          },
        }
      : set,
  );

// The players whose pictures a recap computed from marked sets shows.
export const shownAvatarIds = (marked: Recap): string[] => [
  ...new Set(
    Array.from(JSON.stringify(marked).matchAll(MARKED), (match) => match[1]),
  ),
];

type AvatarAnswer = Record<
  string,
  { id?: string | null; user?: { images?: { url?: string | null }[] } } | null
>;

// Picture addresses by player id. Never fails: a recap without pictures
// shows initials, which is better than no recap.
export const fetchRecapAvatars = async (
  playerIds: string[],
): Promise<Map<string, string>> => {
  const avatars = new Map<string, string>();
  const ids = playerIds.filter((id) => /^\d+$/.test(id));
  const requests: Promise<void>[] = [];
  for (let start = 0; start < ids.length; start += PER_REQUEST) {
    const batch = ids.slice(start, start + PER_REQUEST);
    const fields = batch.map(
      (id, index) =>
        `p${index}: player(id: ${id}) { id user { images(type: "profile") { url } } }`,
    );
    requests.push(
      startggClient
        .query<AvatarAnswer>(`query RecapAvatars { ${fields.join(" ")} }`, {})
        .toPromise()
        .then((result) => {
          for (const player of Object.values(result.data ?? {})) {
            const url = player?.user?.images?.[0]?.url;
            if (player?.id && url) {
              avatars.set(
                String(player.id),
                url.replace("http://", "https://"),
              );
            }
          }
        })
        .catch(() => undefined),
    );
  }
  await Promise.all(requests);
  return avatars;
};

// The sets with the pictures that were found, and no picture elsewhere.
export const withAvatars = (
  sets: RecapSet[],
  avatars: Map<string, string>,
): RecapSet[] =>
  sets.map((set) => ({
    ...set,
    opponent: {
      ...set.opponent,
      avatarUrl:
        (set.opponent.playerId && avatars.get(set.opponent.playerId)) || null,
    },
  }));
