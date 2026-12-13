import type { FetchFailureKind } from "@/utils/analytics/events";
import { logWarning } from "@/utils/observability/log";

// A failed load that knows why it failed. `message` is what the user reads
// (translated); `detail` is the platform's own wording, for logs only.
export class LoadError extends Error {
  kind: FetchFailureKind;
  detail?: string;
  // Set when one of our own functions answered (see requestIdOf).
  requestId?: string;

  constructor(
    message: string,
    kind: FetchFailureKind,
    detail?: string,
    requestId?: string,
  ) {
    super(message);
    this.name = "LoadError";
    this.kind = kind;
    this.detail = detail;
    this.requestId = requestId;
  }
}

// What browsers say when a request never got an answer: the connection
// dropped, a content blocker stepped in, or the page was left mid-request.
const NETWORK_MESSAGE =
  /failed to fetch|load failed|networkerror|network request failed|network connection was lost|internet connection appears to be offline|cancell?ed|aborted/i;

// What `fetch` itself throws when the connection fails or the request is
// dropped: a TypeError, or an AbortError when the page moved on. Reading a
// response's body throws the same once the connection is lost part way, so
// this holds even where a status was received.
export const isConnectionError = (error: unknown): boolean => {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error)) return false;
  return error.name === "AbortError" || NETWORK_MESSAGE.test(error.message);
};

// Whether a request failed without an answer, which says something about the
// visitor's connection and nothing about the site. `fetch` rejects with a
// TypeError then; urql wraps that as `networkError` with no response; and
// code that only kept the message can pass the message itself.
export const isNetworkFailure = (error: unknown): boolean => {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return true;
  if (isConnectionError(error)) return true;
  if (typeof error === "string") return NETWORK_MESSAGE.test(error);
  if (error && typeof error === "object") {
    const wrapped = error as {
      networkError?: unknown;
      response?: { status?: number };
    };
    if (!wrapped.networkError) return false;
    if (wrapped.response?.status === undefined) return true;
    // The answer started (a status came) and the connection dropped while
    // its body was being read: still the connection.
    return isConnectionError(wrapped.networkError);
  }
  return false;
};

export const failureKindOf = (error: unknown): FetchFailureKind => {
  if (error instanceof LoadError) return error.kind;
  return isNetworkFailure(error) ? "network" : "query_error";
};

// Failures that say something about the link the user gave, not about us or
// the platform: counted in analytics, kept out of Sentry.
export const isUserInputFailure = (kind: FetchFailureKind): boolean =>
  kind === "not_found" || kind === "unsupported" || kind === "multi_group";

// What to put in a log: never the translated message, which would split one
// issue by language.
export const failureDetail = (error: unknown): string => {
  if (error instanceof LoadError) return error.detail ?? error.kind;
  return error instanceof Error ? error.message : String(error);
};

// The failure kind for an answer from one of our own proxy functions.
export const failureKindForStatus = (status: number): FetchFailureKind => {
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "upstream";
  return "query_error";
};

// Reports a failed load to Sentry unless it was the user's input or a request
// that never got an answer (their connection, a content blocker), and returns
// its kind for the analytics event, which counts those too. Loads
// that go through one of our proxy functions (Challonge, Tonamel) are
// captured there and should not be reported again from the browser.
export const reportLoadFailure = (
  label: string,
  error: unknown,
  context?: Record<string, unknown>,
): FetchFailureKind => {
  const kind = failureKindOf(error);
  if (!isUserInputFailure(kind) && kind !== "network") {
    logWarning(label, {
      ...context,
      failure_kind: kind,
      error: failureDetail(error),
      ...(error instanceof LoadError && error.requestId
        ? { request_id: error.requestId }
        : {}),
    });
  }
  return kind;
};
