import { PREF_KEYS } from "@/consts/prefKeys";
import { loadCatalog } from "@/i18n";
import {
  isLocale,
  isLocaleNeutral,
  LOCALE_COOKIE,
  localeRedirect,
  pathLocale,
  preferredLocale,
  visitorLocale,
  withLocale,
  DEFAULT_LOCALE,
  type Locale,
} from "@/utils/locale/localePath";
import { getPref, setPref } from "@/utils/prefs";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// The language the visitor picked, if they ever picked one.
export const getSavedLocale = (): Locale | null => {
  const saved = getPref(PREF_KEYS.LANGUAGE);
  return isLocale(saved) ? saved : null;
};

const writeCookie = (locale: Locale) => {
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch {
    // Cookies blocked: the app still moves the visitor itself, after loading.
  }
};

const saveLocale = (locale: Locale) => {
  setPref(PREF_KEYS.LANGUAGE, locale);
  writeCookie(locale);
};

const browserLocale = (): Locale | null =>
  preferredLocale(navigator.languages ?? [navigator.language]);

// Run once, before the app renders: works out the language for this visit
// and, when the address is in another one, moves the address to match (the
// middleware has usually done so already; this covers the dev server, pages
// it does not run on and a visitor without cookies). Returns the language to
// load.
export const startLocale = (): Locale => {
  const saved = getSavedLocale();
  // Someone who picked a language before the cookie existed gets it now.
  if (saved) writeCookie(saved);

  const { pathname, search, hash } = window.location;
  const preferred = browserLocale();
  // A page with no language of its own (the login return) is shown in the
  // visitor's.
  if (isLocaleNeutral(pathname)) return saved ?? preferred ?? DEFAULT_LOCALE;

  const target = localeRedirect(pathname, saved, preferred);
  if (target)
    window.history.replaceState(
      window.history.state,
      "",
      target + search + hash,
    );
  return visitorLocale(pathname, saved, preferred);
};

// The language picker: remembers the choice and moves to the same page in
// that language, in place. The catalog is loaded first, so the page changes
// language once.
export const switchLocale = async (locale: Locale): Promise<void> => {
  saveLocale(locale);
  await loadCatalog(locale);
  const { pathname, search, hash } = window.location;
  if (isLocaleNeutral(pathname) || pathLocale(pathname) === locale) return;
  window.history.replaceState(
    window.history.state,
    "",
    withLocale(pathname, locale) + search + hash,
  );
};
