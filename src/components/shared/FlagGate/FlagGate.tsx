import type { ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";

import { BracketLoader } from "@/components/shared/BracketLoader/BracketLoader";
import {
  useFeatureFlag,
  useFeatureFlagsLoading,
  type FeatureFlagKey,
} from "@/hooks/useFeatureFlags";
import { NotFoundPage } from "@/pages/notFound";

import styles from "./FlagGate.module.scss";

type Props = { flag: FeatureFlagKey; children: ReactNode };

// A page behind a feature flag. It waits for the flags only here: every
// other page renders at once, and the flags are on their way from the
// moment the app starts (`startEarlyFlagsRequest`). Until the answer comes,
// or the provider stops waiting, the page shows a loader rather than "not
// found"; once it has, a flag that is off is "not found".
export const FlagGate = ({ flag, children }: Props) => {
  const { t } = useLingui();
  const enabled = useFeatureFlag(flag);
  const loading = useFeatureFlagsLoading();

  if (loading) {
    return (
      <div className={styles.waiting} role="status" aria-busy>
        <BracketLoader label={t`Loading`} />
      </div>
    );
  }
  if (!enabled) return <NotFoundPage />;
  return children;
};
