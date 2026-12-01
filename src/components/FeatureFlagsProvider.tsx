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
import { logWarning } from "@/utils/observability/log";
import { requestIdOf } from "@/utils/observability/requestId";
import { getPref, setPref } from "@/utils/prefs";

const FLAGS_ENDPOINT = "/api/flags";
const FLAGS_FETCH_TIMEOUT_MS = 2500;

const FORCE_LOADING_IN_DEV = true;
const shouldFetchFlags = !import.meta.env.DEV || FORCE_LOADING_IN_DEV;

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
    let unmounted = false;
    const controller = new AbortController();
    const finalize = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      setLoading(false);
    };

    // The app stops waiting here and opens with the remembered flags; the
    // request carries on, and its answer is applied and remembered when it
    // comes.
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      logWarning("feature flags fetch timed out", {
        area: "flags",
        timeoutMs: FLAGS_FETCH_TIMEOUT_MS,
      });
      finalize();
    }, FLAGS_FETCH_TIMEOUT_MS);

    fetch(FLAGS_ENDPOINT, {
      credentials: "same-origin",
      signal: controller.signal,
      // The server asks start.gg whose token this is; it is not taken on
      // trust, and it goes nowhere but our own function.
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    })
      .then(async (r) => {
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
      })
      .then((answer) => {
        if (unmounted) return;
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
        finalize();
      })
      .catch((error) => {
        if (unmounted || settled) return;
        logWarning("feature flags endpoint unreachable", {
          area: "flags",
          error: error instanceof Error ? error.message : String(error),
        });
        finalize();
      });

    return () => {
      unmounted = true;
      settled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [accessToken, userId]);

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
