// Browsers built into other apps (X, Instagram, LINE, ...). A page opened
// from a post is shown in one, and it shares no storage with the phone's own
// browser: a start.gg login started there can come back somewhere else (see
// PendingLogin in utils/auth/oauth.ts).

// The app's name where the user agent gives it, in the order checked.
const APPS: [name: string, pattern: RegExp][] = [
  ["X", /Twitter/i],
  ["Instagram", /Instagram/i],
  ["Threads", /Barcelona/],
  ["Facebook", /FBAN|FBAV|FB_IAB/],
  ["LINE", /\bLine\//i],
  ["TikTok", /musical_ly|BytedanceWebview|TikTok/i],
  ["Snapchat", /Snapchat/i],
  ["LinkedIn", /LinkedInApp/i],
  ["WeChat", /MicroMessenger/i],
  ["KakaoTalk", /KAKAOTALK/i],
];

export type InAppBrowser = {
  // The app, when its user agent names it.
  app: string | null;
  platform: "ios" | "android" | "other";
};

const platformOf = (userAgent: string): InAppBrowser["platform"] => {
  if (/Android/i.test(userAgent)) return "android";
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  return "other";
};

// null in an ordinary browser. Browsers an app opens as a system sheet (a
// Safari view, a Chrome custom tab) look like the real one and are not
// recognised.
export const detectInAppBrowser = (
  userAgent: string = navigator.userAgent,
  // A site added to the home screen has no "Safari" in its user agent either.
  isStandalone: boolean = (navigator as { standalone?: boolean }).standalone ===
    true,
): InAppBrowser | null => {
  const platform = platformOf(userAgent);
  const named = APPS.find(([, pattern]) => pattern.test(userAgent));
  if (named) return { app: named[0], platform };

  // A web view with no name on it: iOS ones lack the "Safari" every real
  // browser there carries, Android ones are marked "wv".
  if (
    platform === "ios" &&
    !isStandalone &&
    /AppleWebKit/i.test(userAgent) &&
    !/Safari\//i.test(userAgent)
  ) {
    return { app: null, platform };
  }
  if (platform === "android" && /; wv\)/.test(userAgent)) {
    return { app: null, platform };
  }
  return null;
};

// An address that opens `url` in the phone's default browser, where there is
// one: Android hands an `intent:` link to whatever opens web pages. iOS has
// no such address (its own only opens Safari, default or not).
export const externalBrowserUrl = (
  url: string,
  browser: InAppBrowser,
): string | null => {
  if (browser.platform !== "android") return null;
  const { host, pathname, search } = new URL(url);
  return `intent://${host}${pathname}${search}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
};
