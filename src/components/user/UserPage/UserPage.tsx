import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import { useSearch } from "wouter";
import { FaMagnifyingGlass, FaXmark } from "react-icons/fa6";

import { LoginPrompt } from "@/components/home/LoginPrompt/LoginPrompt";
import { Button } from "@/components/shared/Button/Button";
import { EmptyProfile } from "@/components/user/EmptyProfile/EmptyProfile";
import { ProfileHead } from "@/components/user/ProfileHead/ProfileHead";
import {
  Bone,
  EventLine,
  IncompleteNotice,
  LineBones,
  LoadLine,
} from "@/components/user/ProfileParts/ProfileParts";
import partStyles from "@/components/user/ProfileParts/ProfileParts.module.scss";
import { ProfileStats } from "@/components/user/ProfileStats/ProfileStats";
import {
  PROFILE_LOAD_PARAM,
  PROFILE_SAMPLE_PARAM,
} from "@/consts/user/profile";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useProfileData } from "@/hooks/user/useProfileData";
import { useProfileStats } from "@/hooks/user/useProfileStats";
import { useScrollMemory } from "@/hooks/user/useScrollMemory";
import { useAuthUser } from "@/store/authStore";
import { logEvent } from "@/utils/observability/log";
import {
  readUserPageMemory,
  writeUserPageMemory,
  type UserPageTab,
} from "@/utils/user/pageMemory";
import {
  filterEvents,
  getYearRows,
  groupByMonth,
} from "@/utils/user/profileViews";

import styles from "./UserPage.module.scss";

// Matches the `wide` mixin.
const WIDE_QUERY = "(min-width: 1024px)";
const PAGE_SIZE = 30;
// Rows the career grid holds while nothing is known yet.
const GRID_BONE_ROWS = 4;

// The logged-in player's profile, `/me`. Someone not logged in is asked to;
// a dev build shows a made-up player at `/me?user=1`.
export const UserPage = () => {
  const user = useAuthUser();
  const params = new URLSearchParams(useSearch());
  const sample = import.meta.env.DEV && params.has(PROFILE_SAMPLE_PARAM);
  const load = sample ? params.get(PROFILE_LOAD_PARAM) : null;

  const isLoggedIn = user !== null;
  useEffect(() => {
    if (isLoggedIn) logEvent("profile_view", {});
  }, [isLoggedIn]);

  if (!user && !sample) {
    return (
      <div className={styles.signedOut}>
        <h1 className={styles.signedOutTitle}>
          <Trans>Your tournaments, in one place</Trans>
        </h1>
        <p className={styles.signedOutText}>
          <Trans>
            Log in with start.gg to see every tournament you've entered and make
            graphics for them in one click.
          </Trans>
        </p>
        <LoginPrompt returnTo="/me" />
      </div>
    );
  }

  // Keyed so the sample player's load can be played again.
  return <Profile key={`${sample}:${load}`} sample={sample} load={load} />;
};

