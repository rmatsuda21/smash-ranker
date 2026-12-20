import { useEffect } from "react";
import { useBrowserLocation } from "wouter/use-browser-location";
import { useLingui } from "@lingui/react";

import { loadCatalog } from "@/i18n";
import {
  isLocaleNeutral,
  localeBase,
  pathLocale,
} from "@/utils/locale/localePath";

// The router's base for the address in the bar: "/ja" on a Japanese address,
// "" otherwise. Everything under the router then works in addresses without
// a language (`/ranker`), and its links and navigation keep the visitor's.
//
// It also keeps the loaded language on the address's: going back to a page
// in the other language, or returning from a login that started on one,
// changes the address without anyone picking a language.
export const useLocaleBase = (ssrPath?: string): string => {
  const [pathname] = useBrowserLocation({ ssrPath });
  const { i18n } = useLingui();
  const locale = pathLocale(pathname);
  const neutral = isLocaleNeutral(pathname);

  useEffect(() => {
    if (neutral || i18n.locale === locale) return;
    void loadCatalog(locale).catch(() => {
      // The page stays in the language it has.
    });
  }, [i18n, locale, neutral]);

  return localeBase(pathname);
};
