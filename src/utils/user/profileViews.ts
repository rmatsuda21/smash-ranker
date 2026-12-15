import type { UserEvent } from "@/types/user/UserEvent";
import type { UserSet } from "@/types/user/UserSet";
import { expectedPlacement, type Matchup } from "@/utils/user/careerStats";

// Pure views of a player's history for the profile page: what
// their designs draw that `careerStats` does not already work out.

export const isUpcoming = (event: UserEvent, now: number = Date.now()) =>
  event.startAt !== null && event.startAt > now;

const hasResult = (event: UserEvent) =>
  event.isCompleted && event.placement !== null && event.numEntrants > 1;

// The share of the bracket a result finished ahead of, 0 to 1.
export const fieldShare = (event: UserEvent): number | null =>
  hasResult(event)
    ? Math.max(0, event.numEntrants - event.placement!) /
      (event.numEntrants - 1)
    : null;

// How a result compares with its seed: places gained (positive) or lost,
// counted in the tiers double elimination shares places in.
export const seedDelta = (event: UserEvent): number | null => {
  if (event.seed === null || event.placement === null) return null;
  const expected = expectedPlacement(event.seed);
  if (event.placement === expected) return 0;
  return event.placement < expected ? 1 : -1;
};

// Which placement tier a place is in, counted from the winner: 1st is 0,
// 5th–6th is 4, 9th–12th is 6.
const placementTier = (placement: number): number => {
  if (placement <= 4) return placement - 1;
  let tier = 4;
  let tierStart = 5;
  let tierSize = 2;
  let tiersAtSize = 0;
  while (placement >= tierStart + tierSize) {
    tierStart += tierSize;
    tier++;
    if (++tiersAtSize === 2) {
      tierSize *= 2;
      tiersAtSize = 0;
    }
  }
  return tier;
};

// Seed performance rating: how many placement tiers above (positive) or
// below (negative) their seed a player finished.
export const seedPerformance = (event: UserEvent): number | null => {
  if (event.seed === null || event.placement === null) return null;
  return placementTier(event.seed) - placementTier(event.placement);
};

export type FormEntry = { event: UserEvent; share: number };

// The latest `count` results, oldest first.
export const getForm = (events: UserEvent[], count: number): FormEntry[] =>
  events
    .filter(hasResult)
    .slice(0, count)
    .map((event) => ({ event, share: fieldShare(event)! }))
    .reverse();

export type Split = {
  // Results counted.
  count: number;
  // Average share of the field finished ahead of, 0–100.
  ahead: number | null;
  // Share of results in the top 8, 0–100.
  top8: number | null;
  // Share of seeded results that beat their seed, 0–100.
  beatSeed: number | null;
};

const percent = (part: number, whole: number) =>
  whole ? (part / whole) * 100 : null;

const splitOf = (results: UserEvent[]): Split => {
  const seeded = results.filter((event) => event.seed !== null);
  return {
    count: results.length,
    ahead: results.length
      ? (results.reduce((sum, event) => sum + fieldShare(event)!, 0) /
          results.length) *
        100
      : null,
    top8: percent(
      results.filter((event) => event.placement! <= 8).length,
      results.length,
    ),
    beatSeed: percent(
      seeded.filter((event) => seedDelta(event) === 1).length,
      seeded.length,
    ),
  };
};

// The latest `count` results against every result.
export const getSplits = (
  events: UserEvent[],
  count: number,
): { recent: Split; career: Split } => {
  const results = events.filter(hasResult);
  return { recent: splitOf(results.slice(0, count)), career: splitOf(results) };
};

// Win rate over the latest `count` sets (`sets` is newest first), 0–100.
export const recentSetWinRate = (
  sets: UserSet[],
  count: number,
): number | null => {
  const recent = sets.slice(0, count);
  return percent(recent.filter((set) => set.won).length, recent.length);
};

