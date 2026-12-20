import { useId } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { FaArrowUpRightFromSquare, FaLink } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { ConfirmableButton } from "@/components/shared/ConfirmableButton/ConfirmableButton";
import { Modal } from "@/components/shared/Modal/Modal";
import { useStartLogin } from "@/hooks/useStartLogin";
import { useLoginNoticeStore } from "@/store/loginNoticeStore";
import { externalBrowserUrl } from "@/utils/inAppBrowser";
import { logEvent } from "@/utils/observability/log";

import styles from "./LoginBrowserNotice.module.scss";

// Shown in place of a login started in an app's built-in browser (X,
// Instagram, ...): the page's link, to open in the phone's default browser,
// where a start.gg login comes back to. Logging in here stays possible.
// Mounted once, by `Layout`; opened by `useStartLogin`.
export const LoginBrowserNotice = () => {
  const { t } = useLingui();
  const titleId = useId();
  const notice = useLoginNoticeStore((s) => s.notice);
  const close = useLoginNoticeStore((s) => s.close);
  const startLogin = useStartLogin();

  // Read when the notice opens, never while rendering the closed one.
  const url = notice ? window.location.href : "";
  const openUrl = notice ? externalBrowserUrl(url, notice.browser) : null;
  const app = notice?.browser.app;
  const pick = (choice: "copy" | "open" | "here") =>
    logEvent("login_notice_pick", {
      choice,
      in_app_browser: app ?? "other",
    });

  return (
    <Modal isOpen={notice !== null} onClose={close} aria-labelledby={titleId}>
      <div className={styles.notice}>
        <h3 id={titleId} className={styles.title}>
          <Trans>Log in from your browser</Trans>
        </h3>
        <p className={styles.text}>
          {app ? (
            <Trans>
              This page is open inside {app}. start.gg often finishes a login in
              your phone's default browser, so a login started here may not
              stick.
            </Trans>
          ) : (
            <Trans>
              This page is open inside another app. start.gg often finishes a
              login in your phone's default browser, so a login started here may
              not stick.
            </Trans>
          )}
        </p>
        <p className={styles.text}>
          <Trans>
            Open this page in your default browser and log in there: use the
            app's menu, or copy the link.
          </Trans>
        </p>
        <input
          className={styles.url}
          readOnly
          value={url}
          aria-label={t`Link to this page`}
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className={styles.actions}>
          {openUrl && (
            <a
              className={styles.open}
              href={openUrl}
              onClick={() => pick("open")}
            >
              <FaArrowUpRightFromSquare aria-hidden="true" />
              <Trans>Open in browser</Trans>
            </a>
          )}
          <ConfirmableButton
            variant={openUrl ? "outline" : "solid"}
            icon={<FaLink />}
            label={<Trans>Copy link</Trans>}
            confirmLabel={<Trans>Copied!</Trans>}
            failLabel={<Trans>Couldn't copy</Trans>}
            ariaLabel={t`Copy link`}
            onAction={async () => {
              pick("copy");
              await navigator.clipboard.writeText(url);
            }}
          />
          <Button
            variant="ghost"
            onClick={() => {
              pick("here");
              const returnTo = notice?.returnTo;
              close();
              startLogin(returnTo, { here: true });
            }}
          >
            <Trans>Log in here anyway</Trans>
          </Button>
        </div>
      </div>
    </Modal>
  );
};
