import type { CSSProperties } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { RecapAvatar } from "@/components/recap/RecapAvatar";
import { TournamentIcon } from "@/components/recap/TournamentIcon";
import type { Recap, RecapRunSet } from "@/types/recap/Recap";
import { abbreviateRound } from "@/utils/results/abbreviateRound";
import { upsetTier } from "@/utils/results/upsetFactor";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";
import { formatOrdinal } from "@/utils/user/ordinal";

import styles from "../recap.module.scss";

// A long run shows its last sets, with the early rounds as one row.
const MAX_ROWS = 10;
const SHARD_COLORS = ["#fff", "var(--rc-yellow)", "var(--rc-ink)"];
// When the line sets off, and how long it takes from one set to the next,
// in seconds.
const PATH_START = 1.25;
const PATH_STEP = 0.36;
// The rail, in `cqw`: its width and where each lane runs. The SCSS variables
// of the same names must stay equal.
const RAIL_W = 14;
const LANE_X = { w: 4.4, l: 10 } as const;
// A row is this tall in the rail's own drawing units.
const ROW_UNITS = 10;
const SPARKS = 8;
// An upset this big shakes the card as the line gets to it.
const SHAKE_FACTOR = 3;

type Lane = keyof typeof LANE_X;

type Node = {
  lane: Lane;
  won: boolean;
  // Null for the row that stands for the early rounds.
  set: RecapRunSet | null;
};

// Which lane each set is drawn in. start.gg names bracket rounds "Winners …"
// and "Losers …"; a grand final stays in the lane the player arrived from,
// and anything else (pools, "Round 3") counts as the winners lane.
const lanesFor = (sets: RecapRunSet[]): Lane[] => {
  let previous: Lane = "w";
  return sets.map((set) => {
    const round = set.round.trim().toLowerCase();
    const lane: Lane = round.startsWith("losers")
      ? "l"
      : round.startsWith("grand")
        ? previous
        : "w";
    previous = lane;
    return lane;
  });
};

const at = (index: number, offset = 0) =>
  ({
    "--at": `${(PATH_START + index * PATH_STEP + offset).toFixed(2)}s`,
  }) as CSSProperties;

// The line from one set to the next: straight down its lane, or an S across
// to the other one.
const segmentPath = (from: number, to: number) =>
  from === to
    ? `M${from} 0V${ROW_UNITS}`
    : `M${from} 0C${from} ${ROW_UNITS * 0.62} ${to} ${ROW_UNITS * 0.38} ${to} ${ROW_UNITS}`;

const UpsetBadge = ({ factor, index }: { factor: number; index: number }) => (
  <span
    className={cn(styles.ufBadge, styles[`uf_${upsetTier(factor)}`])}
    style={at(index, 0.1)}
  >
    <i>UF</i>
    <b>{factor}</b>
  </span>
);

// A score in three cells of fixed width, each part centred in its own, so
// the dashes and the digits line up down the list whichever digits they are
// (a "1" is narrower than the rest).
const Score = ({ mine, theirs }: { mine?: number; theirs?: number }) => (
  <span className={styles.runScore}>
    <i>{mine ?? ""}</i>
    <i>–</i>
    <i>{theirs ?? ""}</i>
  </span>
);

