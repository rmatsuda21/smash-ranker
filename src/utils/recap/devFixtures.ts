import type {
  Recap,
  RecapEvent,
  RecapPlayer,
  RecapSet,
} from "@/types/recap/Recap";
import { computeRecap } from "@/utils/recap/computeRecap";

// Made-up years for looking at the recap's edges in development
// (`/recap?fx=<name>`): the smallest year there can be, the biggest, nothing
// but losses, nothing but wins, and every name as long as names get. They go
// through `computeRecap` like a real year, so the slides see nothing they
// would not see in production.

type Spec = {
  tag: string;
  tournaments: number;
  setsPerEvent: number;
  // Share of sets won, 0–1.
  winRate: number;
  // How many cities the tournaments are spread over; 0 is a year online.
  cities: number;
  // Character ids picked, most used first; none is a year with no picks.
  characters: string[];
  seeds: boolean;
  entrants: number;
  // Sets against one opponent, on top of the rest.
  rivalSets: number;
  longNames: boolean;
  // The best bracket of the year: where it ended and how many sets it took.
  best: { placement: number; entrants: number; seed: number; sets: number };
};

const DAY_MS = 24 * 60 * 60 * 1000;

// The same "random" numbers on every load, so a fixture never changes under
// a screenshot.
const sequence = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const CITIES: [string, string, number, number][] = [
  ["Tokyo", "JP", 35.68, 139.76],
  ["Osaka", "JP", 34.69, 135.5],
  ["Los Angeles", "US", 34.05, -118.24],
  ["New York", "US", 40.71, -74.0],
  ["Paris", "FR", 48.85, 2.35],
  ["London", "GB", 51.5, -0.12],
  ["Mexico City", "MX", 19.43, -99.13],
  ["Sydney", "AU", -33.87, 151.2],
  ["São Paulo", "BR", -23.55, -46.63],
  ["Seoul", "KR", 37.56, 126.97],
  ["Toronto", "CA", 43.65, -79.38],
  ["Berlin", "DE", 52.52, 13.4],
  ["Santiago", "CL", -33.45, -70.66],
  ["Johannesburg", "ZA", -26.2, 28.04],
  ["Dubai", "AE", 25.2, 55.27],
  ["Singapore", "SG", 1.35, 103.82],
];
const LONG_CITY = "Llanfairpwllgwyngyllgogerychwyrndrobwll";

const ROUNDS = [
  "Winners Round 1",
  "Winners Round 2",
  "Winners Round 3",
  "Winners Quarter-Final",
  "Winners Semi-Final",
  "Losers Round 4",
  "Losers Quarter-Final",
  "Losers Semi-Final",
  "Losers Final",
  "Grand Final",
  "Grand Final Reset",
];

const LONG_TOURNAMENT =
  "第128回 とても長い名前の大会 / The Extraordinarily Long-Named Invitational Championship Series Finals";
const LONG_OPPONENT = "ＸＸ｜とてもながいなまえのプレイヤーさん_TheSecond";

