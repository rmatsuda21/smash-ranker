import { FaPlay } from "react-icons/fa6";
import { Trans } from "@lingui/react/macro";

import { Button } from "@/components/shared/Button/Button";
import { EditorCard } from "@/components/top8/EditorForm/EditorForm";
import { useAnimationStore } from "@/store/animationStore";

import styles from "./AnimationCard.module.scss";

/** The way into the animation preview, where the animation is played and
 *  adjusted. Shown for animated templates only. */
export const AnimationCard = () => {
  const setPreviewing = useAnimationStore((state) => state.setPreviewing);

  return (
    <EditorCard title={<Trans>Animation</Trans>}>
      <p className={styles.hint}>
        <Trans>
          This template moves. Preview it to adjust the speed and loop, then
          export it as a video or GIF.
        </Trans>
      </p>
      <Button
        className={styles.play}
        variant="outline"
        size="sm"
        onClick={() => setPreviewing(true)}
      >
        <FaPlay size={12} />
        <Trans>Preview animation</Trans>
      </Button>
    </EditorCard>
  );
};