export const BestRunSlide = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const run = recap.bestRun!;
  const ordinal = formatOrdinal(run.placement, i18n.locale);
  const number = String(run.placement);
  const name = run.name;
  const entrants = run.entrants;
  const seed = run.seed ? formatOrdinal(run.seed, i18n.locale) : null;

  const early: RecapRunSet[] =
    run.sets.length > MAX_ROWS ? run.sets.slice(0, 1 - MAX_ROWS) : [];
  const earlyCount = early.length;
  const earlyWins = early.filter((set) => set.won).length;
  const lanes = lanesFor(run.sets);
  const nodes: Node[] = [
    ...(earlyCount
      ? [{ lane: "w" as Lane, won: earlyWins * 2 >= earlyCount, set: null }]
      : []),
    ...run.sets.slice(earlyCount).map((set, index) => ({
      lane: lanes[earlyCount + index],
      won: set.won,
      set,
    })),
  ];
  const count = nodes.length;
  const last = nodes[count - 1];
  const topFactor = Math.max(0, ...nodes.map((n) => n.set?.upsetFactor ?? 0));
  // The card shakes once, for the biggest upset of the run.
  const shakeIndex =
    topFactor >= SHAKE_FACTOR
      ? nodes.findIndex((n) => n.set?.upsetFactor === topFactor)
      : -1;
  const champion = run.placement === 1 && last?.won;
  // The run in two numbers, over the card: sets and games won and lost.
  const setWins = run.sets.filter((set) => set.won).length;
  const setLosses = run.sets.length - setWins;
  const gameWins = run.sets.reduce(
    (sum, set) => sum + (set.score?.mine ?? 0),
    0,
  );
  const gameLosses = run.sets.reduce(
    (sum, set) => sum + (set.score?.theirs ?? 0),
    0,
  );
  const when = new Date(run.startAt).toLocaleDateString(i18n.locale, {
    month: "short",
    day: "numeric",
  });
  // The year's finishes as a ladder: each rung a bar as long as its share of
  // the tournaments entered, on top of a length every label fits in.
  const tournaments = recap.tournaments;
  const rungWidth = (value: number) =>
    `${46 + 54 * Math.min(1, value / Math.max(1, tournaments))}%`;
  const rowTop = (index: number) => `${(index / count) * 100}%`;
  const rowMiddle = (index: number) => `${((index + 0.5) / count) * 100}%`;
  const rowHeight = `${100 / count}%`;

  return (
    <section
      className={cn(styles.slide, styles.gPink, styles.best, styles.shake)}
    >
      <div className={styles.shards} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <i
            key={i}
            style={
              {
                "--a": `${i * 22.5}deg`,
                "--r": 46 + (i % 3) * 14,
                "--c": SHARD_COLORS[i % 3],
              } as CSSProperties
            }
          />
        ))}
      </div>
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Best run</Trans>
      </p>
      <div className={styles.bestTop}>
        <p className={cn(styles.disp, styles.place)}>
          {number}
          <sup>{ordinal.slice(number.length)}</sup>
        </p>
        <p
          className={cn(styles.where, styles.rise)}
          style={{ "--i": 9 } as CSSProperties}
        >
          {/* A long tournament name is cut at three lines, so the line
              under it always shows. */}
          <TournamentIcon label={name} url={run.iconUrl} />
          <span className={styles.whereName}>{name}</span>
          {seed ? (
            <Trans>
              of {entrants} · seeded {seed}
            </Trans>
          ) : (
            <Trans>of {entrants}</Trans>
          )}
          <span className={styles.whereWhen}>
            {run.city ? `${when} · ${run.city}` : when}
          </span>
        </p>
      </div>

      {count > 0 && (
        <div
          className={cn(styles.runCard, shakeIndex >= 0 && styles.runShake)}
          style={
            {
              "--n": count,
              ...(shakeIndex >= 0 ? at(shakeIndex) : {}),
            } as CSSProperties
          }
        >
          <div className={styles.runLanes} aria-hidden="true">
            <span style={{ left: `${LANE_X.w}cqw` }}>W</span>
            <span style={{ left: `${LANE_X.l}cqw` }}>L</span>
            <em>
              <Trans>
                Sets {setWins}–{setLosses} · Games {gameWins}–{gameLosses}
              </Trans>
            </em>
          </div>
          <div className={styles.runPath}>
            {/* The line, one piece per step, each wiped in from the top as
                the run gets to it. */}
            <div className={styles.runRail} aria-hidden="true">
              <div
                className={cn(
                  styles.runSeg,
                  nodes[0].lane === "l" && styles.runSegL,
                )}
                style={{
                  top: 0,
                  height: `${50 / count}%`,
                  ...at(0, -PATH_STEP / 2),
                }}
              >
                <svg
                  viewBox={`0 0 ${RAIL_W} ${ROW_UNITS}`}
                  preserveAspectRatio="none"
                >
                  <path
                    d={segmentPath(
                      LANE_X[nodes[0].lane],
                      LANE_X[nodes[0].lane],
                    )}
                  />
                </svg>
              </div>
              {nodes.slice(1).map((node, index) => (
                <div
                  key={index}
                  className={cn(
                    styles.runSeg,
                    node.lane === "l" && styles.runSegL,
                  )}
                  style={{
                    top: rowMiddle(index),
                    height: rowHeight,
                    ...at(index),
                  }}
                >
                  <svg
                    viewBox={`0 0 ${RAIL_W} ${ROW_UNITS}`}
                    preserveAspectRatio="none"
                  >
                    <path
                      d={segmentPath(
                        LANE_X[nodes[index].lane],
                        LANE_X[node.lane],
                      )}
                    />
                  </svg>
                </div>
              ))}
              {/* A run that ends on a loss is capped: the player went out
                  here. */}
              {!last.won && (
                <i
                  className={styles.runCap}
                  style={{
                    left: `${LANE_X[last.lane]}cqw`,
                    top: rowMiddle(count - 1),
                    height: `${42 / count}%`,
                    ...at(count - 1, 0.1),
                  }}
                />
              )}
              {nodes.map((node, index) => {
                const factor = node.set?.upsetFactor ?? 0;
                const lit = factor > 0 || (champion && index === count - 1);
                return (
                  <span
                    key={index}
                    className={cn(
                      styles.runNode,
                      !node.won && styles.runNodeLoss,
                      lit && styles.runNodeLit,
                    )}
                    style={{
                      left: `${LANE_X[node.lane]}cqw`,
                      top: rowMiddle(index),
                      ...at(index),
                    }}
                  >
                    {node.set?.characterId && (
                      <img
                        src={getCharImgUrl({
                          characterId: node.set.characterId,
                          type: "stock",
                        })}
                        alt=""
                      />
                    )}
                    {lit &&
                      Array.from({ length: SPARKS }, (_, i) => (
                        <i
                          key={i}
                          style={
                            {
                              "--a": `${(i * 360) / SPARKS + 20}deg`,
                            } as CSSProperties
                          }
                        />
                      ))}
                  </span>
                );
              })}
            </div>

            {nodes.map((node, index) => {
              const set = node.set;
              const factor = set?.upsetFactor ?? 0;
              return (
                <div
                  key={index}
                  className={cn(
                    styles.runRow,
                    !node.won && styles.runRowLoss,
                    factor > 0 && styles.runRowUpset,
                    factor > 0 && styles[`runRow_${upsetTier(factor)}`],
                  )}
                  style={{
                    top: rowTop(index),
                    height: rowHeight,
                    ...at(index),
                  }}
                >
                  {set ? (
                    <>
                      <span className={styles.runRound}>
                        {abbreviateRound(set.round) || "—"}
                      </span>
                      <span className={styles.runWho}>
                        <RecapAvatar name={set.opponent} url={set.avatarUrl} />
                        <b>{set.opponent}</b>
                      </span>
                      {factor > 0 && (
                        <UpsetBadge factor={factor} index={index} />
                      )}
                      <Score
                        mine={set.score?.mine}
                        theirs={set.score?.theirs}
                      />
                    </>
                  ) : (
                    <>
                      <span className={styles.runRound}>…</span>
                      <span className={styles.runWho}>
                        <b>
                          <Trans>{earlyCount} earlier sets</Trans>
                        </b>
                      </span>
                      <Score mine={earlyWins} theirs={earlyCount - earlyWins} />
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {shakeIndex >= 0 && (
            <div className={styles.runFlash} style={at(shakeIndex)} />
          )}
        </div>
      )}

      <div className={styles.grow} />
      {/* The year's finishes, as a ladder that narrows to the wins. */}
      <div className={styles.ladder}>
        <div
          className={styles.rungAll}
          style={{ "--w": "100%", "--i": 0 } as CSSProperties}
        >
          <span>
            <Trans>tournaments entered</Trans>
          </span>
          <b className={styles.disp}>{tournaments}</b>
        </div>
        <div
          className={styles.rungTop8}
          style={{ "--w": rungWidth(recap.top8), "--i": 1 } as CSSProperties}
        >
          <span>
            <Trans>top 8</Trans>
          </span>
          <b className={styles.disp}>{recap.top8}</b>
        </div>
        <div
          className={styles.rungTop3}
          style={{ "--w": rungWidth(recap.top3), "--i": 2 } as CSSProperties}
        >
          <span>
            <Trans>top 3</Trans>
          </span>
          <b className={styles.disp}>{recap.top3}</b>
        </div>
        <div
          className={styles.rungWon}
          style={
            { "--w": rungWidth(recap.bracketWins), "--i": 3 } as CSSProperties
          }
        >
          <span>
            <Trans>brackets won</Trans>
          </span>
          <b className={styles.disp}>{recap.bracketWins}</b>
        </div>
      </div>
    </section>
  );
};
