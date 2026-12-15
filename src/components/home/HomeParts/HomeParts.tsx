import { Link } from "wouter";
import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  FaArrowRight,
  FaClipboardList,
  FaListOl,
  FaTrophy,
} from "react-icons/fa6";

import {
  PlacementChip,
  TournamentIcon,
  TournamentLink,
} from "@/components/user/EventRow/EventRow";
import { useEventMeta } from "@/hooks/user/useEventMeta";
import { useStartLogin } from "@/hooks/useStartLogin";
import type { UserEvent } from "@/types/user/UserEvent";
import { logToolLinkClick } from "@/utils/analytics/toolLinkClick";
import { isLoginAvailable } from "@/utils/auth/oauth";
import { logEvent } from "@/utils/observability/log";
import { formatOrdinal } from "@/utils/user/ordinal";
import { predictLink, rankerLink, recapLink } from "@/utils/user/toolLinks";

import styles from "./HomeParts.module.scss";

// Pieces of the home page.

export const LoginButton = ({
  className,
  solid = false,
}: {
  className?: string;
  // The page's main action, filled with the brand color.
  solid?: boolean;
}) => {
  const startLogin = useStartLogin();

  return (
    <button
      type="button"
      className={cn(styles.login, solid && styles.loginSolid, className)}
      onClick={() => {
        if (!isLoginAvailable()) return;
        logEvent("user_login_start", { source: "prompt" });
        startLogin("/");
      }}
    >
      <Trans>Log in with start.gg</Trans>
      <FaArrowRight aria-hidden="true" />
    </button>
  );
};

// One of the player's tournaments on a single line, with the tools that can
// open it as icon links.
export const EventLine = ({ event }: { event: UserEvent }) => {
  const { t } = useLingui();
  const eventMeta = useEventMeta();
  const isUpcoming = event.startAt !== null && event.startAt > Date.now();

  return (
    <li className={styles.event}>
      <TournamentIcon event={event} size={32} />
      <span className={styles.eventText}>
        <span className={styles.eventName}>
          <TournamentLink event={event} source="home" />
        </span>
        <span className={styles.eventMeta}>
          {eventMeta(event, { withName: false })}
        </span>
      </span>
      <PlacementChip event={event} className={styles.eventChip} />
      <span className={styles.eventActions}>
        {isUpcoming ? (
          <Link
            href={predictLink(event.slug)}
            className={styles.eventAction}
            aria-label={t`Predict`}
            title={t`Predict`}
            onClick={() => logToolLinkClick("predict", "home")}
          >
            <FaListOl aria-hidden="true" />
          </Link>
        ) : (
          <>
            <Link
              href={rankerLink(event.slug)}
              className={styles.eventAction}
              aria-label={t`Top 8 graphic`}
              title={t`Top 8 graphic`}
              onClick={() => logToolLinkClick("ranker", "home")}
            >
              <FaTrophy aria-hidden="true" />
            </Link>
            {event.entrantId && (
              <Link
                href={recapLink(event.slug, event.entrantId)}
                className={styles.eventAction}
                aria-label={t`My recap`}
                title={t`My recap`}
                onClick={() => logToolLinkClick("recap", "home")}
              >
                <FaClipboardList aria-hidden="true" />
              </Link>
            )}
          </>
        )}
      </span>
    </li>
  );
};

const PLACEMENT_COUNT = 4;

// How the player's last few tournaments went, newest first.
export const RecentPlacements = ({ events }: { events: UserEvent[] }) => {
  const { i18n } = useLingui();
  const results = events
    .filter((event) => event.placement !== null)
    .slice(0, PLACEMENT_COUNT);

  return (
    <span className={styles.placements}>
      {results.map((event) => (
        <span
          key={event.id}
          className={cn(
            styles.placement,
            (event.placement ?? 9) <= 3 && styles.podium,
          )}
          title={event.tournament.name}
        >
          {formatOrdinal(event.placement ?? 0, i18n.locale)}
        </span>
      ))}
    </span>
  );
};
