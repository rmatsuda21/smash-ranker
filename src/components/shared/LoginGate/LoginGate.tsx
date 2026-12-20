import type { ReactNode } from "react";
import { Trans } from "@lingui/react/macro";

import { LoginPrompt } from "@/components/home/LoginPrompt/LoginPrompt";
import { ToolIntro } from "@/components/shared/ToolLanding/ToolLanding";
import { TOOL_LANDINGS, type ToolLandingId } from "@/consts/toolLanding";
import { useAuthUser } from "@/store/authStore";
import { isLoginRequired } from "@/utils/auth/loginGate";

import styles from "./LoginGate.module.scss";

// Read when the login is clicked, not while rendering: the gate is also
// rendered with no browser, for the pages built to HTML.
const currentAddress = () => window.location.pathname + window.location.search;

// Wraps a route. While the site needs a login, someone who is not logged in
// gets the login in the page's place, and the page itself is never loaded.
// They come back to the same address, query included, so a tool link still
// loads its tournament afterwards.
//
// A route with a `tool` shows that tool's landing screen with the login where
// the URL field would be: what the tool makes, its steps and the platforms it
// loads. Search engines are never logged in, so this is the page they read.
// Without one, `page` picks the heading of a plain login screen.
export const LoginGate = ({
  children,
  page = "tool",
  tool,
}: {
  children: ReactNode;
  page?: "tool" | "tournament";
  tool?: ToolLandingId;
}) => {
  const user = useAuthUser();
  if (user || !isLoginRequired()) return children;

  const login = <LoginPrompt returnTo={currentAddress} source="gate" />;

  if (tool) {
    return (
      <div className={styles.landing}>
        <ToolIntro text={TOOL_LANDINGS[tool]}>
          <div className={styles.login}>
            {login}
            <p className={styles.note}>
              <Trans>
                Log in with start.gg to load a tournament. It takes a few
                seconds, and you come straight back to this page.
              </Trans>
            </p>
          </div>
        </ToolIntro>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <h1 className={styles.title}>
        {page === "tournament" ? (
          <Trans>Log in to see this tournament</Trans>
        ) : (
          <Trans>Log in to use this tool</Trans>
        )}
      </h1>
      <p className={styles.text}>
        <Trans>
          Smash Ranker needs a start.gg login for now. It takes a few seconds,
          and you come straight back to this page.
        </Trans>
      </p>
      {login}
    </div>
  );
};
