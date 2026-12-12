import type { ReactNode } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";
import { FaChevronRight, FaTrophy } from "react-icons/fa6";

import { ToolArt, type ToolArtKind } from "@/components/home/ToolArt/ToolArt";
import {
  PlacementChip,
  TournamentIcon,
} from "@/components/user/EventRow/EventRow";
import { RECENT_EVENTS_FETCHED } from "@/consts/home";
import { PLATFORM_LABELS, slugToUrl, type Platform } from "@/consts/platforms";
import { useUserEvents } from "@/hooks/user/useUserEvents";
import { useAuthUser } from "@/store/authStore";
import {
  useRecentTournamentsStore,
  type RecentTournament,
} from "@/store/recentTournamentsStore";
import type { UserEvent } from "@/types/user/UserEvent";
import {
  logToolLinkClick,
  type ToolLinkTool,
} from "@/utils/analytics/toolLinkClick";
import { logEvent } from "@/utils/observability/log";
import { toolLinkUrl } from "@/utils/user/toolLinks";

import styles from "./ToolLanding.module.scss";

// How many tournaments each list offers: a start, not a browser. The URL
// field's own menu and the profile have the rest.
const MAX_ROWS = 4;
const SKELETON_ROWS = 3;

type Props = {
  // The home page's drawing of the tool, so the page reads as the card that
  // led here.
  art: ToolArtKind;
  title: ReactNode;
  description: ReactNode;
  // What happens from here, in order: the tool's panes in a few words each.
  steps: ReactNode[];
  // The platforms the tool loads.
  platforms: readonly Platform[];
  // Which of the logged-in user's events are worth offering: the ones still
  // to come (a prediction) or the ones they played (a recap).
  events: "upcoming" | "past";
  // The tool, for analytics.
  tool: ToolLinkTool;
  surface: string;
  fetching: boolean;
  // Loads a tournament. `event` is the user's own event when the pick was one.
  onLoad: (url: string, event?: UserEvent) => void;
  // The URL field, and under it whatever the load has to say.
  children: ReactNode;
};

const formatDate = (
  date: string | number | null | undefined,
  locale: string,
): string => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    parsed,
  );
};

const RecentIcon = ({ item }: { item: RecentTournament }) => (
  <span className={styles.recentIcon} aria-hidden="true">
    {item.iconUrl ? (
      <img
        src={item.iconUrl}
        alt=""
        loading="lazy"
        // An icon that has since gone leaves the trophy, not a broken image.
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    ) : null}
    <FaTrophy />
  </span>
);

