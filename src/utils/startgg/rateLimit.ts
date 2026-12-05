// start.gg allows a token 80 requests a minute and answers 429 past that.
// Someone logged in is on their own token, so the only one who can use their
// minute up is this browser: a big year in the recap is 80 pages of sets,
// asked for as fast as they come back. Every start.gg request therefore
// waits here for a place in the minute, and the count is kept across page
// loads and tabs, or "Try again" would spend the next minute's too.

const WINDOW_MS = 60_000;
// Under 80: the flags function looks the user up with the same token, and
// start.gg's count and ours can be a request or two apart.
const BUDGET = 70;
const STORE_KEY = "smash-ranker:startgg-sent";

// When each request of the last minute went out, oldest first. The copy in
// memory is the fallback for a browser with no storage.
let memory: number[] = [];
// Set when start.gg says the limit is reached anyway: nothing goes out
// before then.
let pausedUntil = 0;
// How many requests are waiting for a place right now.
let waiting = 0;
const listeners = new Set<() => void>();

const readSent = (now: number): number[] => {
  let sent = memory;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]");
    if (Array.isArray(stored)) {
      sent = stored.filter((at): at is number => typeof at === "number");
    }
  } catch {
    // No storage, or something else in it: the copy in memory will do.
  }
  // A time in the future is a clock that was changed: it would hold a place
  // for ever.
  return sent.filter((at) => at > now - WINDOW_MS && at <= now);
};

const writeSent = (sent: number[]) => {
  memory = sent;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(sent));
  } catch {
    // Kept in memory only.
  }
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const setWaiting = (change: number) => {
  waiting += change;
  listeners.forEach((listener) => listener());
};

// Resolves when a request may go out, and counts it as sent.
export const takeStartggSlot = async (): Promise<void> => {
  let queued = false;
  try {
    for (;;) {
      const now = Date.now();
      const sent = readSent(now);
      const free =
        sent.length < BUDGET ? now : sent[sent.length - BUDGET] + WINDOW_MS;
      const at = Math.max(free, pausedUntil);
      if (at <= now) {
        writeSent([...sent, now]);
        return;
      }
      if (!queued) {
        queued = true;
        setWaiting(1);
      }
      // A little past the moment, so the place is free when looked at again.
      await wait(at - now + 25);
    }
  } finally {
    if (queued) setWaiting(-1);
  }
};

// start.gg answered 429: hold every request back for a while.
export const pauseStartgg = (ms: number) => {
  pausedUntil = Math.max(pausedUntil, Date.now() + ms);
};

// Whether requests are being held back for the limit, for a loading screen
// that should say why it is slow. For `useSyncExternalStore`.
export const subscribeStartggWaiting = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const isStartggWaiting = (): boolean => waiting > 0;
