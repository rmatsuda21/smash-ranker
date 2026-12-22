import { useRef, useState } from "react";
import { Link } from "wouter";
import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  FaArrowRight,
  FaChevronLeft,
  FaChevronRight,
  FaUser,
} from "react-icons/fa6";

import { UserAvatar } from "@/components/user/UserAvatar/UserAvatar";
import { useCountUp } from "@/hooks/home/useCountUp";
import type { HomeData } from "@/hooks/home/useHomeData";
import { canShowLogin } from "@/utils/home/canShowLogin";

import {
  EventLine,
  LoginButton,
  RecentPlacements,
} from "../HomeParts/HomeParts";
import { RankedTitle } from "../RankedTitle/RankedTitle";
import styles from "./Scoreboard.module.scss";

// Runs behind the wordmark. Not translated: it is set dressing.
const TICKER = "TOP 8 · TIER LISTS · RECAPS · THUMBNAILS · PREDICTIONS · ";

// The home page's header: one band across the page, drawn like the panels
// under it. The wordmark on one side, over a slow ticker of outlined type;
// the player on the other as a scoreboard, with their latest result and
// their next bracket under it, each named for what it is there for.
export const Scoreboard = ({ data }: { data: HomeData }) => {
  const { t } = useLingui();
  const { user } = data;
  const total = useCountUp(data.total);
  const latest = data.past[0];

  // On a phone the two tournaments are one swiped row: which one is in
  // view, for the dots and the arrow that say there is another.
  const rowRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const swipes = Boolean(latest && data.next);
  const onRowScroll = () => {
    const row = rowRef.current;
    if (!row) return;
    const end = row.scrollWidth - row.clientWidth;
    setPage(end > 0 && row.scrollLeft > end / 2 ? 1 : 0);
  };
  const turnRow = () => {
    const row = rowRef.current;
    row?.scrollTo({
      left: page === 0 ? row.scrollWidth : 0,
      behavior: "smooth",
    });
  };

  return (
    <header className={styles.band}>
      <div className={styles.mark}>
        <div className={styles.ticker} aria-hidden="true">
          {/* Drawn by CSS: decoration, not text for the page to be read by. */}
          <span data-text={TICKER.repeat(2)} />
          <span data-text={TICKER.repeat(2)} />
        </div>
        <h1 className={styles.title}>
          Smash <RankedTitle />
        </h1>
        <p className={styles.tagline}>
          <Trans>
            A free Top 8 graphic generator and tournament tools for Super Smash
            Bros. Ultimate, Melee and Rivals 2.
          </Trans>
        </p>
      </div>

      <div className={styles.board}>
        <div className={styles.cells}>
          {user ? (
            <Link href="/me" className={cn(styles.cell, styles.player)}>
              <UserAvatar user={user} size={36} />
              <span className={styles.stack}>
                <span className={styles.label}>
                  <Trans>Player</Trans>
                </span>
                <span className={styles.tag}>{user.gamerTag}</span>
                {/* A phone has no room for cells of their own. */}
                <span className={styles.sub}>
                  {data.total > 0 && <strong>{data.total}</strong>}
                  <RecentPlacements events={data.past} />
                </span>
              </span>
              {/* The tile is the way to the profile: one link, which
                  wears the button. */}
              <span className={styles.profile}>
                <span className={styles.long}>
                  <Trans>Your profile</Trans>
                </span>
                <span className={styles.short}>
                  <Trans>Profile</Trans>
                </span>
                <FaArrowRight aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <span className={cn(styles.cell, styles.player)}>
              <span className={styles.ghost} aria-hidden="true">
                <FaUser />
              </span>
              <span className={styles.stack}>
                <span className={styles.label}>
                  <Trans>Player</Trans>
                </span>
                <span className={cn(styles.tag, styles.off)}>
                  <Trans>Not logged in</Trans>
                </span>
              </span>
              {canShowLogin() && (
                <span className={styles.login}>
                  <LoginButton solid />
                </span>
              )}
            </span>
          )}
          <span className={cn(styles.cell, styles.number)}>
            <span className={styles.stack}>
              <span className={styles.label}>
                <Trans>Tournaments</Trans>
              </span>
              <span className={cn(styles.figure, !user && styles.off)}>
                {user ? total : "—"}
              </span>
            </span>
          </span>
          <span className={cn(styles.cell, styles.number)}>
            <span className={styles.stack}>
              <span className={styles.label}>
                <Trans>Lately</Trans>
              </span>
              {user ? (
                <RecentPlacements events={data.past} />
              ) : (
                <span className={cn(styles.figure, styles.off)}>— — —</span>
              )}
            </span>
          </span>
        </div>

        {user ? (
          <div className={styles.row}>
            <div
              ref={rowRef}
              className={cn(styles.slots, swipes && styles.swipe)}
              onScroll={swipes ? onRowScroll : undefined}
            >
              {latest && (
                <div className={styles.slot}>
                  <span className={styles.label}>
                    <Trans>Latest result · make its graphics</Trans>
                  </span>
                  <ul className={styles.event}>
                    <EventLine event={latest} />
                  </ul>
                </div>
              )}
              {data.next && (
                <div className={styles.slot}>
                  <span className={styles.label}>
                    <Trans>Up next · call the bracket</Trans>
                  </span>
                  <ul className={styles.event}>
                    <EventLine event={data.next} />
                  </ul>
                </div>
              )}
              {!latest && !data.next && (
                <p className={styles.note}>
                  {data.loading ? (
                    <Trans>Loading your tournaments…</Trans>
                  ) : (
                    <Trans>
                      No tournaments on your start.gg account yet. Once you
                      enter one it shows up here.
                    </Trans>
                  )}
                </p>
              )}
            </div>
            {swipes && (
              <>
                <button
                  type="button"
                  className={cn(styles.turn, page === 1 && styles.turnBack)}
                  onClick={turnRow}
                  aria-label={
                    page === 0 ? t`Next tournament` : t`Previous tournament`
                  }
                >
                  {page === 0 ? (
                    <FaChevronRight aria-hidden="true" />
                  ) : (
                    <FaChevronLeft aria-hidden="true" />
                  )}
                </button>
                <span className={styles.dots} aria-hidden="true">
                  <span className={page === 0 ? styles.dotOn : styles.dotOff} />
                  <span className={page === 1 ? styles.dotOn : styles.dotOff} />
                </span>
              </>
            )}
          </div>
        ) : (
          <p className={styles.note}>
            <Trans>
              Log in and this board fills in: your record, your latest result a
              click from its graphics, and your next bracket ready to predict.
            </Trans>
          </p>
        )}
      </div>
    </header>
  );
};