const build = (spec: Spec, year: number): Recap => {
  const random = sequence(spec.tournaments * 31 + spec.setsPerEvent);
  const player: RecapPlayer = {
    userId: "1234567",
    playerId: "p0",
    slug: "user/fixture",
    tag: spec.tag,
    avatarUrl: null,
  };
  const yearStart = new Date(year, 0, 3).getTime();
  const events: RecapEvent[] = [];
  const sets: RecapSet[] = [];

  const opponent = (index: number) => ({
    playerId: `o${index}`,
    tag: spec.longNames ? `${LONG_OPPONENT}${index}` : `Player${index}`,
    avatarUrl: null,
    seed: spec.seeds ? 1 + Math.floor(random() * spec.entrants) : null,
  });
  const score = (won: boolean) => {
    const other = Math.floor(random() * 3);
    return won ? { mine: 3, theirs: other } : { mine: other, theirs: 3 };
  };
  const picks = () =>
    spec.characters.length === 0
      ? []
      : Array.from(
          { length: 3 },
          () =>
            spec.characters[
              Math.min(
                spec.characters.length - 1,
                Math.floor(random() ** 2 * spec.characters.length),
              )
            ],
        );

  for (let t = 0; t < spec.tournaments; t++) {
    const startAt =
      yearStart + Math.floor((t / spec.tournaments) * 340) * DAY_MS;
    const isBest = t === spec.tournaments - 1;
    const city =
      spec.cities > 0 ? CITIES[(t % spec.cities) % CITIES.length] : null;
    // More cities than the list holds: the rest are scattered round it.
    const lap =
      spec.cities > 0 ? Math.floor((t % spec.cities) / CITIES.length) : 0;
    const seed = spec.seeds ? 1 + Math.floor(random() * 64) : null;
    events.push({
      id: `e${t}`,
      name: "Singles",
      startAt,
      numEntrants: isBest ? spec.best.entrants : spec.entrants,
      isOnline: city === null,
      isSide: false,
      placement: isBest
        ? spec.best.placement
        : 2 + Math.floor(random() * Math.max(1, spec.entrants / 2)),
      seed: isBest ? spec.best.seed : seed,
      tournament: {
        id: `t${t}`,
        name: spec.longNames
          ? `${LONG_TOURNAMENT} #${t}`
          : `Weekly ${String.fromCharCode(65 + (t % 7))} #${t + 1}`,
        city: city
          ? spec.longNames
            ? `${LONG_CITY} ${lap}`
            : lap
              ? `${city[0]} ${lap + 1}`
              : city[0]
          : null,
        countryCode: city ? city[1] : null,
        lat: city ? city[2] + lap * 3 : null,
        lng: city ? city[3] + lap * 4 : null,
        iconUrl: null,
      },
    });

    const count = isBest ? spec.best.sets : spec.setsPerEvent;
    for (let s = 0; s < count; s++) {
      // The best run goes down the bracket in order; a first place wins its
      // last set and any other placement loses it.
      const round = isBest
        ? ROUNDS[Math.max(0, ROUNDS.length - count + s)]
        : ROUNDS[s % 5];
      const won = isBest
        ? s === count - 1
          ? spec.best.placement === 1
          : spec.winRate > 0 && s !== count - 6
        : random() < spec.winRate;
      const foe = opponent(Math.floor(random() * 40));
      sets.push({
        id: `s${t}-${s}`,
        eventId: `e${t}`,
        won,
        completedAt: startAt + s * 60000,
        score: score(won),
        round,
        seed: isBest ? spec.best.seed : seed,
        opponent: isBest && spec.seeds ? { ...foe, seed: 1 + s * 3 } : foe,
        characterIds: picks(),
      });
    }
  }

  for (let r = 0; r < spec.rivalSets; r++) {
    const event = events[Math.floor((r / spec.rivalSets) * events.length)];
    const won = random() < spec.winRate;
    sets.push({
      id: `r${r}`,
      eventId: event.id,
      won,
      completedAt: event.startAt + 3600000 + r,
      score: score(won),
      round: ROUNDS[r % ROUNDS.length],
      seed: event.seed,
      opponent: {
        playerId: "rival",
        tag: spec.longNames ? LONG_OPPONENT : "Rival",
        avatarUrl: null,
        seed: spec.seeds ? 3 : null,
      },
      characterIds: picks(),
    });
  }

  sets.sort((a, b) => a.completedAt - b.completedAt);
  return computeRecap(player, year, events, sets);
};

const BASE: Spec = {
  tag: "Fixture",
  tournaments: 30,
  setsPerEvent: 5,
  winRate: 0.6,
  cities: 4,
  characters: ["1777", "1322", "1295"],
  seeds: true,
  entrants: 64,
  rivalSets: 6,
  longNames: false,
  best: { placement: 3, entrants: 128, seed: 9, sets: 8 },
};

const SPECS: Record<string, Spec> = {
  // An ordinary year, as a baseline.
  base: BASE,
  // One online bracket, two sets, nothing recorded about them.
  tiny: {
    ...BASE,
    tag: "A",
    tournaments: 1,
    setsPerEvent: 2,
    cities: 0,
    characters: [],
    seeds: false,
    rivalSets: 0,
    entrants: 3,
    best: { placement: 2, entrants: 3, seed: 0, sets: 2 },
  },
  // Entered, never played a set.
  zero: {
    ...BASE,
    tournaments: 1,
    setsPerEvent: 0,
    cities: 1,
    characters: [],
    rivalSets: 0,
    best: { placement: 33, entrants: 48, seed: 20, sets: 0 },
  },
  // As much of everything as a year can hold.
  huge: {
    ...BASE,
    tag: "TheGrinder",
    tournaments: 190,
    setsPerEvent: 13,
    winRate: 0.72,
    cities: 60,
    characters: ["1325", "1405", "1777", "1322", "1295", "1766", "1271"],
    entrants: 2048,
    rivalSets: 64,
    best: { placement: 1, entrants: 12345, seed: 2049, sets: 30 },
  },
  // Never won a set.
  winless: {
    ...BASE,
    winRate: 0,
    tournaments: 12,
    setsPerEvent: 2,
    cities: 1,
    rivalSets: 5,
    best: { placement: 1025, entrants: 2048, seed: 1500, sets: 2 },
  },
  // Never lost one.
  perfect: {
    ...BASE,
    winRate: 1,
    tournaments: 14,
    setsPerEvent: 6,
    characters: ["1325"],
    rivalSets: 9,
    best: { placement: 1, entrants: 256, seed: 1, sets: 9 },
  },
  // Every name as long as names get.
  long: {
    ...BASE,
    tag: "Señor Sandwich the Unbreakable III",
    longNames: true,
    cities: 3,
    characters: ["1325", "1405", "1407"],
    rivalSets: 14,
    best: { placement: 129, entrants: 1024, seed: 513, sets: 11 },
  },
};

export const RECAP_FIXTURES = Object.keys(SPECS);

export const buildRecapFixture = (name: string, year: number): Recap | null =>
  SPECS[name] ? build(SPECS[name], year) : null;
