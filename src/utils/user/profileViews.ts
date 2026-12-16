import type { UserEvent } from "@/types/user/UserEvent";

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

export const filterEvents = (
  events: UserEvent[],
  query: string,
): UserEvent[] => {
  const needle = query.trim().toLowerCase();
  return events.filter(
    (event) =>
      !needle ||
      [event.tournament.name, event.name, event.tournament.city]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
};
