import { type CSSProperties, useEffect, useState } from "react";

import type { Font } from "@/store/fontStore";
import { isNameReadable } from "@/utils/fonts/fontSearch";
import {
  isPreviewReady,
  loadPreviewFont,
  previewFamily,
} from "@/utils/fonts/previewFont";

// After this long a font's name is shown in the app's own font.
const MAX_WAIT_MS = 1500;

type Settled = { id: string; ready: boolean };

/**
 * What draws a font's name in the font. The name is to be hidden while
 * `waiting`, so it appears once and never changes font in front of the user;
 * a preview that arrives after that is for the next time.
 *
 * `delay` holds the request back, for rows that may only be scrolled past.
 */
export const useFontPreview = (
  font: Font | undefined,
  delay = 0,
): { waiting: boolean; style?: CSSProperties } => {
  // Fonts with no id are the user's own, already loaded under their name.
  const id = font && isNameReadable(font) ? font.id : undefined;
  const weights = font?.weights;
  const [settled, setSettled] = useState<Settled | null>(() =>
    id && isPreviewReady(id) ? { id, ready: true } : null,
  );
  const current = settled?.id === id ? settled : null;

  useEffect(() => {
    if (!id || !weights) return;
    let cancelled = false;
    const settle = (ready: boolean) => {
      if (cancelled) return;
      setSettled((prev) => (prev?.id === id ? prev : { id, ready }));
    };
    if (isPreviewReady(id)) {
      settle(true);
      return;
    }

    const start = setTimeout(() => {
      loadPreviewFont(id, weights).then(
        () => settle(true),
        () => settle(false),
      );
    }, delay);
    const giveUp = setTimeout(() => settle(false), delay + MAX_WAIT_MS);
    return () => {
      cancelled = true;
      clearTimeout(start);
      clearTimeout(giveUp);
    };
  }, [id, weights, delay]);

  if (font?.isCustom) {
    return {
      waiting: false,
      style: { fontFamily: `"${font.fontFamily}", sans-serif` },
    };
  }
  if (!id) return { waiting: false };
  return {
    waiting: !current,
    style: current?.ready
      ? { fontFamily: `"${previewFamily(id)}", sans-serif` }
      : undefined,
  };
};
