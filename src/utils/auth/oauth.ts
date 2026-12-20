import { requestIdOf } from "@/utils/observability/requestId";
import { pathLocale, withLocale } from "@/utils/locale/localePath";

// start.gg OAuth, browser side.
// Docs: https://developer.start.gg/docs/oauth/oauth-overview
//
// Flow: startLogin() sends the user to start.gg → start.gg redirects to
// /oauth/callback?code=… → completeLogin() hands the code to /api/auth, which
// holds the client secret and returns an access token.

const AUTHORIZE_URL = "https://start.gg/oauth/authorize";
// Keep in sync with OAUTH_SCOPE in api/_lib/startggOAuth.ts.
const OAUTH_SCOPE = "user.identity";
// Keep in sync with CALLBACK_PATH in api/_handlers/auth.ts. The start.gg application
// must list `<origin>/oauth/callback` as its redirect URI.
export const CALLBACK_PATH = "/oauth/callback";

const PENDING_KEY = "smash-ranker:oauth-pending";
const PENDING_MAX_AGE_MS = 15 * 60 * 1000;

const CLIENT_ID: string | undefined = import.meta.env.VITE_START_GG_CLIENT_ID;

export const isLoginAvailable = (): boolean => Boolean(CLIENT_ID);

// The pending login is kept in localStorage, not sessionStorage: on a phone the
// callback often lands in another tab than the one that started the login
// (start.gg's app or a sign-in provider takes over the link and hands back to
// a new tab), and sessionStorage is per tab. It still expires after 15 minutes
// and is used once.
//
// Several are kept, newest last: someone who taps Log in, wanders off from
// start.gg's screen, and taps it again has two logins under way, and either
// start.gg page may be the one they finish. A callback counts if its `state`
// is any of them.
//
// On an iPhone with start.gg's app installed, the callback can land in another
// browser altogether. The app claims every start.gg address, so it opens in
// place of the login page and hands the callback to the phone's default
// browser, which shares no storage with the app (X, say) or the Safari view
// the login started in. Nothing here can tell that apart from a link someone
// crafted, so it is turned down as `stale_callback` and the callback page
// offers to log in again from where the visitor now is.
type PendingLogin = { state: string; returnTo: string; startedAt: number };
const MAX_PENDING = 5;

export type SessionTokens = { accessToken: string; expiresIn: number };

// Why a login did not go through, for analytics. `cancelled` is the user's
// doing. `stale_callback` is mostly a login that started in another browser
// (see PendingLogin), sometimes an old callback address opened again. The rest
// point at us or start.gg.
export type LoginFailureReason =
  | "cancelled"
  | "stale_callback"
  | "state_mismatch"
  | "exchange_failed"
  | "profile_failed"
  | "storage"
  | "not_configured"
  | "refresh_failed"
  | "unknown";

export class LoginError extends Error {
  reason: LoginFailureReason;
  // Set when /api/auth answered (see requestIdOf).
  requestId?: string;
  // Where the login was meant to end, for starting it again.
  returnTo?: string;

  constructor(
    message: string,
    reason: LoginFailureReason = "unknown",
    requestId?: string,
    returnTo?: string,
  ) {
    super(message);
    this.name = "LoginError";
    this.reason = reason;
    this.requestId = requestId;
    this.returnTo = returnTo;
  }
}

const readPending = (): PendingLogin[] => {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return [];
    // One login, not a list, is what earlier builds stored.
    const parsed = JSON.parse(raw) as PendingLogin | PendingLogin[];
    return (Array.isArray(parsed) ? parsed : [parsed]).filter(
      (login) =>
        typeof login?.state === "string" &&
        Date.now() - login.startedAt <= PENDING_MAX_AGE_MS,
    );
  } catch {
    return [];
  }
};

const clearPending = () => {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing to clear.
  }
};

// Only ever send the user back to a path on this site.
const safeReturnPath = (path: string | undefined): string =>
  path && /^\/(?![/\\])/.test(path) && !path.startsWith(CALLBACK_PATH)
    ? path
    : "/";

// `state` is a random id followed by where the login started, so a browser
// that did not start it can still offer to log in and go on to the same page.
// The path is a convenience and proves nothing: a callback is accepted only
// when the whole `state` is one this browser stored. Base64url, so nothing in
// it changes however often start.gg encodes and decodes the address.
const MAX_STATE_PATH = 300;

