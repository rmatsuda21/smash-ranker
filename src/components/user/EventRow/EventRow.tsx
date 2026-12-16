import { useState } from "react";
import { Link } from "wouter";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";
import { FaTrophy } from "react-icons/fa6";

import type { UserEvent } from "@/types/user/UserEvent";
import { formatOrdinal } from "@/utils/user/ordinal";
import {
  logToolLinkClick,
  type ToolLinkSource,
} from "@/utils/analytics/toolLinkClick";
import { tournamentLink } from "@/utils/user/toolLinks";

import styles from "./EventRow.module.scss";

export const PlacementChip = ({
  event,
  className,
}: {
  event: UserEvent;
  className?: string;
}) => {
  const { i18n } = useLingui();
  if (event.startAt !== null && event.startAt > Date.now()) {
    return (
      <span className={cn(styles.placement, styles.upcoming, className)}>
        <Trans>Upcoming</Trans>
      </span>
    );
  }
  if (event.placement === null) return null;
  return (
    <span
      className={cn(styles.placement, className, {
        [styles.gold]: event.placement === 1,
        [styles.silver]: event.placement === 2,
        [styles.bronze]: event.placement === 3,
      })}
    >
      <strong>{formatOrdinal(event.placement, i18n.locale)}</strong>
      {event.numEntrants > 0 && (
        <span className={styles.outOf}>/ {event.numEntrants}</span>
      )}
    </span>
  );
};

export const TournamentIcon = ({
  event,
  size = 40,
}: {
  event: UserEvent;
  size?: number;
}) => {
  // The icon is requested in CORS mode, the way the ranker later fetches the
  // same file: a copy cached without CORS headers would make that fetch
  // fail. If the browser already holds such a copy (from a page that showed
  // the icon as a plain image), the CORS request fails instead, so fall back
  // to a plain request.
  const [useCors, setUseCors] = useState(true);

  return (
    <span
      className={styles.icon}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {event.tournament.iconUrl ? (
        <img
          key={String(useCors)}
          src={event.tournament.iconUrl}
          alt=""
          loading="lazy"
          crossOrigin={useCors ? "anonymous" : undefined}
          onError={() => setUseCors(false)}
        />
      ) : (
        <FaTrophy />
      )}
    </span>
  );
};

// The tournament's name, leading to its page opened on this event.
export const TournamentLink = ({
  event,
  source = "profile",
}: {
  event: UserEvent;
  source?: ToolLinkSource;
}) => (
  <Link
    className={styles.nameLink}
    href={tournamentLink(event.tournament.id, event.id)}
    onClick={() => logToolLinkClick("tournament", source)}
  >
    {event.tournament.name}
  </Link>
);
