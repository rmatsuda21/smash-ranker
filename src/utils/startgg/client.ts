import { cacheExchange, Client, fetchExchange } from "urql";

import { getUserAccessToken, refreshSession } from "@/utils/auth/session";
import { pauseStartgg, takeStartggSlot } from "@/utils/startgg/rateLimit";

const STARTGG_GQL = "https://api.start.gg/gql/alpha";

const withToken = (
  init: RequestInit | undefined,
  token: string | undefined,
) => {
  const headers = new Headers(init?.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  else headers.delete("authorization");
  return { ...init, headers };
};

// start.gg answers a bad token with 400 `{ message: "Invalid authentication
// token" }` rather than 401, so look at the body too.
const isTokenRejected = async (response: Response): Promise<boolean> => {
  if (response.status === 401) return true;
  if (response.status !== 400 && response.status !== 403) return false;
  try {
    const body = (await response.clone().json()) as { message?: unknown };
    return typeof body.message === "string" && /token/i.test(body.message);
  } catch {
    return false;
  }
};

// How long to hold everything back after a 429 before asking again. The
// minute start.gg counts is not ours to see, so the waits add up to one.
const RATE_LIMIT_WAITS_MS = [10_000, 20_000, 30_000];
// A request that never got an answer is tried once more: a phone changing
// networks, an in-app browser still waking up.
const NETWORK_RETRY_MS = 800;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

// One request to start.gg, in its turn (see rateLimit.ts). A 429 is not
// handed back until waiting has been tried: the caller would only show
// "wait a minute and try again", and trying again by hand starts the load
// over.
const send = async (
  input: RequestInfo | URL,
  init: RequestInit,
): Promise<Response> => {
  for (let attempt = 0; ; attempt++) {
    await takeStartggSlot();
    let response: Response;
    try {
      response = await fetch(input, init);
    } catch (error) {
      // An aborted request is the page moving on, not a failure to retry.
      if (!(error instanceof TypeError) || init.signal?.aborted) throw error;
      await wait(NETWORK_RETRY_MS);
      await takeStartggSlot();
      return fetch(input, init);
    }
    if (response.status !== 429 || attempt >= RATE_LIMIT_WAITS_MS.length) {
      return response;
    }
    pauseStartgg(RATE_LIMIT_WAITS_MS[attempt]);
  }
};

// start.gg requests go out with the logged-in user's token when there is
// one, and the app's own token otherwise. If start.gg turns the user's token
// down, try once with a refreshed one, then fall back to the app token so a
// stale login never breaks tournament loading.
const startggFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const appToken: string | undefined = import.meta.env.VITE_START_GG_TOKEN;
  const userToken = getUserAccessToken();

  const response = await send(input, withToken(init, userToken ?? appToken));
  if (!userToken || !(await isTokenRejected(response))) return response;

  const refreshed = await refreshSession({ force: true });
  const retryToken = (refreshed && getUserAccessToken()) || appToken;
  return send(input, withToken(init, retryToken));
};

// One client for every page: the auth logic is shared. Every request goes to
// start.gg: an event being played changes by the minute, and a cached answer
// would make loading it again show the old one. What should be kept (the
// profile, a tournament page's tabs) is kept by its own hook.
export const startggClient = new Client({
  url: STARTGG_GQL,
  requestPolicy: "network-only",
  exchanges: [cacheExchange, fetchExchange],
  fetch: startggFetch as typeof fetch,
});
