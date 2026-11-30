import type { CSSProperties } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { RecapAvatar } from "@/components/recap/RecapAvatar";
import type { Recap } from "@/types/recap/Recap";
import { formatScore, monthName } from "@/utils/recap/recapText";
import { abbreviateRound } from "@/utils/results/abbreviateRound";

import { RivalOthers, RivalTag, RivalVerdict } from "./rivalParts";
import styles from "../../recap.module.scss";

// Bouts listed on the card; a longer history shows its latest ones.
const MAX_BOUTS = 7;

// The rivalry as an old boxing bill: the two names stacked in block
// letters, the count in a band between them, then every set as a line of
// the fight card, and the result stamped across it.
export const RivalFightCard = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const { player, year } = recap;
  const rival = recap.rival!;
  const total = recap.rivalSets.length;
  const bouts = recap.rivalSets.slice(-MAX_BOUTS);
  const skipped = total - bouts.length;
  const wins = rival.wins;
  const losses = rival.losses;

  return (
    <section className={cn(styles.slide, styles.fc)}>
      <div className={styles.fcSheet}>
        <p className={cn(styles.fcTop, styles.rise)}>
          <span>★</span>
          <Trans>The {year} rivalry · the player you faced most</Trans>
          <span>★</span>
        </p>

        <div className={cn(styles.fcName, styles.fcYou)}>
          <RivalTag tag={player.tag} max={24} min={9} width={62} />
          <RecapAvatar name={player.tag} url={player.avatarUrl} />
        </div>
        <div className={styles.fcBand}>
          <span className={styles.disp}>{wins}</span>
          <b className={styles.disp}>VS</b>
          <span className={styles.disp}>{losses}</span>
        </div>
        <div className={cn(styles.fcName, styles.fcThem)}>
          <RecapAvatar name={rival.tag} url={rival.avatarUrl} />
          <RivalTag tag={rival.tag} max={24} min={9} width={62} />
        </div>

        <p
          className={cn(styles.fcRule, styles.rise)}
          style={{ "--i": 12 } as CSSProperties}
        >
          {skipped > 0 ? (
            <Trans>
              The card · last {MAX_BOUTS} of {total} sets
            </Trans>
          ) : (
            <Trans>The card · all {total} sets</Trans>
          )}
        </p>
        <div className={styles.fcBouts}>
          {bouts.map((set, index) => (
            <div
              key={index}
              className={cn(styles.fcBout, set.won && styles.fcBoutWon)}
              style={{ "--w": index } as CSSProperties}
            >
              <span className={styles.fcNo}>{skipped + index + 1}</span>
              <span className={styles.fcWhere}>
                <b>{set.tournament}</b>
                <small>
                  {monthName(
                    new Date(set.completedAt).getMonth(),
                    i18n.locale,
                    "short",
                  )}
                  {set.round && ` · ${abbreviateRound(set.round)}`}
                </small>
              </span>
              <i />
              <span className={styles.fcResult}>
                {set.won ? (
                  <Trans
                    context="recap"
                    comment="Wins, one letter after a number"
                  >
                    W
                  </Trans>
                ) : (
                  <Trans
                    context="recap"
                    comment="Losses, one letter after a number"
                  >
                    L
                  </Trans>
                )}{" "}
                {formatScore(set.score)}
              </span>
            </div>
          ))}
        </div>

        <p
          className={cn(
            styles.disp,
            styles.fcStamp,
            wins < losses && styles.fcStampThem,
          )}
        >
          <RivalVerdict recap={recap} />
        </p>
      </div>

      <div className={styles.grow} />
      <RivalOthers recap={recap} className={styles.othersInk} />
    </section>
  );
};
