import { useId, useMemo, useState } from "react";

import type { Platform } from "@/consts/platforms";
import {
  RECENT_TOURNAMENTS_SHOWN,
  useRecentTournamentsStore,
  type RecentTournament,
} from "@/store/recentTournamentsStore";
import { logEvent } from "@/utils/observability/log";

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
};

const matches = (item: RecentTournament, text: string) =>
  item.tournamentName.toLowerCase().includes(text) ||
  item.eventName.toLowerCase().includes(text) ||
  item.slug.toLowerCase().includes(text);

// The list of recently loaded tournaments under a URL field: when it is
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
  const items = useMemo(
    () =>
      all
        .filter((item) => !platforms || platforms.includes(item.platform))
        .filter((item) => !text || matches(item, text))
        .slice(0, RECENT_TOURNAMENTS_SHOWN),
    [all, platforms, text],
  );

  // A link pasted or typed in full is on its way to Load, not a search.
  const open =
    focused && !dismissed && !(edited && isValid) && items.length > 0;
  const active = open && activeIndex < items.length ? activeIndex : -1;

  const pick = (item: RecentTournament) => {
    if (isFetching) return;
    logEvent("recent_tournament_pick", {
      tournament_platform: item.platform,
      surface,
    });
    setDismissed(true);
    setEdited(false);
    setActiveIndex(-1);
    onPick(item);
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
