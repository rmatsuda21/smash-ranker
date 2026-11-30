import type { RecapRecord, RecapRivalSet } from "@/types/recap/Recap";

// The head-to-head, counted every way the rival slides show it. In each
// record `wins` is the player's count and `losses` the rival's.
export type RivalStats = {
  sets: RecapRecord;
  games: RecapRecord;
  // Sets won without dropping a game.
  sweeps: RecapRecord;
  // Sets won in the last game.
  deciders: RecapRecord;
  // Longest run of sets won in a row.
  streaks: RecapRecord;
  // Sets ahead after each set, oldest first: positive is the player.
  leads: number[];
};

export const computeRivalStats = (sets: RecapRivalSet[]): RivalStats => {
  const stats: RivalStats = {
    sets: { wins: 0, losses: 0 },
    games: { wins: 0, losses: 0 },
    sweeps: { wins: 0, losses: 0 },
    deciders: { wins: 0, losses: 0 },
    streaks: { wins: 0, losses: 0 },
    leads: [],
  };
  let run = 0;
  let lead = 0;
  for (const set of sets) {
    const side = set.won ? "wins" : "losses";
    stats.sets[side]++;
    // Positive while the player is on a run, negative while the rival is.
    run = set.won ? Math.max(0, run) + 1 : Math.min(0, run) - 1;
    stats.streaks[side] = Math.max(stats.streaks[side], Math.abs(run));
    lead += set.won ? 1 : -1;
    stats.leads.push(lead);
    if (!set.score) continue;
    const { mine, theirs } = set.score;
    stats.games.wins += mine;
    stats.games.losses += theirs;
    if (Math.min(mine, theirs) === 0) stats.sweeps[side]++;
    else if (Math.abs(mine - theirs) === 1) stats.deciders[side]++;
  }
  return stats;
};
