import { useRef, useState } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";

import { PREDICT_TOUR_TARGET } from "@/consts/predict/tour";
import { PREF_KEYS } from "@/consts/prefKeys";
import { useFirstVisitTour } from "@/hooks/useFirstVisitTour";
import { usePredictionStore } from "@/store/predictionStore";
import { startPredictTour } from "@/utils/predict/predictTour";
import { EntrantPoolPanel } from "@/components/predict/EntrantPoolPanel/EntrantPoolPanel";
import { PredictionListPanel } from "@/components/predict/PredictionListPanel/PredictionListPanel";
import { ActionBar } from "@/components/predict/ActionBar/ActionBar";

import styles from "./PredictionWorkspace.module.scss";

type MobileTab = "entrants" | "predictions";

type Props = {
  onGenerate: () => void;
  // The tournament was here before the page opened (restored from storage):
  // someone who has used the tool before, and is not shown its tour.
  returning: boolean;
};

export const PredictionWorkspace = ({ onGenerate, returning }: Props) => {
  const [activeTab, setActiveTab] = useState<MobileTab>("entrants");
  // The walkthrough opens the pane a step is about, and puts back the one
  // that was open.
  const tabRef = useRef(activeTab);
  tabRef.current = activeTab;
  useFirstVisitTour(
    PREF_KEYS.PREDICT_TOUR_SEEN,
    (trigger) =>
      void startPredictTour(trigger, {
        get: () => tabRef.current,
        set: setActiveTab,
      }),
    { returning },
  );
  const predictions = usePredictionStore((s) => s.predictions);
  const predictionCount = usePredictionStore((s) => s.predictionCount);
  const customCount = usePredictionStore((s) => s.customCount);
  const effectiveCount =
    predictionCount === "custom" ? customCount : predictionCount;

  return (
    <div className={styles.root}>
      <div className={styles.tabs}>
        <button
          className={cn(styles.tab, {
            [styles.active]: activeTab === "entrants",
          })}
          onClick={() => setActiveTab("entrants")}
        >
          <Trans>Entrants</Trans>
        </button>
        <button
          className={cn(styles.tab, {
            [styles.active]: activeTab === "predictions",
          })}
          onClick={() => setActiveTab("predictions")}
        >
          <Trans>Predictions</Trans>
          <span className={styles.tabBadge}>
            {predictions.length}/{effectiveCount}
          </span>
        </button>
      </div>

      <div
        data-tour={PREDICT_TOUR_TARGET.POOL}
        className={cn(styles.panel, styles.poolPanel, {
          [styles.hiddenMobile]: activeTab !== "entrants",
        })}
      >
        <EntrantPoolPanel />
      </div>
      <div
        data-tour={PREDICT_TOUR_TARGET.LIST}
        className={cn(styles.panel, styles.listPanel, {
          [styles.hiddenMobile]: activeTab !== "predictions",
        })}
      >
        <div className={styles.listContent}>
          <PredictionListPanel />
          <ActionBar onGenerate={onGenerate} />
        </div>
      </div>
    </div>
  );
};
