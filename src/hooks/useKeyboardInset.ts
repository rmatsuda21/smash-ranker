import { useCallback, useSyncExternalStore } from "react";

// Smaller differences are a browser's own bars coming and going.
const MIN_KEYBOARD = 100;

const readInset = (): number => {
  const viewport = window.visualViewport;
  // Zoomed in, the visible part is smaller for another reason.
  if (!viewport || Math.abs(viewport.scale - 1) > 0.01) return 0;
  const covered = window.innerHeight - viewport.offsetTop - viewport.height;
  return covered > MIN_KEYBOARD ? Math.round(covered) : 0;
};

/** How much of the foot of the page a phone's on-screen keyboard covers, in
 *  pixels. For something fixed to the foot of the screen; a page that lays
 *  itself out above the keyboard uses `useVirtualKeyboard`. Always 0 where the
 *  page is resized for the keyboard, as on Android: nothing is covered. */
export const useKeyboardInset = (enabled: boolean): number => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const viewport = window.visualViewport;
      if (!enabled || !viewport) return () => {};
      viewport.addEventListener("resize", onChange);
      viewport.addEventListener("scroll", onChange);
      return () => {
        viewport.removeEventListener("resize", onChange);
        viewport.removeEventListener("scroll", onChange);
      };
    },
    [enabled],
  );
  return useSyncExternalStore(subscribe, () => (enabled ? readInset() : 0));
};
