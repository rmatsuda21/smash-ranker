import { useLingui } from "@lingui/react/macro";

import { useToast } from "@/components/Toast";
import { LoginError, startLogin } from "@/utils/auth/oauth";
import { logEvent } from "@/utils/observability/log";

// `startLogin` for a button. A login that cannot start (a browser that
// blocks the site's storage, which the login needs to recognise its own
// callback) is told to the user, not thrown out of the click handler.
export const useStartLogin = () => {
  const { t } = useLingui();
  const { showToast } = useToast();

  return (returnTo?: string) => {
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
