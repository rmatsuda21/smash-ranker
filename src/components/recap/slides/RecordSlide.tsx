import type { CSSProperties, ReactNode } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { CountUp } from "@/components/recap/CountUp";
import type { Recap, RecapRecord } from "@/types/recap/Recap";
import { fitSize, monthName } from "@/utils/recap/recapText";

import styles from "../recap.module.scss";

// The year's sets as a block of ticks about a quarter as tall as it is wide,
// whatever the count: the columns grow with the square root of the sets.
const MIN_COLUMNS = 18;
const mosaicColumns = (sets: number) =>
  Math.max(MIN_COLUMNS, Math.ceil(2 * Math.sqrt(sets)));

const played = (record: RecapRecord) => record.wins + record.losses;

export const RecordSlide = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const isJa = i18n.locale.startsWith("ja");
  const { bestMonth, deciders, year, winStreak, winStreakStart } = recap;
  const bestName = bestMonth ? monthName(bestMonth.month, i18n.locale) : "";
  const bestWins = bestMonth?.wins ?? 0;
  const bestLosses = bestMonth?.losses ?? 0;
  const sets = recap.setResults.length;
  // The count sits beside the percentage, in the room that leaves: a year
  // of thousands of sets is set smaller.
  const percentWidth = (String(recap.winPercent).length * 0.52 + 0.3) * 34;
  const scoreSize = fitSize(
    `${recap.wins.toLocaleString("en-US")}W–${recap.losses.toLocaleString("en-US")}L`,
    11,
    88 - percentWidth - 4,
  );

  // Up to three splits of the record, the most telling first.
  const splits: { record: RecapRecord; label: ReactNode }[] = [
    {
      record: recap.vsHigherSeeds,
      label: <Trans>against players seeded above you</Trans>,
    },
    {
      record: recap.vsLowerSeeds,
      label: <Trans>against players seeded below you</Trans>,
    },
    {
      record: deciders,
      label: <Trans>when the set went to the last game</Trans>,
    },
    { record: recap.gameRecord, label: <Trans>games won and lost</Trans> },
  ]
    .filter((split) => played(split.record) > 0)
    .slice(0, 3);

  return (
    <section className={cn(styles.slide, styles.gInk)}>
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Your set record</Trans>
      </p>
      <div className={styles.recTop}>
        <p className={cn(styles.disp, styles.recPct)}>
          <CountUp value={recap.winPercent} delay={300} duration={1400} hot />
          <small>%</small>
        </p>
        <div className={styles.rise} style={{ "--i": 3 } as CSSProperties}>
          <p className={styles.recPctLabel}>
            <Trans>
              of your sets,
              <br />
              won.
            </Trans>
          </p>
          <p
            className={cn(styles.disp, styles.score)}
            style={{ "--fs": `${scoreSize}cqw` } as CSSProperties}
          >
            <span className={styles.scoreWin}>
              <CountUp value={recap.wins} />
            </span>
            <small className={styles.scoreWin}>
              <Trans context="recap" comment="Wins, one letter after a number">
                W
              </Trans>
            </small>
            <span className={styles.scoreDash}>–</span>
            <span>
              <CountUp value={recap.losses} />
            </span>
            <small>
              <Trans
                context="recap"
                comment="Losses, one letter after a number"
              >
                L
              </Trans>
            </small>
          </p>
        </div>
      </div>
      <div className={styles.tug}>
        <b style={{ width: `${recap.winPercent}%` }} />
      </div>

      <p
        className={cn(styles.recLabel, styles.rise)}
        style={{ "--i": 8 } as CSSProperties}
      >
        <Trans>Every set of {year}, in the order you played them</Trans>
      </p>
      <div
        className={styles.mosaic}
        style={{ "--cols": mosaicColumns(sets) } as CSSProperties}
        aria-hidden="true"
      >
        {recap.setResults.map((won, index) => (
          <i
            key={index}
            className={cn(
              won && styles.tickWin,
              index >= winStreakStart &&
                index < winStreakStart + winStreak &&
                styles.tickRun,
            )}
            style={{ "--d": (index / sets).toFixed(3) } as CSSProperties}
          />
        ))}
      </div>
      {winStreak > 1 && (
        <p
          className={cn(styles.recNote, styles.rise)}
          style={{ "--i": 26 } as CSSProperties}
        >
          <Trans>
            Yellow is your best streak: <b>{winStreak} sets won in a row.</b>
          </Trans>
        </p>
      )}

      <p
        className={cn(styles.recLabel, styles.rise)}
        style={{ "--i": 12 } as CSSProperties}
      >
        <Trans>Win rate by month</Trans>
      </p>
      <div className={styles.months} aria-hidden="true">
        {recap.monthRates.map((monthRate, index) => (
          <i
            key={index}
            className={cn(
              index === bestMonth?.month && styles.monthTop,
              monthRate === null && styles.monthNone,
            )}
            style={
              { "--w": index, "--h": `${monthRate ?? 0}%` } as CSSProperties
            }
          >
            {monthRate !== null && <em>{monthRate}</em>}
          </i>
        ))}
      </div>
      <div className={styles.mlab} aria-hidden="true">
        {recap.monthRates.map((_, index) => (
          <span key={index}>
            {isJa ? index + 1 : monthName(index, "en", "short")[0]}
          </span>
        ))}
      </div>
      {bestMonth && (
        <p
          className={cn(styles.recNote, styles.rise)}
          style={{ "--i": 28 } as CSSProperties}
        >
          <Trans>
            <b>{bestName} was your month:</b> {bestWins}–{bestLosses}.
          </Trans>
        </p>
      )}

      <div className={styles.grow} />
      <div
        className={styles.tiles}
        style={{ "--n": splits.length } as CSSProperties}
      >
        {splits.map(({ record, label }, index) => {
          const text = `${record.wins}–${record.losses}`;
          const share = Math.round((record.wins / played(record)) * 100);
          return (
            <div
              key={index}
              className={cn(styles.tile, styles.rise)}
              style={{ "--i": 30 + index } as CSSProperties}
            >
              <p
                className={styles.disp}
                style={
                  {
                    "--fs": `${fitSize(text, 11, 66 / splits.length)}cqw`,
                  } as CSSProperties
                }
              >
                {text}
              </p>
              <div className={styles.tileBar}>
                <b style={{ width: `${share}%` }} />
              </div>
              <p>{label}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
