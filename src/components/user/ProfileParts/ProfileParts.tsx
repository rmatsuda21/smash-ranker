import cn from "classnames";
import { Link } from "wouter";
import { Trans, useLingui } from "@lingui/react/macro";
import { FaClipboardList, FaListOl, FaTrophy } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { TournamentIcon } from "@/components/user/EventRow/EventRow";
import { useTweenedNumber } from "@/hooks/useTweenedNumber";
import type { ProfileData } from "@/hooks/user/useProfileData";
import type { UserEvent } from "@/types/user/UserEvent";
import type { UserSet } from "@/types/user/UserSet";
import { logToolLinkClick } from "@/utils/analytics/toolLinkClick";
import { formatOrdinal } from "@/utils/user/ordinal";
import { isUpcoming, seedPerformance } from "@/utils/user/profileViews";
import {
  predictLink,
  rankerLink,
  recapLink,
  tournamentLink,
} from "@/utils/user/toolLinks";

import styles from "./ProfileParts.module.scss";

// A placeholder of exactly the box its content will take. `w` is a CSS
// width; the height comes from the text it stands in for.
export const Bone = ({
  w,
  h,
  className,
}: {
  w: string;
  h?: string;
  className?: string;
}) => (
  <span
    className={cn(styles.bone, className)}
    style={{ width: w, height: h }}
    aria-hidden="true"
  />
);

// A number that climbs to its value, and keeps climbing as more loads.
export const Num = ({ value, suffix }: { value: number; suffix?: string }) => {
  const { i18n } = useLingui();
  const shown = Math.round(useTweenedNumber(value));
  return (
    <>
      {new Intl.NumberFormat(i18n.locale).format(shown)}
      {suffix}
    </>
  );
};

// One line under the header that says what is still coming, and holds its
// height when there is nothing to say.
export const LoadLine = ({
  data,
  className,
}: {
  data: ProfileData;
  className?: string;
}) => {
  const { events, total, eventsStatus, setsStatus } = data;
  const loadingEvents = eventsStatus === "loading";
  const loadingSets = !loadingEvents && setsStatus === "loading";
  const share = total > 0 ? Math.min(1, events.length / total) : 0;

  return (
    <p
      className={cn(
        styles.loadLine,
        (loadingEvents || loadingSets) && styles.loadLineOn,
        className,
      )}
      role="status"
    >
      <span className={styles.loadTrack} aria-hidden="true">
        <span
          style={{
            scale: `${loadingEvents ? Math.max(0.06, share * 0.8) : loadingSets ? 0.9 : 1} 1`,
          }}
        />
      </span>
      {loadingEvents ? (
        total > 0 ? (
          <Trans>
            Reading your tournaments: {events.length} of {total}
          </Trans>
        ) : (
          <Trans>Asking start.gg for your tournaments</Trans>
        )
      ) : loadingSets ? (
        <Trans>Going through your recent sets</Trans>
      ) : null}
    </p>
  );
};

export const IncompleteNotice = ({ data }: { data: ProfileData }) => (
  <div className={styles.notice} role="status">
    <p>
      <Trans>
        Some of your results didn't load, so this page is incomplete.
      </Trans>
    </p>
    <Button variant="outline" size="sm" onClick={data.retry}>
      <Trans>Try again</Trans>
    </Button>
  </div>
);

// Wins against losses as one thin split bar.
export const SplitBar = ({
  wins,
  losses,
  className,
}: {
  wins: number;
  losses: number;
  className?: string;
}) => (
  <span className={cn(styles.splitBar, className)} aria-hidden="true">
    <span style={{ flexGrow: wins }} />
    <span style={{ flexGrow: losses || (wins ? 0 : 1) }} />
  </span>
);

