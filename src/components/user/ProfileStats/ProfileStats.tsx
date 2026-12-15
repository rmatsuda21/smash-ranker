import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  FaAward,
  FaBolt,
  FaFire,
  FaLocationDot,
  FaMedal,
  FaRepeat,
  FaShieldHalved,
  FaSkull,
  FaTrophy,
  FaUserGroup,
} from "react-icons/fa6";

import type { ProfileData } from "@/hooks/user/useProfileData";
import { useProfileStats } from "@/hooks/user/useProfileStats";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";
import { getCharacterDisplayName } from "@/utils/top8/getCharacterName";
import type { Matchup } from "@/utils/user/careerStats";
import { formatOrdinal } from "@/utils/user/ordinal";

import {
  Bone,
  Num,
  SetTicks,
  SplitBar,
} from "@/components/user/ProfileParts/ProfileParts";
import styles from "./ProfileStats.module.scss";

const RING_RADIUS = 30;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
// Dots in the drawing of the field: one of them is the player.
const FIELD_DOTS = 20;
const TICK_COUNT = 60;

const Section = ({
  title,
  className,
  children,
}: {
  title: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={cn(styles.section, className)}>
    <h2 className={styles.title}>{title}</h2>
    {children}
  </section>
);

// Win rate as a ring that draws itself in.
const WinRing = ({ percent }: { percent: number }) => (
  <span className={styles.ring}>
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <circle className={styles.ringTrack} cx="36" cy="36" r={RING_RADIUS} />
      <circle
        className={styles.ringValue}
        cx="36"
        cy="36"
        r={RING_RADIUS}
        strokeDasharray={RING_LENGTH}
        style={
          {
            "--from": RING_LENGTH,
            "--to": RING_LENGTH * (1 - percent / 100),
          } as React.CSSProperties
        }
      />
    </svg>
    <span className={styles.ringLabel}>
      <Num value={percent} suffix="%" />
    </span>
  </span>
);

// How sets that go to the last game tend to end, in a word.
const DeciderTag = ({ wins, losses }: { wins: number; losses: number }) => {
  const rate = wins / Math.max(1, wins + losses);
  return (
    <span className={styles.tag}>
      {rate >= 0.6 ? (
        <Trans>Clutch</Trans>
      ) : rate <= 0.4 ? (
        <Trans>Heartbreaker</Trans>
      ) : (
        <Trans>Coin flip</Trans>
      )}
    </span>
  );
};

const Face = ({
  icon,
  label,
  matchup,
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
  matchup: Matchup;
}) => (
  <li className={styles.face}>
    <span className={styles.faceIcon}>{icon}</span>
    <span className={styles.faceText}>
      <span className={styles.faceLabel}>{label}</span>
      <span className={styles.faceName}>{matchup.name}</span>
    </span>
    <span className={styles.faceRecord}>
      {matchup.wins}–{matchup.losses}
    </span>
  </li>
);

// The profile page's stats: plain numbers, with their sense of
// fun back. A main with their art, a ring, a trophy shelf, a rival to square
// up to. Still no boxes: sections on hairlines, in the rail on a wide screen
// and under the Stats tab on a phone.
export const ProfileStats = ({ data }: { data: ProfileData }) => {
  const { i18n } = useLingui();
  const { sets, events } = data;
  const { career, setStats, hasEvents, eventsDone, setsDone } =
    useProfileStats(data);
  const ready = hasEvents && events.length > 0;

  const [main, ...others] = setStats.characters;
  const games = setStats.characters.reduce((sum, c) => sum + c.games, 0);
  const share = (count: number) => Math.round((count / games) * 100);
  const name = (id: string) => getCharacterDisplayName(id, i18n.locale);

  const ahead = career.outplacedPercent;
  // Where the player stands in a field of twenty, counted from the front.
  const spot =
    ahead === null
      ? null
      : Math.min(
          FIELD_DOTS - 1,
          Math.round((1 - ahead / 100) * (FIELD_DOTS - 1)),
        );
  const weekdays = [...Array(7).keys()].map((day) =>
    new Intl.DateTimeFormat(i18n.locale, { weekday: "narrow" }).format(
      // 4 Jan 1970 was a Sunday.
      new Date(1970, 0, 4 + day),
    ),
  );
  const weekday =
    career.favoriteWeekday !== null
      ? new Intl.DateTimeFormat(i18n.locale, { weekday: "long" }).format(
          new Date(1970, 0, 4 + career.favoriteWeekday),
        )
      : null;
  const hasFaces =
    setStats.rival || setStats.nemesis || setStats.favoriteOpponent;

  return (
    <div className={styles.stack}>
      {/* The main, with their art leaning out of the panel. */}
      {(!setsDone || main) && (
        <Section
          title={<Trans>Your main</Trans>}
          className={styles.mainSection}
        >
          {setsDone && main ? (
            <>
              <div className={styles.mainPanel}>
                <img
                  className={styles.mainArt}
                  src={getCharImgUrl({ characterId: main.id })}
                  alt=""
                />
                <p className={styles.mainName}>{name(main.id)}</p>
                <p className={styles.mainShare}>
                  <strong>
                    <Num value={share(main.games)} suffix="%" />
                  </strong>{" "}
                  <Trans>of your games</Trans>
                </p>
              </div>
              {others.length > 0 && (
                <ul className={styles.others}>
                  {others.map((character) => (
                    <li key={character.id}>
                      <img
                        src={getCharImgUrl({
                          characterId: character.id,
                          type: "stock",
                        })}
                        alt=""
                      />
                      <span>{name(character.id)}</span>
                      <span className={styles.otherShare}>
                        {share(character.games)}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <Bone w="100%" h="112px" className={styles.mainBone} />
              <p className={styles.othersBone}>
                <Bone w="40%" />
                <Bone w="30%" />
              </p>
            </>
          )}
        </Section>
      )}

      <Section title={<Trans>Recent sets</Trans>}>
        {setsDone ? (
          setStats.winPercent !== null ? (
            <>
              <div className={styles.record}>
                <WinRing percent={setStats.winPercent} />
                <p className={styles.recordText}>
                  <strong>
                    {setStats.wins}–{setStats.losses}
                  </strong>
                  <span>
                    <Trans>over your last {setStats.setCount} sets</Trans>
                  </span>
                </p>
              </div>
              <SetTicks sets={sets} count={TICK_COUNT} />
              <ul className={styles.quips}>
                <li>
                  <FaFire className={styles.flame} aria-hidden="true" />
                  <span>
                    <Trans>
                      <strong>{setStats.longestWinStreak}</strong> wins in a row
                      at your hottest
                    </Trans>
                  </span>
                </li>
                <li>
                  <FaBolt aria-hidden="true" />
                  <span>
                    <Trans>
                      <strong>
                        {setStats.deciders.wins}–{setStats.deciders.losses}
                      </strong>{" "}
                      when it goes to the last game
                    </Trans>{" "}
                    <DeciderTag {...setStats.deciders} />
                  </span>
                </li>
              </ul>
            </>
          ) : (
            <p className={styles.none}>
              <Trans>No sets reported yet.</Trans>
            </p>
          )
        ) : (
          <>
            <div className={styles.record}>
              <Bone w="72px" h="72px" className={styles.round} />
              <p className={styles.recordText}>
                <Bone w="96px" h="24px" />
                <Bone w="140px" />
              </p>
            </div>
            <Bone w="100%" h="20px" />
            <p className={styles.quipBones}>
              <Bone w="78%" />
              <Bone w="88%" />
            </p>
          </>
        )}
      </Section>

      <Section title={<Trans>Trophy shelf</Trans>}>
        <div className={styles.shelf}>
          {[
            {
              key: "wins",
              icon: <FaTrophy />,
              value: career.wins,
              label: <Trans>Wins</Trans>,
              tone: styles.gold,
            },
            {
              key: "top3",
              icon: <FaMedal />,
              value: career.podiums,
              label: <Trans>Top 3</Trans>,
              tone: styles.silver,
            },
            {
              key: "top8",
              icon: <FaAward />,
              value: career.top8s,
              label: <Trans>Top 8</Trans>,
              tone: styles.bronze,
            },
          ].map((medal, i) => (
            <div
              key={medal.key}
              className={cn(styles.medal, ready && medal.tone)}
              style={{ "--i": i } as React.CSSProperties}
            >
              <span
                className={cn(styles.medalIcon, ready && styles.medalIn)}
                aria-hidden="true"
              >
                {medal.icon}
              </span>
              <span className={styles.medalCount}>
                {ready ? <Num value={medal.value} /> : <Bone w="2ch" />}
              </span>
              <span className={styles.medalLabel}>{medal.label}</span>
            </div>
          ))}
        </div>
        <p className={styles.caption}>
          {eventsDone ? (
            career.bestFinish && (
              <Trans>
                Best run:{" "}
                <strong>
                  {formatOrdinal(career.bestFinish.placement!, i18n.locale)} of{" "}
                  {career.bestFinish.numEntrants}
                </strong>{" "}
                at {career.bestFinish.tournament.name}
              </Trans>
            )
          ) : (
            <Bone w="85%" />
          )}
        </p>
      </Section>

      <Section title={<Trans>The field</Trans>}>
        <div className={styles.field} aria-hidden="true">
          {[...Array(FIELD_DOTS).keys()].map((i) => (
            <span
              key={i}
              className={cn(
                styles.dot,
                ready && spot !== null && i === spot && styles.dotYou,
                ready && spot !== null && i > spot && styles.dotBehind,
              )}
              style={{ "--i": i } as React.CSSProperties}
            />
          ))}
        </div>
        <p className={styles.caption}>
          {ready && ahead !== null ? (
            <Trans>
              That's you. On average{" "}
              <strong>
                <Num value={ahead} suffix="%" />
              </strong>{" "}
              of the bracket finishes behind you.
            </Trans>
          ) : (
            <Bone w="90%" />
          )}
        </p>
      </Section>

      {(!setsDone || hasFaces) && (
        <Section title={<Trans>Familiar faces</Trans>}>
          {setsDone ? (
            <>
              {setStats.rival && (
                <div className={styles.versus}>
                  <p className={styles.versusLabel}>
                    <Trans>Your rival</Trans>
                  </p>
                  <div className={styles.versusRow}>
                    <span className={styles.versusName}>
                      <Trans>You</Trans>
                    </span>
                    <span className={styles.versusScore}>
                      {setStats.rival.wins}
                      <span className={styles.versusBadge}>VS</span>
                      {setStats.rival.losses}
                    </span>
                    <span className={cn(styles.versusName, styles.them)}>
                      {setStats.rival.name}
                    </span>
                  </div>
                  <SplitBar
                    wins={setStats.rival.wins}
                    losses={setStats.rival.losses}
                  />
                </div>
              )}
              <ul className={styles.faces}>
                {setStats.nemesis && (
                  <Face
                    icon={<FaSkull aria-hidden="true" />}
                    label={<Trans>Nemesis</Trans>}
                    matchup={setStats.nemesis}
                  />
                )}
                {setStats.favoriteOpponent && (
                  <Face
                    icon={<FaShieldHalved aria-hidden="true" />}
                    label={<Trans>Never lost to</Trans>}
                    matchup={setStats.favoriteOpponent}
                  />
                )}
              </ul>
            </>
          ) : (
            <>
              <Bone w="100%" h="62px" />
              <p className={styles.quipBones}>
                <Bone w="70%" />
                <Bone w="76%" />
              </p>
            </>
          )}
        </Section>
      )}

      <Section title={<Trans>Habits</Trans>}>
        <div className={styles.week} aria-hidden="true">
          {weekdays.map((letter, day) => (
            <span
              key={day}
              className={cn(
                styles.day,
                ready && day === career.favoriteWeekday && styles.dayOn,
              )}
            >
              {letter}
            </span>
          ))}
        </div>
        {eventsDone ? (
          <ul className={styles.quips}>
            {weekday && (
              <li>
                <span>
                  <Trans>
                    <strong>{weekday}</strong> is tournament day
                  </Trans>
                </span>
              </li>
            )}
            {career.longestWeeklyStreak > 1 && (
              <li>
                <FaFire aria-hidden="true" />
                <span>
                  <Trans>
                    <strong>{career.longestWeeklyStreak} weeks</strong> in a row
                    with a tournament, at your longest
                  </Trans>
                </span>
              </li>
            )}
            {career.series && (
              <li>
                <FaRepeat aria-hidden="true" />
                <span>
                  <Trans>
                    A regular at <strong>{career.series.name}</strong>,{" "}
                    {career.series.count} times and counting
                  </Trans>
                </span>
              </li>
            )}
            {career.homeTurf && (
              <li>
                <FaLocationDot aria-hidden="true" />
                <span>
                  <Trans>
                    Home turf is <strong>{career.homeTurf.label}</strong>, with{" "}
                    {career.cityCount} cities visited
                  </Trans>
                </span>
              </li>
            )}
            <li>
              <FaUserGroup aria-hidden="true" />
              <span>
                <Trans>
                  You've shared a bracket with{" "}
                  <strong>
                    <Num value={career.entrantsFaced} />
                  </strong>{" "}
                  entrants
                </Trans>
              </span>
            </li>
          </ul>
        ) : (
          <p className={styles.quipBones}>
            <Bone w="60%" />
            <Bone w="86%" />
            <Bone w="80%" />
            <Bone w="72%" />
            <Bone w="78%" />
          </p>
        )}
      </Section>
    </div>
  );
};