const toBase64Url = (text: string): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromBase64Url = (encoded: string): string =>
  new TextDecoder().decode(
    Uint8Array.from(
      atob(encoded.replace(/-/g, "+").replace(/_/g, "/")),
      (char) => char.charCodeAt(0),
    ),
  );

const createState = (returnTo: string): string => {
  const id = crypto.randomUUID();
  const path =
    returnTo.length <= MAX_STATE_PATH ? returnTo : returnTo.split("?")[0];
  return `${id}.${toBase64Url(path)}`;
};

const returnPathFromState = (state: string | null): string => {
  const separator = state?.indexOf(".") ?? -1;
  if (!state || separator === -1) return "/";
  try {
    return safeReturnPath(fromBase64Url(state.slice(separator + 1)));
  } catch {
    return "/";
  }
};

export const startLogin = (returnTo: string = window.location.pathname) => {
  if (!CLIENT_ID)
    throw new LoginError("start.gg login is not configured", "not_configured");

  // Back to the page in the language the login started in: the callback's
  // own address has none (`/oauth/callback` is what start.gg knows).
  const returnPath = withLocale(
    safeReturnPath(returnTo),
    pathLocale(window.location.pathname),
  );
  const pending: PendingLogin = {
    state: createState(returnPath),
    returnTo: returnPath,
    startedAt: Date.now(),
  };
  try {
    localStorage.setItem(
      PENDING_KEY,
      JSON.stringify([...readPending(), pending].slice(-MAX_PENDING)),
    );
  } catch {
    throw new LoginError(
      "Could not start login: storage is unavailable",
      "storage",
    );
  }

  const params = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    scope: OAUTH_SCOPE,
    redirect_uri: `${window.location.origin}${CALLBACK_PATH}`,
    state: pending.state,
  });
  window.location.assign(`${AUTHORIZE_URL}?${params.toString()}`);
};

const postAuth = async (body: Record<string, string>): Promise<Response> =>
  fetch("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body),
  });

const readTokens = async (response: Response): Promise<SessionTokens> => {
  const json = (await response.json()) as Partial<SessionTokens>;
  if (typeof json.accessToken !== "string" || !json.accessToken) {
    throw new LoginError("Malformed token response", "exchange_failed");
  }
  return { accessToken: json.accessToken, expiresIn: json.expiresIn ?? 0 };
};

// Finishes a login from the callback URL's query string. A callback only
// counts if this browser started a login (so a link someone else crafted cannot
// sign you into their account), and if start.gg echoes `state` it must match.
export const completeLogin = async (
  search: string,
): Promise<{ tokens: SessionTokens; returnTo: string }> => {
  const params = new URLSearchParams(search);
  const logins = readPending();
  clearPending();

  if (params.get("error")) {
    throw new LoginError("Login was cancelled", "cancelled");
  }
  const code = params.get("code");
  if (!code) {
    throw new LoginError("Missing authorization code", "stale_callback");
  }
  const state = params.get("state");
  if (logins.length === 0) {
    throw new LoginError(
      "No login in progress",
      "stale_callback",
      undefined,
      returnPathFromState(state),
    );
  }
  // Without a `state` to go by, the login started last.
  const pending =
    state === null
      ? logins[logins.length - 1]
      : logins.find((login) => login.state === state);
  if (!pending) {
    throw new LoginError("Login state mismatch", "state_mismatch");
  }

  const response = await postAuth({ action: "exchange", code });
  if (!response.ok) {
    throw new LoginError(
      `Could not complete login (${response.status})`,
      "exchange_failed",
      requestIdOf(response),
    );
  }
  return { tokens: await readTokens(response), returnTo: pending.returnTo };
};

// null: the refresh token is gone or no longer accepted (/api/auth answers
// 401) — log in again. Throws on network trouble or when start.gg itself is
// down (502), where the session may still be good and is kept.
export const requestRefresh = async (): Promise<SessionTokens | null> => {
  const response = await postAuth({ action: "refresh" });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new LoginError(
      `Could not refresh session (${response.status})`,
      "refresh_failed",
      requestIdOf(response),
    );
  }
  return readTokens(response);
};

export const requestLogout = async (): Promise<void> => {
  await postAuth({ action: "logout" });
};
