import { useCallback, useSyncExternalStore } from "react";

// Whether a CSS media query matches, kept up to date. Read synchronously on
// the first render, so a layout that depends on it never flashes the other
// branch. The one exception is a page that was rendered at build time: it is
// taken over as it was rendered, with nothing matching, and corrected at
// once, so **what such a page lays out by screen size has to be in CSS.**
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    // With no browser (a page rendered at build time) nothing matches; the
    // app taking that HTML over starts from the same answer.
    () => false,
  );
};
