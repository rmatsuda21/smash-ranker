import * as Sentry from "@sentry/react";

import { isChunkLoadError } from "@/utils/staleChunk";
import { getClientId } from "./clientId";
import { getAppEnvironment, scrubUrl } from "./scrubUrl";

let initialized = false;

// Noise that says nothing about the app: layout-observer chatter, link
// scanners, and a share sheet or request the user closed.
const IGNORED_ERRORS = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  /Object Not Found Matching Id/,
  /^AbortError: Share canceled/,
  /^AbortError: The user aborted a request/,
  /^AbortError: Abort due to cancellation of share/,
  // A start.gg request dropped because its page was left (urql's teardown).
  /^AbortError: signal is aborted without reason/,
  // The same, in Firefox's words.
  /^AbortError: The operation was aborted/,
  // An Android in-app browser's own bridge, gone when its page was closed.
  /Java object is gone/,
  // A browser extension's content script talking to a tab that has closed.
  /Invalid call to runtime\.sendMessage\(\)/,
];

// Scripts injected by browser extensions, and Vercel's own analytics scripts,
// which fail on browsers too old for them.
const DENIED_URLS = [
  /^chrome-extension:\/\//,
  /^moz-extension:\/\//,
  /^safari-(web-)?extension:\/\//,
  /\/_vercel\/(speed-)?insights\//,
];

type Frame = { filename?: string; abs_path?: string };

const framesOf = (event: Sentry.ErrorEvent): Frame[][] =>
  (event.exception?.values ?? []).map(
    (value) => value.stacktrace?.frames ?? [],
  );

// Whether the error was thrown by a script written into the page itself. The
// page has no inline script of ours (everything ships as a file), so that is
// code an in-app browser put there: the X and Google apps on iOS and Chrome
// on iOS all inject some, and its failures say nothing about the app.
const isInjectedScriptError = (event: Sentry.ErrorEvent): boolean => {
  // The first exception is the one thrown; its last frame is where.
  const frames = framesOf(event)[0] ?? [];
  const thrownAt = frames
    .map((frame) => frame.filename ?? frame.abs_path)
    .filter((file): file is string => !!file && /^https?:\/\//.test(file))
    .pop();
  if (!thrownAt) return false;
  try {
    const url = new URL(thrownAt);
    return (
      url.origin === window.location.origin &&
      !/\.(m?js|ts|tsx)$/.test(url.pathname)
    );
  } catch {
    return false;
  }
};

// A frame of an inline script is named after the page's address, query
// included: start.gg's login code must not leave with it.
const scrubFrames = (event: Sentry.ErrorEvent) => {
  for (const frames of framesOf(event)) {
    for (const frame of frames) {
      frame.filename = scrubUrl(frame.filename);
      frame.abs_path = scrubUrl(frame.abs_path);
    }
  }
};

export const initSentry = () => {
  if (initialized) return;
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: getAppEnvironment(),
    release: import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA || undefined,
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    attachStacktrace: true,
    ignoreErrors: IGNORED_ERRORS,
    denyUrls: DENIED_URLS,
    beforeSend: (event, hint) => {
      // A page chunk gone after a deploy is handled by reloading the page
      // (utils/staleChunk.ts); it is not a bug to triage.
      if (isChunkLoadError(hint.originalException)) return null;
      if (isInjectedScriptError(event)) return null;
      scrubFrames(event);
      if (event.request?.url) event.request.url = scrubUrl(event.request.url);
      return event;
    },
    beforeBreadcrumb: (breadcrumb) => {
      const data = breadcrumb.data;
      if (data) {
        for (const key of ["url", "from", "to"]) {
          if (typeof data[key] === "string") data[key] = scrubUrl(data[key]);
        }
      }
      return breadcrumb;
    },
    // Intentionally omitting `integrations` — passing [] would disable
    // GlobalHandlers (window.onerror / unhandledrejection), Breadcrumbs,
    // LinkedErrors, BrowserApiErrors, etc. Keep Sentry's defaults.
  });
  // The same anonymous id PostHog knows this browser by: Sentry can count
  // the people an issue affects, and an event leads to that person's
  // PostHog history.
  Sentry.setUser({ id: getClientId() });
  initialized = true;
};

// The logged-in start.gg account, as the code in its profile address
// (`start.gg/user/97bc50e1` → `97bc50e1`), sent as the tag `startgg_user` on
// every event while someone is logged in. A failure that depends on the
// account (a year too big to load, an odd event) can then be reproduced:
// `/recap?u=<code>` in a dev build. It is a tag and not the Sentry user, so
// the people an issue affects are still counted by browser. The terms page
// says this is recorded: keep the two in step.
export const setSentryAccount = (slug: string | null) => {
  Sentry.setTag("startgg_user", slug?.replace(/^user\//, "") || undefined);
};

// Context keys sent as tags, which Sentry can search, filter and alert on
// ("area:export", "failure_kind:rate_limited"). Everything else stays extra
// data, readable on the event only. Keep to keys with few distinct values,
// plus `request_id`, which ties a failed API call to the function's log line.
const TAG_KEYS = new Set([
  "area",
  "surface",
  "export_surface",
  "stage",
  "failure_kind",
  "platform",
  "tournament_platform",
  "boundary",
  "status",
  "request_id",
]);

const splitContext = (context: Record<string, unknown>) => {
  const tags: Record<string, string> = {};
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    const isTag =
      TAG_KEYS.has(key) &&
      (typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean");
    if (isTag) tags[key] = String(value).slice(0, 200);
    else extra[key] = value;
  }
  return { tags, extra };
};

// Returns Sentry's id for the event (undefined when Sentry is off), which
// the error screen shows so a user's report can be matched to it.
export const captureException = (
  error: unknown,
  context?: Record<string, unknown>,
): string | undefined => {
  if (!initialized) return undefined;
  return Sentry.captureException(
    error,
    context ? splitContext(context) : undefined,
  );
};

export const captureMessage = (
  message: string,
  level: "info" | "warning" | "error" = "info",
  context?: Record<string, unknown>,
) => {
  if (!initialized) return;
  Sentry.captureMessage(
    message,
    context ? { level, ...splitContext(context) } : { level },
  );
};

// Used by createRoot()'s onUncaughtError / onCaughtError / onRecoverableError
// hooks (React 19). Captures errors that escape <ErrorBoundary>.
export const reactErrorHandler = Sentry.reactErrorHandler();

export { Sentry };
