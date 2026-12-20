// PostHog. The SDK is a chunk of its own, fetched once the first page is on
// screen and the browser is idle: nothing the visitor sees waits for it.
// Whatever is logged before then is kept with the time and address it
// happened at, and sent when the SDK is in.
import { resolveApp } from "@/utils/analytics/app";
import { pathLocale } from "@/utils/locale/localePath";
import type {
  EventName,
  EventProps,
  PersonUpdate,
} from "@/utils/analytics/events";
import { getClientId } from "./clientId";
import { getAppEnvironment, scrubUrl } from "./scrubUrl";

type PostHog = typeof import("posthog-js/dist/module.slim").default;

// An SDK that never arrives (a blocker, a dropped connection) must not leave
// the queue growing for the whole visit.
const MAX_QUEUED = 200;
// How long to wait for an idle moment on a page that stays busy.
const IDLE_TIMEOUT_MS = 2000;

let enabled = false;
let loading = false;
let client: PostHog | null = null;
let queue: ((posthog: PostHog) => void)[] = [];

// True while the SDK's own chunk is on its way. A blocker that refuses it
// looks like a page chunk gone after a deploy, and must not reload the page.
export const isAnalyticsLoading = () => loading;

const run = (command: (posthog: PostHog) => void) => {
  if (!enabled) return;
  if (client) command(client);
  else if (queue.length < MAX_QUEUED) queue.push(command);
};

// Slugs, encoded payloads and the login code are taken out of every address
// the SDK adds (`$current_url`, `$session_entry_url`, `$initial_referrer`
// and so on) before it leaves the browser (see scrubUrl).
const scrubAddresses = (props: Record<string, unknown> | undefined) => {
  if (!props) return;
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === "string" && /^\$.*(url|referrer)$/.test(key)) {
      props[key] = scrubUrl(value);
    }
  }
};

const setUp = (posthog: PostHog) => {
  posthog.init(import.meta.env.VITE_POSTHOG_KEY, {
    api_host: import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com",
    defaults: "2026-01-30",
    autocapture: false,
    // The slim bundle has no code for following page changes: `logPageview`
    // sends every `$pageview`, the first one included.
    capture_pageview: false,
    capture_pageleave: true,
    persistence: "localStorage",
    // Don't lazy-load surveys / toolbar / replayer scripts (we use none of
    // them; the slim bundle wouldn't load them anyway, but explicit is safer).
    disable_external_dependency_loading: true,
    disable_session_recording: true,
    before_send: (event) => {
      if (!event) return event;
      scrubAddresses(event.properties);
      scrubAddresses(event.$set);
      scrubAddresses(event.$set_once);
      // Here rather than in `capture`, so the SDK's own events have it too.
      event.properties.app = resolveApp(event.event, event.properties);
      // The language of the page the event happened on (`/ja/...` or not),
      // so Japanese visits can be told apart without reading paths.
      event.properties.page_locale = pathLocale(
        String(event.properties.$pathname ?? ""),
      );
      return event;
    },
  });

  // Before `identify`, whose own event should carry them as well.
  posthog.register({
    app_environment: getAppEnvironment(),
    commit_sha: import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA || "local",
  });

  // The id Sentry's events carry too. Both live in localStorage, so a visitor
  // who clears their storage comes back as a new person.
  posthog.identify(getClientId());
};

const load = async () => {
  loading = true;
  try {
    const { default: posthog } = await import("posthog-js/dist/module.slim");
    setUp(posthog);
    client = posthog;
    queue.forEach((command) => command(posthog));
  } catch {
    // Blocked or offline: the visit goes uncounted.
    enabled = false;
  } finally {
    loading = false;
    queue = [];
  }
};

// Opening any page with `?internal=1` marks this browser's person as one of
// ours, which the project's "internal and test users" filter leaves out of
// the charts; `?internal=0` takes the mark off. PostHog remembers it.
const readInternalParam = () => {
  const url = new URL(window.location.href);
  const value = url.searchParams.get("internal");
  if (value !== "1" && value !== "0") return;
  url.searchParams.delete("internal");
  window.history.replaceState(window.history.state, "", url);
  run((posthog) =>
    posthog.setPersonProperties({ $internal_or_test_user: value === "1" }),
  );
};

// Called first thing, so that events logged from here on are kept.
export const initAnalytics = () => {
  // Skip in local dev so `bun dev` doesn't ship events to the prod project.
  // Vercel preview deploys are PROD builds, so they'll still report.
  enabled = !import.meta.env.DEV && !!import.meta.env.VITE_POSTHOG_KEY;
  readInternalParam();
};

// Called once the app has rendered.
export const loadAnalytics = () => {
  if (!enabled || client || loading) return;
  const whenIdle = () => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(() => void load(), { timeout: IDLE_TIMEOUT_MS });
    } else {
      // Safari.
      setTimeout(() => void load(), 200);
    }
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
};

export const capture = (
  name: EventName | "$pageview",
  props?: EventProps,
  person?: PersonUpdate,
) => {
  const update = person && { $set: person.set, $set_once: person.setOnce };
  if (client) {
    client.capture(name, props, update);
    return;
  }
  const timestamp = new Date();
  const where = {
    $current_url: window.location.href,
    $pathname: window.location.pathname,
  };
  run((posthog) =>
    posthog.capture(name, { ...where, ...props }, { ...update, timestamp }),
  );
};
