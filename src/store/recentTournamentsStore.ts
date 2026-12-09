import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Platform } from "@/consts/platforms";
import { safeLocalStorage } from "@/utils/safeStorage";

// An event a tool loaded: enough to name it in a list and load it again.
export type RecentTournament = {
  platform: Platform;
  // The event's slug, as `detectPlatformAndSlug` reads it from a link.
  slug: string;
  tournamentName: string;
  eventName: string;
  // A remote address only: a stored image (`/idb-images/…`) can be removed.
  iconUrl?: string;
  // The event's date, ISO.
  date?: string;
  loadedAt: number;
};

export type RecentTournamentInput = Omit<RecentTournament, "loadedAt">;

// An entry is about 500 bytes of JSON (most of it the icon's address), so
// the whole list is about 10 KB of localStorage's 5 MB. A tool shows the newest `RECENT_TOURNAMENTS_SHOWN`
// of the ones it can load; the rest is there for tools that load fewer
// platforms.
export const RECENT_TOURNAMENTS_KEPT = 20;
export const RECENT_TOURNAMENTS_SHOWN = 10;

const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 500;

const STORAGE_KEY = "recent-tournaments";

interface RecentTournamentsState {
  items: RecentTournament[];
  remember: (entry: RecentTournamentInput) => void;
  remove: (platform: Platform, slug: string) => void;
}

const isSame = (
  item: { platform: Platform; slug: string },
  platform: Platform,
  slug: string,
) => item.platform === platform && item.slug === slug;

const isRemoteUrl = (url: string | undefined): url is string =>
  !!url && /^https?:\/\//i.test(url) && url.length <= MAX_URL_LENGTH;

// One list for every tool: an event loaded in one is usually wanted in the
// next (its graphic, then its thumbnails), newest first, one entry an event.
export const useRecentTournamentsStore = create<RecentTournamentsState>()(
  persist(
    (set, get) => ({
      items: [],
      remember: (entry) => {
        const tournamentName = entry.tournamentName
          .trim()
          .slice(0, MAX_NAME_LENGTH);
        const eventName = entry.eventName.trim().slice(0, MAX_NAME_LENGTH);
        // Nothing to show but the link: not worth a row.
        if (!tournamentName && !eventName) return;

        const { items } = get();
        const previous = items.find((item) =>
          isSame(item, entry.platform, entry.slug),
        );
        const next: RecentTournament = {
          platform: entry.platform,
          slug: entry.slug,
          tournamentName,
          eventName,
          // Not every tool gets the icon; keep the one another tool found.
          iconUrl: isRemoteUrl(entry.iconUrl)
            ? entry.iconUrl
            : previous?.iconUrl,
          date: entry.date || previous?.date,
          loadedAt: Date.now(),
        };
        set({
          items: [next, ...items.filter((item) => item !== previous)].slice(
            0,
            RECENT_TOURNAMENTS_KEPT,
          ),
        });
      },
      remove: (platform, slug) =>
        set({
          items: get().items.filter((item) => !isSame(item, platform, slug)),
        }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
);

// For the loaders, which run outside React's render.
export const rememberTournament = (entry: RecentTournamentInput) =>
  useRecentTournamentsStore.getState().remember(entry);

// A load in another tab shows up here too, and this tab's next load does
// not write over it.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      void useRecentTournamentsStore.persist.rehydrate();
    }
  });
}
