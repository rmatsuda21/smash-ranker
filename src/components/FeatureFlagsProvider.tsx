import { useEffect, useMemo, useState, type ReactNode } from "react";

import {
  DEFAULT_FLAGS,
  FlagsContext,
  FlagsDebugContext,
  FlagsLoadingContext,
  type FeatureFlagKey,
  type FeatureFlags,
  type FlagSource,
} from "@/hooks/useFeatureFlags";
import { PREF_KEYS } from "@/consts/prefKeys";
import { useAuthStore } from "@/store/authStore";
import {
  doneWithFlagsRequest,
  flagsRequestFor,
  flagsServerWaitMs,
  shouldFetchFlags,
} from "@/utils/flags/flagsRequest";
import { setGameFlags } from "@/utils/games";
import { isNetworkFailure } from "@/utils/loadError";
import { logWarning } from "@/utils/observability/log";
import { getPref, setPref } from "@/utils/prefs";

const FLAGS_FETCH_TIMEOUT_MS = 2500;
// An answer a little past the wait is ordinary (a cold function, a slow
// phone) and costs nothing: the remembered flags were used meanwhile. Only
// a server this slow to answer says something about the endpoint.
const FLAGS_SLOW_REPORT_MS = 10_000;

// Only known keys with boolean values are taken from a response or from
// storage, so neither can put anything else into the flags.
const pickFlags = (data: unknown): Partial<FeatureFlags> => {
  const out: Partial<FeatureFlags> = {};
  if (!data || typeof data !== "object") return out;
  for (const key of Object.keys(DEFAULT_FLAGS) as (keyof FeatureFlags)[]) {
    const value = (data as Record<string, unknown>)[key];
    if (typeof value === "boolean") out[key] = value;
  }
  return out;
};

// Flags can be turned on for chosen start.gg users, so what is remembered is
// remembered per account: one person's flags must not carry over to the next
// one to log in on this browser, or to nobody.
const rememberKey = (userId: string | null) =>
  userId ? `${PREF_KEYS.FEATURE_FLAGS}:${userId}` : PREF_KEYS.FEATURE_FLAGS;

// What the server said last time. Without this, a slow or failed request
// would switch every flagged tool off for the visit.
const readRememberedFlags = (userId: string | null): Partial<FeatureFlags> => {
  try {
    return pickFlags(JSON.parse(getPref(rememberKey(userId)) ?? "null"));
  } catch {
    return {};
  }
};

const startingFlags = (userId: string | null): FeatureFlags => ({
  ...DEFAULT_FLAGS,
  ...(shouldFetchFlags ? readRememberedFlags(userId) : {}),
});

type FlagSources = Record<FeatureFlagKey, FlagSource>;

// Where each starting value came from, for the developer panel.
const startingSources = (userId: string | null): FlagSources => {
  const remembered = shouldFetchFlags ? readRememberedFlags(userId) : {};
  return Object.fromEntries(
    Object.keys(DEFAULT_FLAGS).map((key) => [
      key,
      key in remembered ? "remembered" : "default",
    ]),
  ) as FlagSources;
};