// What a tool shows before it has a tournament: what it makes, the URL
// field, and tournaments to start from in one click (the user's own from
// start.gg, then the ones loaded lately in any tool). Shared by `/predict`
// and `/results`.
export const ToolLanding = ({
  art,
  title,
  description,
  steps,
  platforms,
  events: wanted,
  tool,
  surface,
  fetching,
  onLoad,
  children,
}: Props) => {
  const { i18n } = useLingui();
  const user = useAuthUser();
  // The same request as the home page's list, so arriving from there costs
  // nothing.
  const { events, status } = useUserEvents({
    perPage: RECENT_EVENTS_FETCHED,
    maxPages: 1,
  });
  const recentItems = useRecentTournamentsStore((state) => state.items);

  const now = Date.now();
  const mine = (
    wanted === "upcoming"
      ? events
          .filter((e) => e.startAt !== null && e.startAt > now)
          // Newest first as fetched: the soonest goes on top.
          .reverse()
      : events.filter(
          (e) => (e.startAt === null || e.startAt <= now) && e.entrantId,
        )
  ).slice(0, MAX_ROWS);
  const mineLoading = !!user && status === "loading" && events.length === 0;

  const mineSlugs = new Set(mine.map((e) => e.slug));
  const recent = recentItems
    .filter((item) => platforms.includes(item.platform))
    .filter((item) => !mineSlugs.has(item.slug))
    .slice(0, MAX_ROWS);

  const hasSide = !!user || recent.length > 0;

  const pickEvent = (event: UserEvent) => {
    logToolLinkClick(tool, "landing");
    onLoad(toolLinkUrl(event.slug), event);
  };
  const pickRecent = (item: RecentTournament) => {
    logEvent("recent_tournament_pick", {
      tournament_platform: item.platform,
      surface,
    });
    onLoad(slugToUrl(item.platform, item.slug));
  };

  return (
    <div className={styles.root}>
      <div className={cn(styles.inner, hasSide && styles.split)}>
        <section className={styles.hero}>
          {/* The drawing plays while its parent is hovered. */}
          <div className={styles.art}>
            <ToolArt kind={art} />
          </div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
          <div className={styles.load}>{children}</div>
          <p className={styles.platforms}>
            {platforms.map((platform) => (
              <span key={platform}>{PLATFORM_LABELS[platform]}</span>
            ))}
          </p>
        </section>

        {hasSide && (
          <aside className={styles.side} aria-busy={mineLoading}>
            {user && (
              <section className={styles.group}>
                <h2 className={styles.groupTitle}>
                  {wanted === "upcoming" ? (
                    <Trans>Your upcoming tournaments</Trans>
                  ) : (
                    <Trans>Your latest tournaments</Trans>
                  )}
                </h2>
                {mineLoading ? (
                  <div className={styles.list} aria-hidden="true">
                    {[...Array(SKELETON_ROWS).keys()].map((i) => (
                      <div key={i} className={styles.skeletonRow} />
                    ))}
                  </div>
                ) : mine.length > 0 ? (
                  <ul className={styles.list}>
                    {mine.map((event) => (
                      <li key={event.id}>
                        <button
                          type="button"
                          className={styles.row}
                          disabled={fetching}
                          onClick={() => pickEvent(event)}
                        >
                          <TournamentIcon event={event} size={36} />
                          <span className={styles.rowText}>
                            <span className={styles.rowName}>
                              {event.tournament.name}
                            </span>
                            <span className={styles.rowMeta}>
                              {[
                                event.name,
                                formatDate(event.startAt, i18n.locale),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          {wanted === "past" && <PlacementChip event={event} />}
                          <FaChevronRight
                            className={styles.rowArrow}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.note}>
                    {status === "error" ? (
                      <Trans>
                        Couldn't reach start.gg for your tournaments. Try again
                        in a bit.
                      </Trans>
                    ) : wanted === "upcoming" ? (
                      <Trans>
                        Nothing coming up on your start.gg account. Paste any
                        tournament's link to predict it.
                      </Trans>
                    ) : (
                      <Trans>
                        No finished tournaments on your start.gg account yet.
                        Paste any event's link to recap a player's run.
                      </Trans>
                    )}
                  </p>
                )}
              </section>
            )}

            {recent.length > 0 && (
              <section className={styles.group}>
                <h2 className={styles.groupTitle}>
                  <Trans>Recently loaded</Trans>
                </h2>
                <ul className={styles.list}>
                  {recent.map((item) => (
                    <li key={`${item.platform}:${item.slug}`}>
                      <button
                        type="button"
                        className={styles.row}
                        disabled={fetching}
                        onClick={() => pickRecent(item)}
                      >
                        <RecentIcon item={item} />
                        <span className={styles.rowText}>
                          <span className={styles.rowName}>
                            {item.tournamentName || item.eventName}
                          </span>
                          <span className={styles.rowMeta}>
                            {[
                              item.tournamentName ? item.eventName : "",
                              formatDate(item.date, i18n.locale),
                              PLATFORM_LABELS[item.platform],
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                        <FaChevronRight
                          className={styles.rowArrow}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        )}

        {/* After the tournaments on a phone, under the field beside them. */}
        <ol className={styles.steps}>
          {steps.map((step, i) => (
            <li key={i} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};
