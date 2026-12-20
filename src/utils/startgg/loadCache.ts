import type { Client, RequestPolicy } from "urql";

import { FINISHED_MAX_AGE_MS, LIVE_MAX_AGE_MS } from "@/consts/live";

// The shared client always asks start.gg (see client.ts), but it still keeps
// every answer. A tool loading an event again soon after reads those answers
// instead: for `FINISHED_MAX_AGE_MS` when the event is over, and for
// `LIVE_MAX_AGE_MS` when it is being played or has not started.
//
// A loader asks `loadPolicy(key)` before it starts, makes its requests with
// that policy (`withRequestPolicy`, or the policy handed to a fetcher), and
// calls `noteLoaded` once it has everything. A request the earlier load did
// not make (more players, another page) still goes to start.gg.

type Loaded = { at: number; finished: boolean };

// When each load last went to start.gg, by key ("<tool>:<slug>"). Kept in
// memory, like the answers themselves: a page reload starts over.
const loads = new Map<string, Loaded>();

export const loadPolicy = (key: string): RequestPolicy => {
  const loaded = loads.get(key);
  if (!loaded) return "network-only";
  const maxAge = loaded.finished ? FINISHED_MAX_AGE_MS : LIVE_MAX_AGE_MS;
  return Date.now() - loaded.at < maxAge ? "cache-first" : "network-only";
};

// `policy` is what the load ran with: one answered from kept answers is no
// newer than the load that fetched them, so it does not start the clock again.
export const noteLoaded = (
  key: string,
  policy: RequestPolicy,
  finished: boolean,
) => {
  if (policy !== "network-only") return;
  loads.set(key, { at: Date.now(), finished });
};

// A refresh the user asked for: the next load of anything goes to start.gg,
// however lately it was loaded.
export const forgetLoads = () => loads.clear();

// The client, with `policy` on every query that does not name its own.
export const withRequestPolicy = (
  client: Client,
  policy: RequestPolicy,
): Client => {
  const scoped: Client = Object.create(client);
  scoped.query = ((query, variables, context) =>
    client.query(query, variables, {
      requestPolicy: policy,
      ...context,
    })) as Client["query"];
  return scoped;
};