// Sets as ticks, oldest on the left: a tall one for a win, a short one for
// a loss.
export const SetTicks = ({
  sets,
  count,
  className,
}: {
  // Newest first.
  sets: UserSet[];
  count: number;
  className?: string;
}) => (
  <span className={cn(styles.ticks, className)} aria-hidden="true">
    {sets
      .slice(0, count)
      .reverse()
      .map((set, i) => (
        <span
          key={set.id}
          className={set.won ? styles.tickWin : styles.tickLoss}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
  </span>
);

export const Placement = ({
  event,
  className,
}: {
  event: UserEvent;
  className?: string;
}) => {
  const { t, i18n } = useLingui();
  if (isUpcoming(event)) {
    return (
      <span className={cn(styles.placement, styles.upcoming, className)}>
        <Trans>Upcoming</Trans>
      </span>
    );
  }
  if (event.placement === null) return <span className={className} />;
  const spr = seedPerformance(event);
  const ordinal = formatOrdinal(event.placement, i18n.locale);
  return (
    <span
      className={cn(styles.placement, className, {
        [styles.gold]: event.placement === 1,
        [styles.silver]: event.placement === 2,
        [styles.bronze]: event.placement === 3,
      })}
    >
      <strong>{ordinal}</strong>
      <span className={styles.outOf}>/ {event.numEntrants}</span>
      {/* Always there, so the columns line up from row to row. */}
      <span
        className={cn(styles.spr, {
          [styles.sprUp]: spr !== null && spr > 0,
          [styles.sprDown]: spr !== null && spr < 0,
        })}
        title={
          spr === null
            ? undefined
            : spr === 0
              ? t`Seeded ${event.seed}: finished on seed`
              : spr > 0
                ? t`Seeded ${event.seed}: finished ${spr} placement tiers above seed`
                : t`Seeded ${event.seed}: finished ${-spr} placement tiers below seed`
        }
      >
        {spr !== null && spr !== 0 && (
          <>
            {spr > 0 ? "▲" : "▼"}
            {Math.abs(spr)}
          </>
        )}
      </span>
    </span>
  );
};

// The tools an event opens in, as icons that stay out of the way.
export const RowActions = ({ event }: { event: UserEvent }) => {
  const { t } = useLingui();
  return (
    <span className={styles.rowActions}>
      {isUpcoming(event) ? (
        <Link
          className={styles.rowAction}
          href={predictLink(event.slug)}
          title={t`Predict`}
          aria-label={t`Predict`}
          onClick={() => logToolLinkClick("predict", "profile")}
        >
          <FaListOl aria-hidden="true" />
        </Link>
      ) : (
        <>
          <Link
            className={styles.rowAction}
            href={rankerLink(event.slug)}
            title={t`Top 8 graphic`}
            aria-label={t`Top 8 graphic`}
            onClick={() => logToolLinkClick("ranker", "profile")}
          >
            <FaTrophy aria-hidden="true" />
          </Link>
          {event.entrantId && (
            <Link
              className={styles.rowAction}
              href={recapLink(event.slug, event.entrantId)}
              title={t`My recap`}
              aria-label={t`My recap`}
              onClick={() => logToolLinkClick("recap", "profile")}
            >
              <FaClipboardList aria-hidden="true" />
            </Link>
          )}
        </>
      )}
    </span>
  );
};

// One tournament as one quiet line.
export const EventLine = ({
  event,
  date = "short",
}: {
  event: UserEvent;
  // "short" leaves the year to a heading above; "day" is the day alone.
  date?: "short" | "day" | "full";
}) => {
  const { t, i18n } = useLingui();
  const format = (options: Intl.DateTimeFormatOptions) =>
    event.startAt
      ? new Intl.DateTimeFormat(i18n.locale, options).format(event.startAt)
      : "";
  const shortDate = format({ month: "short", day: "numeric" });
  const when =
    date === "day"
      ? format({ day: "numeric" })
      : date === "short"
        ? shortDate
        : format({ dateStyle: "medium" });
  const where = event.isOnline
    ? t`Online`
    : [event.tournament.city, event.tournament.state]
        .filter(Boolean)
        .join(", ");

  return (
    <li className={styles.line}>
      {date === "day" ? (
        // Under a month heading: the weekday over the day, like a calendar.
        <span
          className={cn(styles.lineDate, styles.lineDay)}
          title={format({ dateStyle: "full" })}
        >
          <span>{format({ weekday: "short" })}</span>
          <strong>{when}</strong>
        </span>
      ) : (
        <span className={styles.lineDate}>{when}</span>
      )}
      <TournamentIcon event={event} size={32} />
      <span className={styles.lineText}>
        <Link
          className={styles.lineName}
          href={tournamentLink(event.tournament.id, event.id)}
          onClick={() => logToolLinkClick("tournament", "profile")}
        >
          {event.tournament.name}
        </Link>
        <span className={styles.lineMeta}>
          {/* On a phone the date column is gone, so the date goes here. */}
          {shortDate && <span className={styles.metaDate}>{shortDate} · </span>}
          {[event.name, where].filter(Boolean).join(" · ")}
        </span>
      </span>
      <Placement event={event} className={styles.linePlacement} />
      <RowActions event={event} />
    </li>
  );
};

// Lines still to come, at the height of the real ones.
export const LineBones = ({ count }: { count: number }) => (
  <ul className={styles.lines} aria-hidden="true">
    {[...Array(count).keys()].map((i) => (
      <li key={i} className={cn(styles.line, styles.lineBone)}>
        <Bone w="44px" />
        <Bone w="32px" h="32px" />
        <span className={styles.lineText}>
          <Bone w={`${52 + ((i * 17) % 30)}%`} />
          <Bone w={`${28 + ((i * 11) % 20)}%`} className={styles.small} />
        </span>
        <Bone w="64px" />
      </li>
    ))}
  </ul>
);
