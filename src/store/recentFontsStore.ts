import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { safeLocalStorage } from "@/utils/safeStorage";

const KEPT = 6;

interface RecentFontsState {
  families: string[];
  remember: (family: string) => void;
}

/** The fonts picked last in any tool, newest first. */
export const useRecentFontsStore = create<RecentFontsState>()(
  persist(
    (set, get) => ({
      families: [],
      remember: (family) =>
        set({
          families: [
            family,
            ...get().families.filter((other) => other !== family),
          ].slice(0, KEPT),
        }),
    }),
    {
      name: "recent-fonts",
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
);
