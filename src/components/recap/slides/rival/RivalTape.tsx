import type { CSSProperties, ReactNode } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { CountUp } from "@/components/recap/CountUp";
import { RecapAvatar } from "@/components/recap/RecapAvatar";
import type { Recap, RecapRecord } from "@/types/recap/Recap";
import { formatScore, monthName } from "@/utils/recap/recapText";
import { computeRivalStats } from "@/utils/recap/rivalStats";
import { abbreviateRound } from "@/utils/results/abbreviateRound";

import { RivalOthers, RivalTag, RivalVerdict } from "./rivalParts";
import styles from "../../recap.module.scss";

// The latest sets listed under the tape, at most; a short screen shows fewer.
const MAX_BOUTS = 5;

// "Tale of the tape", as a fight broadcast sets two fighters side by side:
// a corner each, the count between them, then one line per measure with a
// bar growing out from the middle towards whoever has more, and the latest
// sets under it, each with where it was played.
export const RivalTape = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const { player, year } = recap;
  const rival = recap.rival!;
  const stats = computeRivalStats(recap.rivalSets);
  const total = recap.rivalSets.length;
  const bouts = recap.rivalSets.slice(-MAX_BOUTS).reverse();

  const rows: { record: RecapRecord; label: ReactNode }[] = [
    { record: stats.games, label: <Trans>Games won</Trans> },
    { record: stats.sweeps, label: <Trans>Sweeps</Trans> },
    { record: stats.deciders, label: <Trans>Last-game wins</Trans> },
    { record: stats.streaks, label: <Trans>Best streak</Trans> },
  ].filter(({ record }) => record.wins + record.losses > 0);

  return (
    <section className={cn(styles.slide, styles.gInk, styles.tp)}>
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Your rival · the player you faced most</Trans>
      </p>

      <div className={styles.tpHead}>
        <div className={cn(styles.tpSide, styles.tpYou)}>
          <RecapAvatar name={player.tag} url={player.avatarUrl} />
          <RivalTag tag={player.tag} max={9} min={4.6} width={34} />
        </div>
        <p className={cn(styles.disp, styles.tpVs)}>VS</p>
        <div className={cn(styles.tpSide, styles.tpThem)}>
          <RecapAvatar name={rival.tag} url={rival.avatarUrl} />
          <RivalTag tag={rival.tag} max={9} min={4.6} width={34} />
        </div>
      </div>

      <div className={styles.tpScore}>
        <p className={cn(styles.disp, styles.tpNumYou)}>
          <CountUp value={rival.wins} delay={900} duration={700} />
        </p>
        <p className={styles.tpScoreLabel}>
          <b>
            <Trans>Sets won</Trans>
          </b>
          <span>
            <RivalVerdict recap={recap} />
          </span>
        </p>
        <p className={cn(styles.disp, styles.tpNumThem)}>
          <CountUp value={rival.losses} delay={900} duration={700} />
        </p>
      </div>

      <div className={styles.tpRows}>
        {rows.map(({ record, label }, index) => {
          const most = Math.max(record.wins, record.losses, 1);
          return (
            <div
              key={index}
              className={styles.tpRow}
              style={{ "--w": index } as CSSProperties}
            >
              <b className={cn(record.wins > record.losses && styles.tpAhead)}>
                {record.wins}
              </b>
              <div>
                <span>{label}</span>
                <div className={styles.tpBars}>
                  <i style={{ "--s": record.wins / most } as CSSProperties} />
                  <i style={{ "--s": record.losses / most } as CSSProperties} />
                </div>
              </div>
              <b className={cn(record.losses > record.wins && styles.tpAhead)}>
                {record.losses}
              </b>
            </div>
          );
        })}
      </div>

      <p
        className={cn(styles.h2hLabel, styles.rise)}
        style={{ "--i": 22, marginTop: "5cqw" } as CSSProperties}
      >
        {total > bouts.length ? (
          <Trans>
            Latest sets, newest first · {total} in {year}
          </Trans>
        ) : (
          <Trans>Every set in {year}, newest first</Trans>
        )}
      </p>
      {/* As many as the screen has room for: a row that does not fit wraps
          into a column that is out of sight. */}
      <div
        className={styles.tpBouts}
        style={{ "--n": bouts.length } as CSSProperties}
      >
        {bouts.map((set, index) => (
          <div
            key={index}
            className={cn(styles.tpBout, set.won && styles.tpBoutWon)}
            style={{ "--w": index } as CSSProperties}
          >
            {/* The letter and the score each get a cell of their own, so
                every chip is the same width and its two parts line up
                whatever face they are set in (the Japanese letter comes
                from another font). */}
            <b>
              <i>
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
                )}
              </i>
              <em>{formatScore(set.score) || "–"}</em>
            </b>
            <span>{set.tournament}</span>
            <small>
              {monthName(
                new Date(set.completedAt).getMonth(),
                i18n.locale,
                "short",
              )}
              {set.round && ` · ${abbreviateRound(set.round)}`}
            </small>
          </div>
        ))}
      </div>

      <div className={styles.grow} />
      <RivalOthers recap={recap} className={styles.othersInk} />
    </section>
  );
};
