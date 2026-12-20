// A page's language is in its address: `/ranker` is English, `/ja/ranker`
// Japanese. Pure and free of imports, because the edge middleware uses the
// same rules as the app.

export const LOCALES = ["en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

// The cookie the language picker sets, so the middleware can send a visitor
// to their language before any HTML goes out.
export const LOCALE_COOKIE = "locale";

export const isLocale = (value: unknown): value is Locale =>
  LOCALES.includes(value as Locale);

// The locales that have a prefix: every one but the default.
const PREFIXED = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

const prefixOf = (pathname: string): Locale | null =>
  PREFIXED.find(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  ) ?? null;

// The language an address is in.
export const pathLocale = (pathname: string): Locale =>
  prefixOf(pathname) ?? DEFAULT_LOCALE;

// What the router is based at for an address: "/ja", or "" for English.
export const localeBase = (pathname: string): string => {
  const prefix = prefixOf(pathname);
  return prefix ? `/${prefix}` : "";
};

// The address without its language: "/ja/ranker" → "/ranker", "/ja" → "/".
export const stripLocale = (pathname: string): string => {
  const prefix = prefixOf(pathname);
  if (!prefix) return pathname;
  return pathname.slice(prefix.length + 1) || "/";
};

// The same page in `locale`. Takes a path with or without a prefix, and
// keeps a query or hash that comes with it.
export const withLocale = (path: string, locale: Locale): string => {
  const end = path.search(/[?#]/);
  const pathname = end === -1 ? path : path.slice(0, end);
  const rest = end === -1 ? "" : path.slice(end);
  const bare = stripLocale(pathname);
  if (locale === DEFAULT_LOCALE) return bare + rest;
  return `/${locale}${bare === "/" ? "" : bare}${rest}`;
};

// Addresses that have no language of their own and are never prefixed: the
// start.gg login return (its address is registered with start.gg) and
// anything that is not a page.
const NEUTRAL = ["/oauth/", "/api/", "/assets/", "/idb-images/", "/tools/"];
export const isLocaleNeutral = (pathname: string): boolean =>
  NEUTRAL.some((start) => pathname.startsWith(start)) || pathname.includes(".");

// The first supported language of an Accept-Language header or a list of
// browser languages ("ja-JP" counts as "ja"), in the visitor's own order.
export const preferredLocale = (
  languages: string | readonly string[] | null | undefined,
): Locale | null => {
  if (!languages) return null;
  const list =
    typeof languages === "string"
      ? languages
          .split(",")
          .map((part) => {
            const [tag, ...params] = part.trim().split(";");
            const q = params
              .map((param) => param.trim())
              .find((param) => param.startsWith("q="));
            return { tag, q: q ? Number(q.slice(2)) : 1 };
          })
          .filter((entry) => entry.tag && !(entry.q <= 0))
          .sort((a, b) => b.q - a.q)
          .map((entry) => entry.tag)
      : languages;
  for (const tag of list) {
    const language = tag.toLowerCase().split("-")[0];
    if (isLocale(language)) return language;
  }
  return null;
};

// The language a visitor should get at an address, the one rule for the
// middleware and the app:
//   - a language they picked (`saved`) wins, whatever the address;
//   - with none, the address decides, except that someone whose browser asks
//     for another language first is sent to it from the default-language
//     address (a first visit from Japan to `/ranker`).
// A crawler has neither a saved language nor a language header, so it always
// gets the address's own language.
export const visitorLocale = (
  pathname: string,
  saved: Locale | null,
  preferred: Locale | null,
): Locale => {
  if (saved) return saved;
  const here = pathLocale(pathname);
  return here === DEFAULT_LOCALE && preferred ? preferred : here;
};

// Where to send a visitor who is at an address in the wrong language, or
// null when they are in the right place.
export const localeRedirect = (
  pathname: string,
  saved: Locale | null,
  preferred: Locale | null,
): string | null => {
  if (isLocaleNeutral(pathname)) return null;
  const wanted = visitorLocale(pathname, saved, preferred);
  return wanted === pathLocale(pathname) ? null : withLocale(pathname, wanted);
};
