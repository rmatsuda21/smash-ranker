import { useLingui } from "@lingui/react/macro";

import { useToast } from "@/components/Toast";
import { useLoginNoticeStore } from "@/store/loginNoticeStore";
import { LoginError, startLogin } from "@/utils/auth/oauth";
import { detectInAppBrowser } from "@/utils/inAppBrowser";
import { logEvent } from "@/utils/observability/log";

// `startLogin` for a button. A login that cannot start (a browser that
// blocks the site's storage, which the login needs to recognise its own
// callback) is told to the user, not thrown out of the click handler.
//
// In an app's built-in browser the login is held back for a notice first
// (`LoginBrowserNotice`): start.gg often hands such a login's callback to the
// phone's default browser, which did not start it. `here` is the notice's own
// "log in here anyway".
export const useStartLogin = () => {
  const { t } = useLingui();
  const { showToast } = useToast();

  return (returnTo?: string, { here = false }: { here?: boolean } = {}) => {
    const browser = here ? null : detectInAppBrowser();
    if (browser) {
      logEvent("login_notice_show", { in_app_browser: browser.app ?? "other" });
      useLoginNoticeStore.getState().show({ browser, returnTo });
      return;
    }
    try {
      startLogin(returnTo);
    } catch (error) {
      if (!(error instanceof LoginError)) throw error;
      logEvent("user_login_fail", { reason: error.reason });
      showToast(
        t`Your browser is blocking this site's storage, which logging in needs. Allow cookies and site data for this site, then try again.`,
        { variant: "error" },
      );
    }
  };
};
