import { FaRoute } from "react-icons/fa6";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { Button } from "@/components/shared/Button/Button";
import { startRankerTour } from "@/utils/top8/rankerTour";

import styles from "./SettingsPanel.module.scss";

export const TourReplayButton = () => {
  const { _ } = useLingui();

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <FaRoute className={styles.sectionIcon} />
        <h3 className={styles.sectionTitle}>{_(msg`Tour`)}</h3>
      </div>
      <p className={styles.sectionDesc}>
        {_(msg`Walk through the main parts of the Ranker again.`)}
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => void startRankerTour("manual")}
      >
        {_(msg`Replay Tour`)}
      </Button>
    </section>
  );
};
