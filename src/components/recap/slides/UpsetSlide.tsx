import type { CSSProperties } from "react";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";

import { RecapAvatar } from "@/components/recap/RecapAvatar";
import { TournamentIcon } from "@/components/recap/TournamentIcon";
import type { Recap } from "@/types/recap/Recap";
import { countryName, fitSize, formatScore } from "@/utils/recap/recapText";

import styles from "../recap.module.scss";

// More dots than this stop reading as a count.
const MAX_DOTS = 80;

// A seed in the hundreds or thousands is set smaller, to stay on its card
// and clear of the upset factor badge that sits over the card's corner.
const seedSize = (seed: number) =>
  ({ "--fs": `${fitSize(String(seed), 34, 42)}cqw` }) as CSSProperties;

export const UpsetSlide = ({ recap }: { recap: Recap }) => {
  const { _, i18n } = useLingui();
  const [top, ...rest] = recap.upsets;
  const { player, upsetCount, aboveSeed } = recap;
  const opponent = top.opponent;
  const factor = top.factor;
  const score = formatScore(top.score);
  const place = top.isOnline
    ? _(msg`Online`)
    : [top.city, top.countryCode && countryName(top.countryCode, i18n.locale)]
        .filter(Boolean)
        .join(", ");
  const date = new Intl.DateTimeFormat(i18n.locale, {
    month: "long",
    day: "numeric",
  }).format(new Date(top.playedAt));
  const { beaten, seeded } = aboveSeed;
  const dots = Math.min(seeded, MAX_DOTS);

  // Drawn twice, one copy per half of the cut.
  const theirCard = (
    <>
      <p>
        <RecapAvatar name={top.opponent} url={top.avatarUrl} />
        <span>
          <Trans>{opponent} · seed</Trans>
        </span>
      </p>
      <p className={styles.disp} style={seedSize(top.opponentSeed)}>
        {top.opponentSeed}
      </p>
    </>
  );

  return (
    <section
      className={cn(styles.slide, styles.gGreen, styles.upset, styles.shake)}
    >
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Biggest upset</Trans>
      </p>
      <div className={styles.seeds}>
        <div className={styles.themWrap}>
          <div className={cn(styles.seed, styles.cutA)}>{theirCard}</div>
          <div className={cn(styles.seed, styles.cutB)} aria-hidden="true">
            {theirCard}
          </div>
        </div>
        <i className={styles.slashFx} aria-hidden="true" />
        <div className={cn(styles.seed, styles.seedYou)}>
          <p>
            <RecapAvatar name={player.tag} url={player.avatarUrl} />
            <span>
              <Trans>You · seed</Trans>
            </span>
          </p>
          <p className={styles.disp} style={seedSize(top.seed)}>
            {top.seed}
          </p>
        </div>
        <p className={cn(styles.disp, styles.stamp)}>
          <Trans>Slayed</Trans>
        </p>
        <span className={styles.uf}>
          <Trans>Upset factor {factor}</Trans>
        </span>
      </div>

      {/* Where it happened: the tournament, its place and the day. */}
      <div
        className={cn(styles.upEvent, styles.rise)}
        style={{ "--i": 24 } as CSSProperties}
      >
        <TournamentIcon label={top.tournament} url={top.iconUrl} />
        <div>
          <b>{top.tournament}</b>
          <span>
            {/* The date first: a long place name is what gets cut. */}
            {date}
            {place && " · "}
            {place}
          </span>
        </div>
        {score && <p className={styles.disp}>{score}</p>}
      </div>
      <p
        className={cn(styles.upLine, styles.rise)}
        style={{ "--i": 25 } as CSSProperties}
      >
        <Trans>Nobody had that on their bracket.</Trans>
      </p>
      {rest.length > 0 && (
        <>
          <p
            className={cn(styles.sub, styles.rise)}
            style={{ "--i": 25 } as CSSProperties}
          >
            <Trans>More upsets ({upsetCount} in all)</Trans>
          </p>
          <div className={styles.ups}>
            {rest.slice(0, 3).map((upset, index) => {
              const seed = upset.seed;
              const opponentSeed = upset.opponentSeed;
              return (
                <div
                  key={index}
                  className={styles.up}
                  style={{ "--w": index } as CSSProperties}
                >
                  <RecapAvatar name={upset.opponent} url={upset.avatarUrl} />
                  <div>
                    <b>{upset.opponent}</b>
                    <br />
                    <Trans>
                      seed {seed} beat seed {opponentSeed}
                    </Trans>
                  </div>
                  <span className={styles.upBadge}>UF {upset.factor}</span>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className={styles.grow} />
      {seeded > 0 && (
        <>
          <p className={styles.rise} style={{ "--i": 16 } as CSSProperties}>
            <Trans>
              <b>
                {beaten} of {seeded}
              </b>{" "}
              brackets finished above your seed.
            </Trans>
          </p>
          <div
            className={styles.beat}
            style={{
              gridTemplateColumns: `repeat(${Math.max(19, Math.ceil(dots / 2))}, 1fr)`,
            }}
            aria-hidden="true"
          >
            {Array.from({ length: dots }, (_, i) => (
              <i
                key={i}
                className={cn(i < beaten && styles.beatFull)}
                style={{ "--w": i } as CSSProperties}
              />
            ))}
          </div>
        </>
      )}
      <div
        className={styles.flash}
        style={{ "--at": "1.15s" } as CSSProperties}
      />
    </section>
  );
};
