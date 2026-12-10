import cn from "classnames";
import { Trans } from "@lingui/react/macro";

import { useStudioStore } from "@/store/studioStore";

import styles from "./PartsList.module.scss";

/** The layout step's list: one row per player slot. */
export const SlotList = () => {
  const design = useStudioStore((s) => s.design);
  const slot = useStudioStore((s) => s.slot);
  const setSlot = useStudioStore((s) => s.setSlot);

  return (
    <div className={styles.list}>
      <section className={styles.layer}>
        <header className={styles.layerHeader}>
          <h3 className={styles.layerTitle}>
            <Trans>Slots</Trans>
          </h3>
        </header>
        <ul className={styles.rows}>
          {design.players.map((player, index) => {
            const scale = player.scale ?? design.basePlayer.scale;
            return (
              <li
                key={index}
                className={cn(styles.row, {
                  [styles.selected]: slot === index,
                })}
                style={{ paddingLeft: 8 }}
              >
                <button
                  type="button"
                  className={styles.pick}
                  aria-pressed={slot === index}
                  onClick={() => setSlot(index)}
                >
                  <span className={styles.name}>
                    <Trans>Slot {index + 1}</Trans>
                  </span>
                  <span className={styles.tag}>
                    {Math.round(scale.x * 100)}%
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className={styles.empty}>
          <Trans>
            Drag a slot to move it, pull a corner to resize it. Slot 1 is the
            winner.
          </Trans>
        </p>
      </section>
    </div>
  );
};
