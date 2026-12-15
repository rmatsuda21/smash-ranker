import { lazy, Suspense, useEffect, useRef, useState } from "react";
import cn from "classnames";
import { Link, useLocation } from "wouter";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  FaArrowUpRightFromSquare,
  FaChevronRight,
  FaEllipsis,
  FaLocationDot,
  FaPlay,
  FaRightFromBracket,
} from "react-icons/fa6";

import { UserAvatar } from "@/components/user/UserAvatar/UserAvatar";
import { GAMES } from "@/consts/games";
import { RECAP_YEAR } from "@/consts/recap/recap";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import type { ProfileData } from "@/hooks/user/useProfileData";
import { logout } from "@/utils/auth/session";
import { logEvent } from "@/utils/observability/log";

import styles from "./ProfileHead.module.scss";

const PlayerCardLauncher = lazy(() =>
  import("@/components/user/PlayerCardLauncher/PlayerCardLauncher").then(
    (m) => ({ default: m.PlayerCardLauncher }),
  ),
);

const CardLabel = () => (
  <>
    <span className={styles.cardText}>
      <span className={styles.cardTitle}>
        <span className={styles.wideOnly}>
          <Trans>Your player card</Trans>
        </span>
        <span className={styles.narrowOnly}>
          <Trans>Player card</Trans>
        </span>
      </span>
      <span className={styles.cardNote}>
        <Trans>Your career on a foil card, ready to share</Trans>
      </span>
    </span>
    <FaChevronRight className={styles.cardArrow} aria-hidden="true" />
  </>
);

// Who the page is about and what they can do from here: the player card as
// and the year's recap as two tiles built the same way, and the quieter ways
// out beside them. Every action says what it is.
//
// One set of shapes for the whole page: something picked is a pill (a game
// here, a year and the search in the list), somewhere to go is a tile.
export const ProfileHead = ({ data }: { data: ProfileData }) => {
  const { user } = data;
  const { t, i18n } = useLingui();
  // On a phone the quieter actions are a menu beside the name.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);
  const logOut = () => {
    logEvent("user_logout", {});
    void logout();
    navigate("/");
  };
  const [, navigate] = useLocation();
  const recapEnabled = useFeatureFlag("recap-enabled");
  const year = RECAP_YEAR;
  const place = [user.city, user.state, user.country]
    .filter(Boolean)
    .join(", ");

  // Held at its final size until the stats the card is drawn from are in.
  const cardWaiting = (
    <span className={styles.card} aria-hidden="true">
      <CardLabel />
    </span>
  );
  const cardReady =
    data.eventsStatus !== "loading" &&
    data.setsStatus !== "loading" &&
    data.events.length > 0;
  // An account with no tournaments has no card to draw.
  const noCard = data.eventsStatus !== "loading" && data.events.length === 0;

  return (
    <header className={styles.head}>
      <div className={styles.who}>
        <UserAvatar user={user} size={64} className={styles.avatar} />
        <div className={styles.names}>
          <h1 className={styles.tag}>
            {user.prefix && (
              <span className={styles.prefix}>{user.prefix}</span>
            )}
            {user.gamerTag}
          </h1>
          <p className={styles.details}>
            {user.name && <span>{user.name}</span>}
            {place && (
              <span>
                <FaLocationDot aria-hidden="true" />
                {place}
              </span>
            )}
          </p>
        </div>
        <div className={styles.menu} ref={menuRef}>
          <button
            type="button"
            className={styles.menuButton}
            aria-label={t`More`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <FaEllipsis aria-hidden="true" />
          </button>
          {menuOpen && (
            <div className={styles.menuList} role="menu">
              <a
                role="menuitem"
                href={`https://start.gg/${user.slug}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                <FaArrowUpRightFromSquare aria-hidden="true" />
                <Trans>Open on start.gg</Trans>
              </a>
              <button
                type="button"
                role="menuitem"
                disabled={data.sample}
                onClick={logOut}
              >
                <FaRightFromBracket aria-hidden="true" />
                <Trans>Log out</Trans>
              </button>
            </div>
          )}
        </div>
      </div>

      {data.playedGames.length > 1 && (
        <div className={styles.games} role="group" aria-label={t`Game`}>
          {data.playedGames.map((game) => (
            <button
              key={game}
              type="button"
              aria-pressed={game === data.game}
              className={cn(styles.game, game === data.game && styles.gameOn)}
              onClick={() => data.selectGame(game)}
            >
              {i18n._(GAMES[game].label)}
            </button>
          ))}
        </div>
      )}

      <div className={styles.actions}>
        <Suspense fallback={cardWaiting}>
          {noCard ? null : cardReady ? (
            <PlayerCardLauncher
              key={data.game}
              user={user}
              events={data.events}
              sets={data.sets}
              className={styles.card}
            >
              <CardLabel />
            </PlayerCardLauncher>
          ) : (
            cardWaiting
          )}
        </Suspense>

        {recapEnabled && (
          <Link className={cn(styles.card, styles.recap)} href="/recap">
            <span className={styles.slot}>
              <span className={styles.play}>
                <FaPlay aria-hidden="true" />
              </span>
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>
                <span className={styles.wideOnly}>
                  <Trans>Play your {year} recap</Trans>
                </span>
                <span className={styles.narrowOnly}>
                  <Trans>{year} recap</Trans>
                </span>
              </span>
              <span className={styles.cardNote}>
                <Trans>Your year, told as a story</Trans>
              </span>
            </span>
            <FaChevronRight className={styles.cardArrow} aria-hidden="true" />
          </Link>
        )}

        <div className={styles.buttons}>
          <a
            className={cn(styles.button, styles.wideOnly)}
            href={`https://start.gg/${user.slug}`}
            target="_blank"
            rel="noreferrer"
          >
            <Trans>start.gg</Trans>
            <FaArrowUpRightFromSquare aria-hidden="true" />
          </a>
          <button
            type="button"
            className={cn(styles.button, styles.quiet, styles.wideOnly)}
            disabled={data.sample}
            onClick={logOut}
          >
            <FaRightFromBracket aria-hidden="true" />
            <Trans>Log out</Trans>
          </button>
        </div>
      </div>
    </header>
  );
};
