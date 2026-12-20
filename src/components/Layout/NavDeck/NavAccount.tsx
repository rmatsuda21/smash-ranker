import { Link, useLocation } from "wouter";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  FaArrowRight,
  FaRightFromBracket,
  FaRightToBracket,
} from "react-icons/fa6";

import { useToast } from "@/components/Toast";
import { UserAvatar } from "@/components/user/UserAvatar/UserAvatar";
import { useStartLogin } from "@/hooks/useStartLogin";
import { useAuthUser } from "@/store/authStore";
import { isLoginAvailable } from "@/utils/auth/oauth";
import { logout } from "@/utils/auth/session";
import { canShowLogin } from "@/utils/home/canShowLogin";
import { logEvent } from "@/utils/observability/log";

import styles from "./NavDeck.module.scss";

// The menu's account row. Logged out, the start.gg login, which comes back
// to the page the menu was opened on. Logged in, the player as the link to
// their profile, with the log out beside it.
export const NavAccount = ({ onNavigate }: { onNavigate: () => void }) => {
  const { t } = useLingui();
  const [location] = useLocation();
  const user = useAuthUser();
  const startLogin = useStartLogin();
  const { showToast } = useToast();

  if (!user) {
    if (!canShowLogin()) return null;

    return (
      <button
        type="button"
        className={styles.login}
        onClick={() => {
          // A dev build shows the button where nobody can log in.
          if (!isLoginAvailable()) return;
          logEvent("user_login_start", { source: "menu" });
          onNavigate();
          startLogin(window.location.pathname + window.location.search);
        }}
      >
        <span className={styles.loginMark}>
          <FaRightToBracket aria-hidden="true" />
        </span>
        <span className={styles.accountText}>
          <span className={styles.accountName}>
            <Trans>Log in with start.gg</Trans>
          </span>
          <span className={styles.accountNote}>
            <Trans>Jump straight to graphics for your own tournaments</Trans>
          </span>
        </span>
        <FaArrowRight className={styles.loginArrow} aria-hidden="true" />
      </button>
    );
  }

  const logOut = () => {
    logEvent("user_logout", { source: "menu" });
    void logout();
    onNavigate();
    showToast(t`Logged out`, { variant: "success" });
  };

  return (
    <div className={styles.account} role="group" aria-label={t`Account`}>
      <Link
        href="/me"
        className={styles.profile}
        aria-current={location === "/me" ? "page" : undefined}
        onClick={onNavigate}
      >
        <UserAvatar user={user} size={36} className={styles.avatar} />
        <span className={styles.accountText}>
          <span className={styles.accountName}>
            {user.prefix && (
              <span className={styles.prefix}>{user.prefix} </span>
            )}
            {user.gamerTag}
          </span>
          <span className={styles.accountNote}>
            <Trans>Your profile</Trans>
          </span>
        </span>
      </Link>
      <button type="button" className={styles.logout} onClick={logOut}>
        <FaRightFromBracket aria-hidden="true" />
        <Trans>Log out</Trans>
      </button>
    </div>
  );
};
