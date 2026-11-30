import type { CSSProperties } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { RecapAvatar } from "@/components/recap/RecapAvatar";
import type { Recap } from "@/types/recap/Recap";
import { formatScore, monthName } from "@/utils/recap/recapText";
import { computeRivalStats } from "@/utils/recap/rivalStats";

import { RivalOthers, RivalTag } from "./rivalParts";
import styles from "../../recap.module.scss";

// The chart is drawn in these units; its box has the same proportions, so
// nothing in it is stretched.
const CHART_W = 100;
const CHART_H = 62;
const PAD_X = 7;
// How far from the middle line the biggest lead may reach.
const REACH = 22;
// Sets on the chart; a longer history shows its latest ones.
const MAX_SETS = 16;
// More sets than this and the scores no longer fit beside their points.
const MAX_LABELLED = 10;
// How long the line takes to cross the chart, in seconds.
const DRAW_SECONDS = 1.8;
const DRAW_START = 1;

// The rivalry as a running lead, the way tennis head-to-heads are charted:
// one point per set, up when the player won it and down when the rival did,
// so the page reads as who was ahead and when it turned.
export const RivalMomentum = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const { player } = recap;
  const rival = recap.rival!;
  const tag = rival.tag;
  const stats = computeRivalStats(recap.rivalSets);
  const total = recap.rivalSets.length;
  const shown = recap.rivalSets.slice(-MAX_SETS);
  const skipped = total - shown.length;
  // Where the line starts: level, or the lead from the sets not shown.
  const start = skipped > 0 ? stats.leads[skipped - 1] : 0;
  const leads = stats.leads.slice(skipped);
  const reach = Math.max(1, Math.abs(start), ...leads.map(Math.abs));
  const unit = Math.min(9, REACH / reach);
  const step = (CHART_W - PAD_X * 2) / shown.length;
  const x = (index: number) => PAD_X + step * (index + 1);
  const y = (lead: number) => CHART_H / 2 - lead * unit;
  const points = [
    `${PAD_X},${y(start)}`,
    ...leads.map((lead, index) => `${x(index)},${y(lead)}`),
  ].join(" ");
  const labelled = shown.length <= MAX_LABELLED;

  const final = stats.leads[total - 1] ?? 0;
  const margin = Math.abs(final);
  // The month under the first set of each month.
  const months = shown.map((set, index) => {
    const month = new Date(set.completedAt).getMonth();
    const previous =
      index > 0 ? new Date(shown[index - 1].completedAt).getMonth() : -1;
    return month !== previous ? monthName(month, i18n.locale, "short") : "";
  });

  return (
    <section className={cn(styles.slide, styles.gInk, styles.mo)}>
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Your rival · the player you faced most</Trans>
      </p>

      <div className={styles.moBoard}>
        <div className={styles.moYou}>
          <RivalTag tag={player.tag} max={7} min={4.6} width={37} />
          <RecapAvatar name={player.tag} url={player.avatarUrl} />
          <p className={styles.disp}>{rival.wins}</p>
        </div>
        <div className={styles.moThem}>
          <RivalTag tag={rival.tag} max={7} min={4.6} width={37} />
          <p className={styles.disp}>{rival.losses}</p>
          <RecapAvatar name={rival.tag} url={rival.avatarUrl} />
        </div>
      </div>

      <p
        className={cn(styles.recLabel, styles.rise)}
        style={{ "--i": 6 } as CSSProperties}
      >
        {skipped > 0 ? (
          <Trans>
            Who was ahead, set by set · last {MAX_SETS} of {total}
          </Trans>
        ) : (
          <Trans>Who was ahead, set by set</Trans>
        )}
      </p>
      <div
        className={styles.moChart}
        style={{ "--draw": `${DRAW_SECONDS}s` } as CSSProperties}
      >
        <span className={styles.moUp}>
          <Trans>You ahead</Trans>
        </span>
        <span className={styles.moDown}>
          <Trans>{tag} ahead</Trans>
        </span>
        <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} aria-hidden="true">
          <line
            className={styles.moAxis}
            x1="0"
            x2={CHART_W}
            y1={CHART_H / 2}
            y2={CHART_H / 2}
          />
          <polyline className={styles.moLine} points={points} pathLength={1} />
        </svg>
        {shown.map((set, index) => {
          const delay =
            DRAW_START + ((index + 1) / shown.length) * DRAW_SECONDS;
          return (
            <span
              key={index}
              className={cn(styles.moDot, set.won && styles.moDotWon)}
              style={
                {
                  left: `${x(index)}%`,
                  top: `${(y(leads[index]) / CHART_H) * 100}%`,
                  "--at": `${delay.toFixed(2)}s`,
                } as CSSProperties
              }
            >
              {labelled && <b>{formatScore(set.score)}</b>}
            </span>
          );
        })}
        <div className={styles.moMonths} aria-hidden="true">
          {months.map((month, index) => (
            <span key={index} style={{ left: `${x(index)}%` }}>
              {month}
            </span>
          ))}
        </div>
      </div>

      <p
        className={cn(styles.disp, styles.moVerdict)}
        style={
          { "--at": `${DRAW_START + DRAW_SECONDS + 0.15}s` } as CSSProperties
        }
      >
        {final === 0 ? (
          <Trans>Dead level</Trans>
        ) : final > 0 ? (
          <Trans>You finished {margin} up</Trans>
        ) : (
          <Trans>
            {tag} finished {margin} up
          </Trans>
        )}
      </p>
      <p
        className={cn(styles.recNote, styles.rise)}
        style={{ "--i": 34 } as CSSProperties}
      >
        <Trans>
          Blue points are sets you won, pink ones are {tag}'s. Numbers are the
          game count.
        </Trans>
      </p>

      <div className={styles.grow} />
      <RivalOthers recap={recap} className={styles.othersInk} />
    </section>
  );
};
