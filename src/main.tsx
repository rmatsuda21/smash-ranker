import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { inject } from "@vercel/analytics";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";

import "@/theme.css";
import "@/reset.css";
import "@/index.css";

import { registerServiceWorker } from "@/utils/waitForServiceWorker";
import { loadCatalog } from "@/i18n";
import { startLocale } from "@/utils/locale/localeChoice";
import { stripLocale } from "@/utils/locale/localePath";
import { canTakeOver } from "@/utils/prerender/takeOver";
import { PREF_KEYS } from "@/consts/prefKeys";
import { getPref } from "@/utils/prefs";
import { applyTheme } from "@/utils/theme";
import {
  initSentry,
  reactErrorHandler,
  setSentryAccount,
} from "@/utils/observability/sentry";
import {
  initAnalytics,
  isAnalyticsLoading,
  loadAnalytics,
} from "@/utils/observability/analytics";
import { logError, logWarning } from "@/utils/observability/log";
import { isChunkLoadError, reloadForStaleChunk } from "@/utils/staleChunk";
import { startEarlyFlagsRequest } from "@/utils/flags/flagsRequest";
import { tolerateTranslatedDom } from "@/utils/translatedDom";
import { useAuthStore } from "@/store/authStore";
import App from "@/App";

initSentry();
initAnalytics();
// Error reports name the logged-in start.gg account, from the first one on.
setSentryAccount(useAuthStore.getState().user?.slug ?? null);
useAuthStore.subscribe((state, previous) => {
  if (state.user?.slug !== previous.user?.slug) {
    setSentryAccount(state.user?.slug ?? null);
  }
});
tolerateTranslatedDom();

// The flags are asked for now, alongside the text catalog and the service
// worker, so a page behind a flag rarely has anything left to wait for.
startEarlyFlagsRequest(useAuthStore.getState().accessToken);

// A chunk that is gone after a deploy: reload once to get the new build. The
// event is not cancelled: Vite would then resolve the import with nothing,
// and its caller would fail on `undefined` in place of a chunk error that
// everything downstream (the error boundary, startup, Sentry) knows to skip.
// Not while the analytics SDK loads: an ad blocker refusing it is no reason to
// reload, and a page chunk that fails meanwhile is caught by the boundary.
window.addEventListener("vite:preloadError", () => {
  if (isAnalyticsLoading()) return;
  reloadForStaleChunk();
});

// Shown when the app cannot start at all, before React or the translations
// are in, so it is plain HTML in both languages.
const showStartupFailure = () => {
  const root = document.getElementById("root");
  if (!root) return;
  root.innerHTML = `
    <div style="min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font-family:system-ui,sans-serif;color:#e8e8ea;background:#0e0e10">
      <h1 style="font-size:20px;margin:0">Smash Ranker couldn't start<br />スマッシュランカーを起動できませんでした</h1>
      <p style="margin:0;max-width:360px;line-height:1.5;color:#a0a0a8">Check your connection and reload the page.<br />接続を確認して、ページを再読み込みしてください。</p>
      <button id="startup-reload" style="padding:12px 24px;border:none;border-radius:999px;background:#ff3e7f;color:#fff;font:inherit;font-weight:600;cursor:pointer">Reload / 再読み込み</button>
    </div>`;
  document
    .getElementById("startup-reload")
    ?.addEventListener("click", () => window.location.reload());
};

{
  const ASCII_LOGO = String.raw`
███████████████  ███████████████████████
███▀▀▀▀████████  ████████████████▀▀▀▀███
███    ████████  ████████████████    ███
███    ████████  ████████████████    ███
███    ████████  ████████████████    ███
████▄▄ ████████  ████████████████ ▄▄████
 ▀▀████████████  ████████████████████▀▀
     ▀▀████████  ████████████████▀▀
       ████████  ████████████████
       ████████  ████████████████
       ████████  ████████████████
        ▀██████  ██████████████▀
          ▀▀███  ███████████▀▀
             ▀▀  █████████▀
        ▄▄▄▄▄▄▄  █████████▄▄▄▄▄▄▄
       ████████  ████████████████
        ▀▀▀▀▀▀▀  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

       ████████  ████████████████
       ████████  ████████████████
`;
  console.log(
    `%c${ASCII_LOGO}%c\n  Hey, curious dev — nice find!\n`,
    "color:#ff3e7f;font-family:ui-monospace,Menlo,monospace;font-weight:bold;line-height:1;",
    "color:#a0a0a8;font-family:ui-monospace,Menlo,monospace;font-size:12px;",
  );
}

// Theme and accent first, before anything waits on the network: until
// they are set the page shows the dark defaults, which a light-theme
// visitor would see flash while the language catalog loads.
{
  applyTheme(getPref(PREF_KEYS.THEME) === "light" ? "light" : "dark");

  const savedAccent = getPref(PREF_KEYS.ACCENT_COLOR) || "pink";
  document.documentElement.setAttribute("data-accent", savedAccent);
  if (savedAccent === "custom") {
    const customHex = getPref(PREF_KEYS.CUSTOM_ACCENT_COLOR) || "#ff6600";
    document.documentElement.style.setProperty("--accent-base", customHex);
  }
}

(async () => {
  try {
    // The address says which language the page is in (`/ja/...`); a visitor
    // at one in another language than theirs is moved first.
    // The language the HTML was written in, before the app sets its own.
    const pageLanguage = document.documentElement.lang;
    const locale = startLocale();
    try {
      await loadCatalog(locale);
    } catch (error) {
      // A catalog that failed to load: English is better than no app.
      if (locale === "en") throw error;
      await loadCatalog("en");
    }

    await registerServiceWorker();

    inject();
    const root = document.getElementById("root")!;
    const app = (
      <StrictMode>
        <I18nProvider i18n={i18n}>
          <App />
        </I18nProvider>
      </StrictMode>
    );
    const options = {
      onUncaughtError: reactErrorHandler,
      onCaughtError: reactErrorHandler,
      onRecoverableError: reactErrorHandler,
    };
    // A page that was rendered to HTML at build time arrives with its
    // content in `#root`. For the visitor it was rendered for, the app takes
    // those elements over as they are, so nothing on screen is drawn again.
    // For anyone else it renders from nothing, and its first frame replaces
    // the HTML.
    if (canTakeOver(root, locale, pageLanguage)) {
      hydrateRoot(root, app, {
        ...options,
        // The HTML was not what the app renders, and React drew the page
        // again from nothing. Worth knowing: it shows as a flicker.
        onRecoverableError: (error) => {
          logWarning("prerendered page did not match", {
            area: "prerender",
            path: stripLocale(window.location.pathname),
            error: error instanceof Error ? error.message : String(error),
          });
        },
      });
    } else {
      createRoot(root, options).render(app);
    }

    loadAnalytics();

    // Once the page has settled: a repair of stored images, not something
    // the first paint should wait for.
    setTimeout(() => {
      void import("@/utils/storedSvgs").then(({ sizeStoredSvgs }) =>
        sizeStoredSvgs(),
      );
    }, 3000);
  } catch (error) {
    if (isChunkLoadError(error) && reloadForStaleChunk()) return;
    logError(error, { area: "startup", stage: "bootstrap" });
    showStartupFailure();
  }
})();
