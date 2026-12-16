import type { AuthUser } from "@/types/user/AuthUser";
import type { UserEvent } from "@/types/user/UserEvent";
import type { UserSet } from "@/types/user/UserSet";

// A made-up player for the profile page in a dev build (`/me?user=1`), the
// same on every load.

export const SAMPLE_PROFILE_USER: AuthUser = {
  id: "sample-user",
  slug: "user/sample",
  name: "Sam Sample",
  gamerTag: "SamplePlayer",
  prefix: "SR",
  playerId: "sample-player",
  avatarUrl: null,
  city: "Tokyo",
  state: null,
  country: "Japan",
};

const DAY = 24 * 60 * 60 * 1000;

// A small seeded generator, so the sample player is the same on every load.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Series = {
  name: string;
  // Days between two of them.
  every: number;
  entrants: [number, number];
  city: string;
  online?: boolean;
  numbered: boolean;
  first: number;
};

const SERIES: Series[] = [
  {
    name: "Friday Night Weekly",
    every: 14,
    entrants: [28, 64],
    city: "Tokyo",
    numbered: true,
    first: 40,
  },
  {
    name: "Sample Monthly",
    every: 45,
    entrants: [96, 190],
    city: "Tokyo",
    numbered: true,
    first: 12,
  },
  {
    name: "Netplay Arena",
    every: 60,
    entrants: [48, 128],
    city: "",
    online: true,
    numbered: true,
    first: 3,
  },
  {
    name: "Sample Major",
    every: 170,
    entrants: [512, 1400],
    city: "Osaka",
    numbered: true,
    first: 4,
  },
  {
    name: "Kansai Regional",
    every: 230,
    entrants: [200, 320],
    city: "Kyoto",
    numbered: false,
    first: 0,
  },
];

// Double elimination places are shared in tiers.
const TIERS = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257];
const tierOf = (place: number) =>
  [...TIERS].reverse().find((tier) => tier <= place) ?? 1;

// About four and a half years of tournaments, newest first, two still to
// come.
export const getSampleProfileEvents = (
  now: number = Date.now(),
): UserEvent[] => {
  const random = seeded(7);
  const events: UserEvent[] = [];
  const span = 1650;

  SERIES.forEach((series, s) => {
    const count = Math.floor(span / series.every);
    for (let i = 0; i < count; i++) {
      // The player took a few months off, and misses one now and then.
      const daysAgo = i * series.every + 3 + s * 2 + Math.floor(random() * 4);
      if (daysAgo > 700 && daysAgo < 800) continue;
      if (random() < 0.12) continue;
      const [low, high] = series.entrants;
      const numEntrants = Math.round(low + random() * (high - low));
      // Better as the years go by: the share of the field finished ahead of.
      const skill = 0.84 - (daysAgo / span) * 0.3;
      const share = Math.min(
        0.999,
        Math.max(0.2, skill + (random() - 0.55) / 2),
      );
      const place = tierOf(Math.max(1, Math.round(numEntrants * (1 - share))));
      const seed = Math.max(
        1,
        Math.round(numEntrants * (1 - skill) * (0.7 + random() * 0.7)),
      );
      const number = series.first + count - i;
      const id = `sample-${s}-${i}`;
      events.push({
        id,
        name: "Ultimate Singles",
        slug: `tournament/${id}/event/ultimate-singles`,
        startAt: now - daysAgo * DAY,
        day: now - daysAgo * DAY,
        numEntrants,
        isOnline: Boolean(series.online),
        isCompleted: true,
        videogameName: "Super Smash Bros. Ultimate",
        entrantId: `entrant-${id}`,
        seed,
        placement: place,
        tournament: {
          id,
          name: series.numbered
            ? `${series.name} #${number}`
            : `${series.name} ${new Date(now - daysAgo * DAY).getFullYear()}`,
          city: series.city || null,
          state: null,
          countryCode: "JP",
          iconUrl: null,
        },
      });
    }
  });

  const upcoming = (
    id: string,
    name: string,
    inDays: number,
    numEntrants: number,
    city: string,
  ): UserEvent => ({
    id,
    name: "Ultimate Singles",
    slug: `tournament/${id}/event/ultimate-singles`,
    startAt: now + inDays * DAY,
    day: now + inDays * DAY,
    numEntrants,
    isOnline: false,
    isCompleted: false,
    videogameName: "Super Smash Bros. Ultimate",
    entrantId: `entrant-${id}`,
    seed: null,
    placement: null,
    tournament: {
      id,
      name,
      city,
      state: null,
      countryCode: "JP",
      iconUrl: null,
    },
  });
  events.push(
    upcoming("sample-next-1", "Friday Night Weekly #158", 4, 41, "Tokyo"),
    upcoming("sample-next-2", "Sample Major 14", 33, 1180, "Osaka"),
  );

  return events.sort((a, b) => (b.startAt ?? 0) - (a.startAt ?? 0));
};

const OPPONENTS = [
  "Mikan",
  "Noodle",
  "Kestrel",
  "Hako",
  "Juno",
  "Ribbon",
  "Tofu",
  "Quill",
  "Soba",
  "Lantern",
  "Pom",
  "Vesper",
  "Echo",
  "Nori",
  "Wisp",
  "Dango",
  "Atlas",
  "Fig",
];
// How often the sample player beats each of them: the first few come up
// most and decide the rival, the nemesis and the one never lost to.
const WIN_RATES = [0.55, 0.2, 1, 0.7, 0.35, 0.9];
// Joker, Sephiroth, Mario.
const CHARACTERS = ["1453", "1777", "1302"];

// The sample player's last 140 sets, newest first.
export const getSampleProfileSets = (now: number = Date.now()): UserSet[] => {
  const random = seeded(21);
  return [...Array(140).keys()].map((i) => {
    // The first opponents are met far more often than the rest.
    const who = Math.min(
      OPPONENTS.length - 1,
      Math.floor(Math.pow(random(), 2.2) * OPPONENTS.length),
    );
    const won = random() < (WIN_RATES[who] ?? 0.62);
    const bestOf5 = random() < 0.3;
    const need = bestOf5 ? 3 : 2;
    const other = Math.floor(random() * need);
    const games = need + other;
    const main = random() < 0.72 ? 0 : random() < 0.7 ? 1 : 2;
    return {
      id: `sample-set-${i}`,
      won,
      completedAt: now - (i * 2.6 + 3) * DAY,
      score: won
        ? { mine: need, theirs: other }
        : { mine: other, theirs: need },
      opponent: { playerId: `sample-opponent-${who}`, name: OPPONENTS[who] },
      characterIds: Array<string>(games).fill(CHARACTERS[main]),
    };
  });
};
