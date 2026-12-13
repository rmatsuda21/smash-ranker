import { logWarning } from "@/utils/observability/log";
import { requestIdOf } from "@/utils/observability/requestId";

const FLAGS_ENDPOINT = "/api/flags";

// A dev build asks too, so the waiting paths can be worked on locally (plain
// `bun dev` has no function there, and the request fails at once).
const FORCE_FETCH_IN_DEV = true;
export const shouldFetchFlags = !import.meta.env.DEV || FORCE_FETCH_IN_DEV;

// What the server answered: its flags, and whether it accepted the login's
// token. Null when there is no answer worth using (an error status, or the
// function's own defaults).
export type FlagsAnswer = { data: unknown; identified: boolean | null } | null;

export type FlagsRequest = {
  token: string | null;
  // `performance.now()` when it was sent, so the time waited counts from
  // there, not from when the app got round to looking.
  startedAt: number;
  answer: Promise<FlagsAnswer>;
};

const requestFlags = (
  token: string | null,
  signal?: AbortSignal,
): FlagsRequest => {
  const startedAt = performance.now();
  const answer = fetch(FLAGS_ENDPOINT, {
    credentials: "same-origin",
    signal,
    // The server asks start.gg whose token this is; it is not taken on
    // trust, and it goes nowhere but our own function.
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }).then(async (r): Promise<FlagsAnswer> => {
    if (!r.ok) {
      logWarning("feature flags endpoint returned non-OK", {
        area: "flags",
        status: r.status,
        request_id: requestIdOf(r),
      });
      return null;
    }
    // The function could not read the dashboard and sent its defaults
    // (everything off): what this browser remembers is the better guess.
    // The function reports this itself, once per instance.
    if (r.headers.get("x-flags-fallback")) return null;
    const accepted = r.headers.get("x-flags-identified");
    return {
      data: (await r.json()) as unknown,
      identified: accepted === null ? null : accepted === "1",
    };
  });
  return { token, startedAt, answer };
};

// How long the server took to start answering, by the browser's own timing
// of the request: from the request being sent to the first byte back. The
// time from asking to having the answer says little about the endpoint: on a
// slow phone connection most of it is the request waiting its turn behind
// the page's own files. Null when the browser kept no timing for it.
export const flagsServerWaitMs = (request: FlagsRequest): number | null => {
  if (typeof performance.getEntriesByType !== "function") return null;
  const entry = (
    performance.getEntriesByType("resource") as PerformanceResourceTiming[]
  ).find(
    (e) =>
      e.startTime >= request.startedAt - 5 &&
      e.name.split("?")[0].endsWith(FLAGS_ENDPOINT),
  );
  if (!entry || entry.requestStart <= 0 || entry.responseStart <= 0)
    return null;
  return Math.round(entry.responseStart - entry.requestStart);
};

let early: FlagsRequest | null = null;

// Sent by main.tsx before anything else waits on the network, so the answer
// is on its way while the app's code and text load. A failure is the
// provider's to report, when it reads the answer.
export const startEarlyFlagsRequest = (token: string | null) => {
  if (!shouldFetchFlags || early) return;
  early = requestFlags(token);
  early.answer.catch(() => {});
};

// The request the provider waits on: the early one while it was sent for the
// same login, otherwise a new one. Taking the early one does not use it up,
// so an effect that runs twice (StrictMode) does not ask twice; the provider
// lets go of it with `doneWithFlagsRequest` once it has read the answer.
export const flagsRequestFor = (
  token: string | null,
  signal: AbortSignal,
): FlagsRequest =>
  early && early.token === token ? early : requestFlags(token, signal);

// After this, the next request for the same login goes to the server again
// (logging out and back to nobody must not get the first visit's answer).
export const doneWithFlagsRequest = (request: FlagsRequest) => {
  if (early === request) early = null;
};