export type YearRow = {
  year: number;
  // Tournaments entered in each month, January first.
  months: number[];
  // Months with a tournament win in them.
  wins: boolean[];
  count: number;
  best: UserEvent | null;
};

// One row per calendar year from the first tournament to now, newest first.
export const getYearRows = (
  events: UserEvent[],
  now: number = Date.now(),
): YearRow[] => {
  const rows = new Map<number, YearRow>();
  const row = (year: number) => {
    let found = rows.get(year);
    if (!found) {
      found = {
        year,
        months: Array<number>(12).fill(0),
        wins: Array<boolean>(12).fill(false),
        count: 0,
        best: null,
      };
      rows.set(year, found);
    }
    return found;
  };

  const seen = new Set<string>();
  for (const event of events) {
    if (event.startAt === null || event.startAt > now) continue;
    const date = new Date(event.startAt);
    const entry = row(date.getFullYear());
    if (!seen.has(event.tournament.id)) {
      seen.add(event.tournament.id);
      entry.months[date.getMonth()]++;
      entry.count++;
    }
    if (event.placement === 1) entry.wins[date.getMonth()] = true;
    if (
      hasResult(event) &&
      (!entry.best || fieldShare(event)! > fieldShare(entry.best)!)
    ) {
      entry.best = event;
    }
  }

  if (rows.size === 0) return [];
  const years = [...rows.keys()];
  const result: YearRow[] = [];
  for (let year = Math.max(...years); year >= Math.min(...years); year--) {
    result.push(row(year));
  }
  return result;
};

export type MonthGroup = {
  // First day of the month, milliseconds since epoch; null for events with
  // no date.
  month: number | null;
  events: UserEvent[];
};

// Events in the order given, cut into runs of the same month.
export const groupByMonth = (events: UserEvent[]): MonthGroup[] => {
  const groups: MonthGroup[] = [];
  for (const event of events) {
    const date = event.startAt === null ? null : new Date(event.startAt);
    const month = date
      ? new Date(date.getFullYear(), date.getMonth(), 1).getTime()
      : null;
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.events.push(event);
    else groups.push({ month, events: [event] });
  }
  return groups;
};

export type Opponent = Matchup & { lastAt: number | null };

// The opponents met most, most sets first.
export const getOpponents = (sets: UserSet[], count: number): Opponent[] => {
  const byPlayer = new Map<string, Opponent>();
  // `sets` is newest first, so the first name seen is the current tag.
  for (const set of sets) {
    if (!set.opponent.playerId) continue;
    const opponent = byPlayer.get(set.opponent.playerId) ?? {
      name: set.opponent.name,
      wins: 0,
      losses: 0,
      lastAt: set.completedAt,
    };
    if (set.won) opponent.wins++;
    else opponent.losses++;
    byPlayer.set(set.opponent.playerId, opponent);
  }
  return [...byPlayer.values()]
    .sort((a, b) => b.wins + b.losses - (a.wins + a.losses) || b.wins - a.wins)
    .slice(0, count);
};

// The results to be proudest of: the largest share of the field beaten,
// bigger brackets first among equals.
export const getBestRuns = (events: UserEvent[], count: number): UserEvent[] =>
  events
    .filter(hasResult)
    .sort(
      (a, b) =>
        fieldShare(b)! - fieldShare(a)! || b.numEntrants - a.numEntrants,
    )
    .slice(0, count);

export type EventFilter = "all" | "top8" | "wins" | "upcoming";

export const filterEvents = (
  events: UserEvent[],
  filter: EventFilter,
  query: string,
  now: number = Date.now(),
): UserEvent[] => {
  const needle = query.trim().toLowerCase();
  return events.filter((event) => {
    if (filter === "upcoming" && !isUpcoming(event, now)) return false;
    if (filter === "wins" && event.placement !== 1) return false;
    if (
      filter === "top8" &&
      (event.placement === null || event.placement > 8)
    ) {
      return false;
    }
    return (
      !needle ||
      [event.tournament.name, event.name, event.tournament.city]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  });
};