// The tournaments are the page. A grid of every month played picks a year,
// the list under it reads as a timeline, and the stats keep to a rail beside
// it that stays in view. On a phone the two are tabs.
const Profile = ({
  sample,
  load,
}: {
  sample: boolean;
  load: string | null;
}) => {
  const { t, i18n } = useLingui();
  const isWide = useMediaQuery(WIDE_QUERY);
  const data = useProfileData(sample, load);
  const { events, total, eventsStatus, setsStatus } = data;
  const { hasEvents, incomplete } = useProfileStats(data);
  // The year, the search, how far "Show more" got and the open tab are kept
  // on the page's history entry, so Back comes back to the same view.
  const [memory] = useState(readUserPageMemory);
  const [year, setYearState] = useState<number | null>(memory.year ?? null);
  const [query, setQueryState] = useState(memory.query ?? "");
  const [visible, setVisibleState] = useState(memory.visible ?? PAGE_SIZE);
  const setYear = (next: number | null) => {
    setYearState(next);
    writeUserPageMemory({ year: next });
  };
  const setQuery = (next: string) => {
    setQueryState(next);
    writeUserPageMemory({ query: next });
  };
  const setVisible = (next: number) => {
    setVisibleState(next);
    writeUserPageMemory({ visible: next });
  };
  // A year or a search belongs to the game it was made in: another game's
  // list starts unfiltered, or it could open on a year that game never had,
  // empty and with nothing to clear.
  const [filtersGame, setFiltersGame] = useState(data.game);
  if (filtersGame !== data.game) {
    setFiltersGame(data.game);
    setYearState(null);
    setQueryState("");
    setVisibleState(PAGE_SIZE);
  }

  // The page scrolls as one, at every width.
  const rootRef = useRef<HTMLDivElement>(null);
  // At its final height once the tournaments are in and the sets have
  // stopped loading.
  useScrollMemory(
    rootRef,
    eventsStatus !== "loading" && setsStatus !== "loading",
  );
  // Another game is another list: forget its filters and start from the top.
  const shownGameRef = useRef(data.game);
  useLayoutEffect(() => {
    if (shownGameRef.current === data.game) return;
    shownGameRef.current = data.game;
    writeUserPageMemory({ year: null, query: "", visible: PAGE_SIZE });
    if (rootRef.current) rootRef.current.scrollTop = 0;
  }, [data.game]);

  // On a phone the tournaments and the stats are two tabs.
  const [tab, setTabState] = useState<UserPageTab>(memory.tab ?? "list");
  const setTab = (next: UserPageTab) => {
    setTabState(next);
    writeUserPageMemory({ tab: next });
  };
  // Switching tabs from far down one pane should not land far down the
  // other: bring the top of the pane back under the (sticky) tab bar.
  const tabsRef = useRef<HTMLDivElement>(null);
  const panesRef = useRef<HTMLDivElement>(null);
  const shownTabRef = useRef(tab);
  useLayoutEffect(() => {
    if (shownTabRef.current === tab) return;
    shownTabRef.current = tab;
    const root = rootRef.current;
    const tabs = tabsRef.current;
    const panes = panesRef.current;
    if (!root || !tabs || !panes) return;
    const overshoot =
      tabs.getBoundingClientRect().bottom - panes.getBoundingClientRect().top;
    if (overshoot > 0) root.scrollTop -= overshoot;
  }, [tab]);

  // An account with nothing to show, or nothing loaded, has no panes.
  const isEmpty = eventsStatus === "done" && events.length === 0;
  const isFailed = eventsStatus === "error" && events.length === 0;
  const showList = isWide || tab === "list";
  // Mounted only while on screen, so the stats play in when they are opened.
  const showStats = isWide || tab === "stats";

  const ready = hasEvents && events.length > 0;
  const years = useMemo(() => getYearRows(events), [events]);
  const peak = Math.max(1, ...years.flatMap((row) => row.months));
  const picked = years.find((row) => row.year === year) ?? null;

  const matches = useMemo(
    () =>
      filterEvents(events, "all", query).filter(
        (event) =>
          year === null ||
          (event.startAt !== null &&
            new Date(event.startAt).getFullYear() === year),
      ),
    [events, query, year],
  );
  const groups = useMemo(
    () => groupByMonth(matches.slice(0, visible)),
    [matches, visible],
  );

  const monthInitial = (index: number) =>
    new Intl.DateTimeFormat(i18n.locale, { month: "narrow" }).format(
      new Date(2024, index, 1),
    );
  const monthName = (time: number) =>
    new Intl.DateTimeFormat(i18n.locale, {
      month: "short",
      // The year is in the heading when one is picked.
      ...(year === null ? { year: "numeric" } : {}),
    }).format(time);
  const pickYear = (next: number | null) => {
    setYear(next);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <div className={styles.layout}>
        <aside className={styles.rail}>
          <ProfileHead data={data} />
          {isWide && <LoadLine data={data} />}
          {isWide && !isEmpty && !isFailed && <ProfileStats data={data} />}
        </aside>

        {isFailed ? (
          <div className={styles.error}>
            <p>
              <Trans>
                Couldn't reach start.gg for your tournaments. Try again in a
                bit.
              </Trans>
            </p>
            <Button variant="outline" size="sm" onClick={data.retry}>
              <Trans>Try again</Trans>
            </Button>
          </div>
        ) : isEmpty ? (
          <EmptyProfile />
        ) : (
          <div className={styles.main}>
            {!isWide && (
              <div className={styles.tabs} role="tablist" ref={tabsRef}>
                <button
                  type="button"
                  role="tab"
                  id="timeline-tab-list"
                  aria-selected={tab === "list"}
                  aria-controls="timeline-pane-list"
                  className={cn(styles.tab, tab === "list" && styles.tabOn)}
                  onClick={() => setTab("list")}
                >
                  <Trans>Tournaments</Trans>
                  {total > 0 && (
                    <span className={styles.tabCount}>{total}</span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  id="timeline-tab-stats"
                  aria-selected={tab === "stats"}
                  aria-controls="timeline-pane-stats"
                  className={cn(styles.tab, tab === "stats" && styles.tabOn)}
                  onClick={() => setTab("stats")}
                >
                  <Trans>Stats</Trans>
                </button>
                {/* What is still loading, as a short bar at the end of the
                  tabs: a line of its own cost the phone a row. */}
                <LoadLine data={data} className={styles.tabLoad} />
              </div>
            )}

            <div className={styles.panes} ref={panesRef}>
              {incomplete && <IncompleteNotice data={data} />}

              {showStats && !isWide && (
                <div
                  className={styles.statsPane}
                  id="timeline-pane-stats"
                  role="tabpanel"
                  aria-labelledby="timeline-tab-stats"
                >
                  <ProfileStats data={data} />
                </div>
              )}

              {showList && (
                <div
                  className={styles.pane}
                  id="timeline-pane-list"
                  role={isWide ? undefined : "tabpanel"}
                  aria-labelledby={isWide ? undefined : "timeline-tab-list"}
                >
                  <section className={styles.career}>
                    <div className={styles.careerHead}>
                      <h2 className={styles.title}>
                        <Trans>Career</Trans>
                      </h2>
                      <p className={styles.hint}>
                        <Trans>
                          Every month you played. Pick a year to see it.
                        </Trans>
                      </p>
                    </div>

                    {/* The years are one choice, with "All" as the first of
                    them: what is picked is filled in, its row is framed,
                    and the rest fade. */}
                    <div
                      className={styles.grid}
                      role="radiogroup"
                      aria-label={t`Year`}
                    >
                      <div className={styles.gridRow}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={year === null}
                          className={cn(
                            styles.pill,
                            year === null && styles.pillOn,
                          )}
                          onClick={() => pickYear(null)}
                        >
                          <Trans>All</Trans>
                        </button>
                        <span className={styles.cells} aria-hidden="true">
                          {[...Array(12).keys()].map((m) => (
                            <span key={m} className={styles.monthInitial}>
                              {monthInitial(m)}
                            </span>
                          ))}
                        </span>
                        <span />
                      </div>
                      {years.map((row) => (
                        <button
                          key={row.year}
                          type="button"
                          role="radio"
                          aria-checked={row.year === year}
                          className={cn(
                            styles.gridRow,
                            styles.yearRow,
                            row.year === year && styles.yearOn,
                            year !== null &&
                              row.year !== year &&
                              styles.yearDim,
                          )}
                          onClick={() =>
                            pickYear(row.year === year ? null : row.year)
                          }
                        >
                          <span
                            className={cn(
                              styles.pill,
                              row.year === year && styles.pillOn,
                            )}
                          >
                            {row.year}
                          </span>
                          <span className={styles.cells}>
                            {row.months.map((count, m) => (
                              <span
                                key={m}
                                className={cn(
                                  styles.cell,
                                  count > 0 && styles.cellOn,
                                  row.wins[m] && styles.cellWin,
                                )}
                                style={
                                  {
                                    "--strength": count / peak,
                                    "--i": m,
                                  } as React.CSSProperties
                                }
                              />
                            ))}
                          </span>
                          <span className={styles.yearCount}>{row.count}</span>
                        </button>
                      ))}
                      {/* Rows held for years not known yet. */}
                      {eventsStatus === "loading" &&
                        [
                          ...Array(
                            Math.max(0, GRID_BONE_ROWS - years.length),
                          ).keys(),
                        ].map((i) => (
                          <div
                            key={i}
                            className={cn(styles.gridRow, styles.boneRow)}
                            aria-hidden="true"
                          >
                            <Bone w="40px" h="20px" />
                            <span className={styles.cells}>
                              {[...Array(12).keys()].map((m) => (
                                <span key={m} className={styles.cell} />
                              ))}
                            </span>
                            <span />
                          </div>
                        ))}
                    </div>
                    <p className={styles.legend} aria-hidden="true">
                      <span className={styles.cell} />
                      <Trans>none</Trans>
                      <span
                        className={cn(styles.cell, styles.cellOn)}
                        style={{ "--strength": 1 } as React.CSSProperties}
                      />
                      <Trans>busiest</Trans>
                      <span
                        className={cn(
                          styles.cell,
                          styles.cellOn,
                          styles.cellWin,
                        )}
                        style={{ "--strength": 0.5 } as React.CSSProperties}
                      />
                      <Trans>won one</Trans>
                    </p>
                  </section>

                  <section className={styles.timeline}>
                    <div className={styles.timelineHead}>
                      <h2 className={styles.title}>
                        <Trans>Tournaments</Trans>
                        {ready && (
                          <span className={styles.count}>{matches.length}</span>
                        )}
                      </h2>
                      {/* The year stays in view here, with its way out, after
                      the grid has scrolled away. */}
                      {picked && (
                        <button
                          type="button"
                          className={styles.yearChip}
                          aria-label={t`Showing ${picked.year}. Show all years`}
                          onClick={() => pickYear(null)}
                        >
                          {picked.year}
                          <FaXmark aria-hidden="true" />
                        </button>
                      )}
                      <label className={styles.search}>
                        <FaMagnifyingGlass aria-hidden="true" />
                        <input
                          type="search"
                          value={query}
                          placeholder={t`Search tournaments`}
                          aria-label={t`Search tournaments`}
                          onChange={(e) => {
                            setQuery(e.currentTarget.value);
                            setVisible(PAGE_SIZE);
                          }}
                        />
                      </label>
                    </div>

                    {!ready && eventsStatus === "loading" ? (
                      <div className={styles.monthGroup}>
                        <span className={styles.monthLabel}>
                          <Bone w="40px" />
                        </span>
                        <LineBones count={8} />
                      </div>
                    ) : groups.length > 0 ? (
                      groups.map((group) => (
                        <div
                          key={group.month ?? "none"}
                          className={styles.monthGroup}
                        >
                          <h3 className={styles.monthLabel}>
                            {group.month !== null && monthName(group.month)}
                          </h3>
                          <ul className={partStyles.lines}>
                            {group.events.map((event) => (
                              <EventLine
                                key={event.id}
                                event={event}
                                date="day"
                              />
                            ))}
                          </ul>
                        </div>
                      ))
                    ) : (
                      <p className={styles.none}>
                        <Trans>No tournaments match.</Trans>
                      </p>
                    )}

                    {matches.length > visible && (
                      <Button
                        className={styles.showMore}
                        variant="outline"
                        size="lg"
                        onClick={() => setVisible(visible + PAGE_SIZE)}
                      >
                        <Trans>Show more</Trans>
                      </Button>
                    )}
                  </section>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