export const FeatureFlagsProvider = ({ children }: { children: ReactNode }) => {
  // The flags are asked for again whenever who is logged in changes: the
  // server evaluates them for that start.gg user.
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const [flags, setFlags] = useState<FeatureFlags>(() => startingFlags(userId));
  const [loading, setLoading] = useState<boolean>(shouldFetchFlags);
  const [sources, setSources] = useState<FlagSources>(() =>
    startingSources(userId),
  );
  const [identified, setIdentified] = useState<boolean | null>(null);
  // Which account the flags on screen were last started from.
  const [flagsFor, setFlagsFor] = useState(userId);
  if (flagsFor !== userId) {
    // Someone logged in or out: drop the last account's flags at once, and
    // have gated pages wait for the new answer rather than flash "not found".
    setFlagsFor(userId);
    setFlags(startingFlags(userId));
    setSources(startingSources(userId));
    setIdentified(null);
    if (shouldFetchFlags) setLoading(true);
  }

  useEffect(() => {
    if (!shouldFetchFlags) return;

    let settled = false;
    let timedOut = false;
    let unmounted = false;
    let wasHidden = document.hidden;
    const noteHidden = () => {
      if (document.hidden) wasHidden = true;
    };
    document.addEventListener("visibilitychange", noteHidden);
    const controller = new AbortController();
    const request = flagsRequestFor(accessToken, controller.signal);
    const finalize = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      setLoading(false);
    };
    // Said once the request has finished, so a slow answer is reported with
    // how long it took rather than as a failure the moment the app stops
    // waiting for it.
    const reportLate = (outcome: "answered" | "failed", error?: string) => {
      if (!timedOut) return;
      const durationMs = Math.round(performance.now() - request.startedAt);
      const serverMs = flagsServerWaitMs(request);
      // A late answer is the endpoint's doing only if the server itself was
      // slow. Most are a phone's connection (the request waits behind the
      // page's files) or a tab put in the background mid-request, where the
      // answer is read minutes later.
      if (
        outcome === "answered" &&
        (wasHidden || serverMs === null || serverMs < FLAGS_SLOW_REPORT_MS)
      )
        return;
      logWarning(`feature flags ${outcome} after the app stopped waiting`, {
        area: "flags",
        duration_ms: durationMs,
        ...(serverMs === null ? {} : { server_ms: serverMs }),
        timeout_ms: FLAGS_FETCH_TIMEOUT_MS,
        has_token: Boolean(accessToken),
        ...(error ? { error } : {}),
      });
    };

    // Pages behind a flag stop waiting here and open with the remembered
    // flags; the request carries on, and its answer is applied and
    // remembered when it comes. Counted from when the request was sent,
    // which for the first one is as the app starts.
    const timeoutId = window.setTimeout(
      () => {
        if (settled) return;
        timedOut = true;
        finalize();
      },
      Math.max(
        0,
        FLAGS_FETCH_TIMEOUT_MS - (performance.now() - request.startedAt),
      ),
    );

    request.answer
      .then((answer) => {
        if (unmounted) return;
        doneWithFlagsRequest(request);
        const received = pickFlags(answer?.data);
        if (answer) setIdentified(answer.identified);
        if (Object.keys(received).length > 0) {
          setFlags((prev) => ({ ...prev, ...received }));
          setSources((prev) => ({
            ...prev,
            ...Object.fromEntries(
              Object.keys(received).map((key) => [key, "server"]),
            ),
          }));
          setPref(rememberKey(userId), JSON.stringify(received));
        }
        // In a moment: the browser files its timing of the request as the
        // answer is handed over, which can be just after this runs.
        window.setTimeout(() => reportLate("answered"), 0);
        finalize();
      })
      .catch((error) => {
        // Settled without a timeout: the answer was already applied.
        if (unmounted || (settled && !timedOut)) return;
        doneWithFlagsRequest(request);
        const message = error instanceof Error ? error.message : String(error);
        // A request that never got an answer is the visitor's connection:
        // the remembered flags stand in, and there is nothing to triage.
        const noAnswer = isNetworkFailure(error);
        if (timedOut) {
          if (!noAnswer) reportLate("failed", message);
          return;
        }
        if (!noAnswer) {
          logWarning("feature flags endpoint unreachable", {
            area: "flags",
            error: message,
          });
        }
        finalize();
      });

    return () => {
      unmounted = true;
      settled = true;
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", noteHidden);
      controller.abort();
    };
  }, [accessToken, userId]);

  // Code outside React asks which games are on (a fetcher naming an event's
  // game). Handed over while rendering, not in an effect: children's effects
  // run before this component's, and one of them may load a tournament.
  setGameFlags(flags);

  const flagsValue = useMemo(() => flags, [flags]);
  const debugValue = useMemo(
    () => ({ sources, identified }),
    [sources, identified],
  );

  return (
    <FlagsContext value={flagsValue}>
      <FlagsLoadingContext value={loading}>
        <FlagsDebugContext value={debugValue}>{children}</FlagsDebugContext>
      </FlagsLoadingContext>
    </FlagsContext>
  );
};
