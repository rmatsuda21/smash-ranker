import { Fragment, useEffect } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { FaTrophy, FaXmark } from "react-icons/fa6";

import { Spinner } from "@/components/shared/Spinner/Spinner";
import {
  PlacementChip,
  TournamentIcon,
} from "@/components/user/EventRow/EventRow";
import { PLATFORM_LABELS } from "@/consts/platforms";
import type { RecentTournamentMenu as Menu } from "@/hooks/useRecentTournamentMenu";
import {
  useRecentTournamentsStore,
  type RecentTournament,
} from "@/store/recentTournamentsStore";

import styles from "./RecentTournamentMenu.module.scss";

type Props = {
  menu: Menu;
};

// The icon's side, as `$icon` in the styles.
const ICON_SIZE = 32;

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

const Icon = ({ item }: { item: RecentTournament }) =>
  item.iconUrl ? (
    <img
      className={styles.icon}
      src={item.iconUrl}
      alt=""
      loading="lazy"
      // An icon that has since gone leaves the row's text, not a broken image.
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  ) : (
    <span className={cn(styles.icon, styles.noIcon)} aria-hidden="true">
      <FaTrophy />
    </span>
  );

// The tournaments to start from under a URL field: the logged-in user's own
// when the field was given them, then the ones loaded lately (see
// `useRecentTournamentMenu`). Its parent has to be positioned.
export const RecentTournamentMenu = ({ menu }: Props) => {
  const { _, i18n } = useLingui();
  const remove = useRecentTournamentsStore((state) => state.remove);

  // The arrow keys can move past the rows in view.
  const { open, activeIndex, listId } = menu;
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({
      block: "nearest",
    });
  }, [open, activeIndex, listId]);

  if (!menu.open) return null;

  const ownCount = menu.items.filter((row) => row.kind === "own").length;

  return (
    <div
      className={styles.menu}
      // The field closes the list on blur, which would take a row away
      // before a click on it landed.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className={styles.title}>
        {ownCount > 0 ? (
          menu.ownKind === "upcoming" ? (
            <Trans>Your upcoming tournaments</Trans>
          ) : (
            <Trans>Your latest tournaments</Trans>
          )
        ) : (
          <Trans>Recent tournaments</Trans>
        )}
        {menu.disabled && (
          <span className={styles.busy} role="status">
            <Spinner size={12} />
            <Trans>Loading…</Trans>
          </span>
        )}
      </div>
      <ul
        id={menu.listId}
        className={styles.list}
        role="listbox"
        aria-label={_(msg`Recent tournaments`)}
      >
        {menu.items.map((row, index) => {
          const rowProps = {
            id: `${menu.listId}-${index}`,
            className: cn(styles.row, {
              [styles.active]: index === menu.activeIndex,
              [styles.disabled]: menu.disabled,
            }),
            "aria-disabled": menu.disabled,
            role: "option",
            "aria-selected": index === menu.activeIndex,
            onMouseMove: () => {
              if (index !== menu.activeIndex) menu.setActiveIndex(index);
            },
            onClick: () => menu.pick(row),
          };

          if (row.kind === "own") {
            const { event } = row;
            return (
              <li key={`own:${event.id}`} {...rowProps}>
                <span className={styles.ownIcon}>
                  <TournamentIcon event={event} size={ICON_SIZE} />
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{event.tournament.name}</span>
                  <span className={styles.meta}>
                    {[event.name, formatDate(event.day, i18n.locale)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <PlacementChip event={event} className={styles.placement} />
              </li>
            );
          }

          const { item } = row;
          const name = item.tournamentName || item.eventName;
          const meta = [
            item.tournamentName ? item.eventName : "",
            formatDate(item.date, i18n.locale),
            PLATFORM_LABELS[item.platform],
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <Fragment key={`${item.platform}:${item.slug}`}>
              {/* The recent ones start here, under the user's own. */}
              {index === ownCount && ownCount > 0 && (
                <li
                  className={cn(styles.title, styles.sectionTitle)}
                  role="presentation"
                >
                  <Trans>Recently loaded</Trans>
                </li>
              )}
              <li {...rowProps}>
                <Icon item={item} />
                <span className={styles.text}>
                  <span className={styles.name}>{name}</span>
                  <span className={styles.meta}>{meta}</span>
                </span>
                <button
                  type="button"
                  className={styles.remove}
                  tabIndex={-1}
                  aria-label={_(msg`Remove ${name} from recent tournaments`)}
                  title={_(msg`Remove`)}
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(item.platform, item.slug);
                  }}
                >
                  <FaXmark aria-hidden="true" />
                </button>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </div>
  );
};
