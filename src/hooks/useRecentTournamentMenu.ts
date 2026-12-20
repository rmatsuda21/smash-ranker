import { useId, useMemo, useState } from "react";

import type { Platform } from "@/consts/platforms";
import {
  RECENT_TOURNAMENTS_SHOWN,
  useRecentTournamentsStore,
  type RecentTournament,
} from "@/store/recentTournamentsStore";
import type { UserEvent } from "@/types/user/UserEvent";
import { logEvent } from "@/utils/observability/log";

// How many of the user's own tournaments lead the list.
const OWN_EVENTS_SHOWN = 5;

// A row of the list: one of the logged-in user's own events, or an event a
// tool loaded lately.
export type TournamentMenuRow =
  | { kind: "own"; event: UserEvent }
  | { kind: "recent"; item: RecentTournament };

type Options = {
  // What is in the URL field, and whether a tool could load it.
  url: string;
  isValid: boolean;
  // A load is under way: the list can be read but nothing in it picked, so
  // one load is not started over another (each costs start.gg requests).
  isFetching: boolean;
  // The platforms the tool loads; every platform when left out.
  platforms?: readonly Platform[];
  // The tool, for analytics.
  surface: string;
  onPick: (item: RecentTournament) => void;
  // The logged-in user's own events (start.gg), listed above the recent
  // ones, and what picking one does. Both or neither.
  ownEvents?: readonly UserEvent[];
  onPickOwn?: (event: UserEvent) => void;
  // Whether those are events they played or ones still to come, for the
  // list's heading.
  ownKind?: "past" | "upcoming";
};

const matchesOwn = (event: UserEvent, text: string) =>
  event.tournament.name.toLowerCase().includes(text) ||
  event.name.toLowerCase().includes(text) ||
  event.slug.toLowerCase().includes(text);

const matches = (item: RecentTournament, text: string) =>
  item.tournamentName.toLowerCase().includes(text) ||
  item.eventName.toLowerCase().includes(text) ||
  item.slug.toLowerCase().includes(text);

// The list of tournaments under a URL field (the user's own, then the ones
// loaded lately): when it is
// open, what it holds and how the keyboard moves through it. The field
// spreads `inputProps` on its input and calls `handleFocus`, `handleBlur`,
// `handleEdit` and `handleKeyDown` from its own handlers.
export const useRecentTournamentMenu = ({
  url,
  isValid,
  isFetching,
  platforms,
  surface,
  onPick,
  ownEvents,
  onPickOwn,
  ownKind = "past",
}: Options) => {
  const all = useRecentTournamentsStore((state) => state.items);
  const listId = useId();
  const [focused, setFocused] = useState(false);
  // A field keeps the link it loaded last. Until that is typed over, it is
  // not a search: focusing the field shows the whole list.
  const [edited, setEdited] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const text = edited ? url.trim().toLowerCase() : "";
  const items = useMemo<TournamentMenuRow[]>(() => {
    const own = (ownEvents ?? [])
      .filter((event) => !text || matchesOwn(event, text))
      .slice(0, OWN_EVENTS_SHOWN);
    // An event of the user's own is listed once, as theirs.
    const ownSlugs = new Set(own.map((event) => event.slug));
    const recent = all
      .filter((item) => !platforms || platforms.includes(item.platform))
      .filter(
        (item) => !(item.platform === "startgg" && ownSlugs.has(item.slug)),
      )
      .filter((item) => !text || matches(item, text))
      .slice(0, RECENT_TOURNAMENTS_SHOWN);
    return [
      ...own.map((event) => ({ kind: "own" as const, event })),
      ...recent.map((item) => ({ kind: "recent" as const, item })),
    ];
  }, [all, ownEvents, platforms, text]);

  // A link pasted or typed in full is on its way to Load, not a search.
  const open =
    focused && !dismissed && !(edited && isValid) && items.length > 0;
  const active = open && activeIndex < items.length ? activeIndex : -1;

  const pick = (row: TournamentMenuRow) => {
    if (isFetching) return;
    setDismissed(true);
    setEdited(false);
    setActiveIndex(-1);
    if (row.kind === "own") {
      // The field's owner logs this one: it knows which tool the link is.
      onPickOwn?.(row.event);
      return;
    }
    logEvent("recent_tournament_pick", {
      tournament_platform: row.item.platform,
      surface,
    });
    onPick(row.item);
  };

  // True when the key was the list's, so the field leaves it alone.
  const handleKeyDown = (event: React.KeyboardEvent): boolean => {
    if (!open || event.nativeEvent.isComposing) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // One past either end is the field itself.
      const count = items.length + 1;
      setActiveIndex(((active + 1 + step + count) % count) - 1);
      return true;
    }
    if (event.key === "Escape") {
      setDismissed(true);
      return true;
    }
    if (event.key === "Enter" && (active >= 0 || isFetching)) {
      // During a load Enter is the list's too, so the field does not start
      // another one.
      event.preventDefault();
      if (active >= 0) pick(items[active]);
      return true;
    }
    return false;
  };

  return {
    open,
    disabled: isFetching,
    ownKind,
    items,
    activeIndex: active,
    listId,
    setActiveIndex,
    pick,
    handleKeyDown,
    handleFocus: () => {
      setFocused(true);
      setEdited(false);
      setDismissed(false);
      setActiveIndex(-1);
    },
    handleBlur: () => setFocused(false),
    handleEdit: () => {
      setEdited(true);
      setDismissed(false);
      setActiveIndex(-1);
    },
    inputProps: {
      role: "combobox",
      "aria-autocomplete": "list",
      "aria-expanded": open,
      "aria-controls": open ? listId : undefined,
      "aria-activedescendant": active >= 0 ? `${listId}-${active}` : undefined,
    } as const,
  };
};

export type RecentTournamentMenu = ReturnType<typeof useRecentTournamentMenu>;
