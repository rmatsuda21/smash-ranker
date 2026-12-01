import { useState } from "react";
import { FaCode } from "react-icons/fa6";
import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { Button } from "@/components/shared/Button/Button";
import { ConfirmationModal } from "@/components/shared/ConfirmationModal/ConfirmationModal";
import {
  useFeatureFlags,
  useFeatureFlagsDebug,
  type FeatureFlagKey,
} from "@/hooks/useFeatureFlags";
import { useAuthUser } from "@/store/authStore";
import { getClientId } from "@/utils/observability/clientId";
import { getAppEnvironment } from "@/utils/observability/scrubUrl";
import pkg from "../../../../package.json";

import settingsStyles from "./SettingsPanel.module.scss";
import styles from "./DeveloperSettings.module.scss";

const commitSha = import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA;
const buildInfo = {
  mode: import.meta.env.MODE,
  commit: commitSha ? commitSha.slice(0, 7) : "local",
  version: pkg.version,
};

// Anyone can open this panel, so flag names are kept to builds that are not
// the public site: local ones and preview deployments.
const showFlagNames = getAppEnvironment() !== "production";

export const DeveloperSettings = () => {
  const { _ } = useLingui();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  // The code in the user's start.gg profile address (`user/<discriminator>`):
  // what a feature flag is turned on for someone by.
  const discriminator = useAuthUser()?.slug.replace(/^user\//, "") ?? null;
  const flags = useFeatureFlags();
  const { sources, identified } = useFeatureFlagsDebug();
  const flagKeys = Object.keys(flags) as FeatureFlagKey[];
  const sourceLabel = {
    server: _(msg`server`),
    remembered: _(msg`remembered`),
    default: _(msg`default`),
  };

  const handleConfirm = async () => {
    setResetting(true);
    const { factoryReset } = await import("@/utils/debug/factoryReset");
    await factoryReset();
  };

  return (
    <section className={settingsStyles.section}>
      <div className={settingsStyles.sectionHeader}>
        <FaCode className={settingsStyles.sectionIcon} />
        <h3 className={settingsStyles.sectionTitle}>
          <Trans>Developer</Trans>
        </h3>
      </div>

      <div className={styles.row}>
        <Button
          variant="outline"
          onClick={() => setConfirmOpen(true)}
          loading={resetting}
        >
          <Trans>Reset application state</Trans>
        </Button>
      </div>

      <dl className={styles.buildInfo}>
        <div className={styles.buildRow}>
          <dt>
            <Trans>Mode</Trans>
          </dt>
          <dd>{buildInfo.mode}</dd>
        </div>
        <div className={styles.buildRow}>
          <dt>
            <Trans>Commit</Trans>
          </dt>
          <dd>{buildInfo.commit}</dd>
        </div>
        <div className={styles.buildRow}>
          <dt>
            <Trans>Version</Trans>
          </dt>
          <dd>{buildInfo.version}</dd>
        </div>
        {discriminator && (
          <div className={styles.buildRow}>
            <dt>
              <Trans>start.gg ID</Trans>
            </dt>
            <dd className={styles.copyable}>{discriminator}</dd>
          </div>
        )}
        {/* The anonymous id every Sentry event and PostHog event of this
            browser carries: what to search them by. */}
        <div className={styles.buildRow}>
          <dt>
            <Trans>Client ID</Trans>
          </dt>
          <dd className={styles.copyable}>{getClientId()}</dd>
        </div>
      </dl>

      {/* Each flag's value and where it came from: the server's answer this
          visit, what this browser remembered, or the built-in default. On
          the production site a flag goes by its number in the list, not its
          name: the name says what unreleased feature it is for. */}
      <dl className={styles.buildInfo}>
        {flagKeys.map((key, index) => {
          const number = index + 1;
          return (
            <div key={key} className={styles.buildRow}>
              {showFlagNames ? (
                <dt className={styles.flagKey}>{key}</dt>
              ) : (
                <dt>
                  <Trans>Flag {number}</Trans>
                </dt>
              )}
              <dd>
                <span className={flags[key] ? styles.flagOn : styles.flagOff}>
                  {flags[key] ? <Trans>on</Trans> : <Trans>off</Trans>}
                </span>{" "}
                · {sourceLabel[sources[key]]}
              </dd>
            </div>
          );
        })}
        {/* Only someone logged in is evaluated as themselves: this says
            whether the server accepted their token. */}
        {discriminator && (
          <div className={styles.buildRow}>
            <dt>
              <Trans>Flags for you</Trans>
            </dt>
            <dd>
              {identified === null ? (
                "–"
              ) : identified ? (
                <Trans>yes</Trans>
              ) : (
                <Trans>no, token not accepted</Trans>
              )}
            </dd>
          </div>
        )}
      </dl>

      <ConfirmationModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={_(msg`Reset application state`)}
        description={_(
          msg`This will permanently delete all saved templates, custom fonts, uploaded assets, and design settings. The page will reload.`,
        )}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
};
