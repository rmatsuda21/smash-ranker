import { Trans } from "@lingui/react/macro";
import cn from "classnames";
import { FaArrowsUpDownLeftRight, FaBorderAll } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { THUMBNAIL_TOUR_TARGET } from "@/consts/thumbnail/tour";
import { useThumbnailStore } from "@/store/thumbnailStore";
import { isLayoutMoved } from "@/utils/thumbnail/textPlace";

import styles from "./ArrangeBar.module.scss";

type Props = {
  moveText: boolean;
  onMoveText: (on: boolean) => void;
  grid: boolean;
  onGrid: (on: boolean) => void;
  className?: string;
};

// The switches beside the preview: whether texts can be dragged, whether
// the grid shows, and the way back to the template's own layout.
export const ArrangeBar = ({
  moveText,
  onMoveText,
  grid,
  onGrid,
  className,
}: Props) => {
  const moved = useThumbnailStore((s) => isLayoutMoved(s.look));
  const resetLayout = useThumbnailStore((s) => s.resetLayout);

  return (
    <div className={cn(styles.bar, className)}>
      <div
        className={styles.switches}
        data-tour={THUMBNAIL_TOUR_TARGET.ARRANGE}
      >
        <button
          type="button"
          className={styles.switch}
          aria-pressed={moveText}
          onClick={() => onMoveText(!moveText)}
        >
          <FaArrowsUpDownLeftRight />
          <Trans>Move text</Trans>
        </button>
        <button
          type="button"
          className={styles.switch}
          aria-pressed={grid}
          onClick={() => onGrid(!grid)}
        >
          <FaBorderAll />
          <Trans>Grid</Trans>
        </button>
        {moved && (
          <Button variant="ghost" size="sm" onClick={resetLayout}>
            <Trans>Reset positions</Trans>
          </Button>
        )}
      </div>
      <p className={styles.hint}>
        {moveText ? (
          <Trans>
            Drag a text, a character or the logo to move it. It snaps into line;
            hold Alt to place it freely. The arrow keys nudge the text you
            clicked last.
          </Trans>
        ) : (
          <Trans>
            Drag a character or the logo to move it, scroll over it to resize
            it. Click a text to style it.
          </Trans>
        )}
      </p>
    </div>
  );
};
