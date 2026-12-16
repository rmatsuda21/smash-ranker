import { useCanvasStore } from "@/store/canvasStore";
import { useFontStore } from "@/store/fontStore";

import { collectDesignFontWeights } from "./designWeights";
import { loadFamily } from "./fontLoader";

const MAX_WAIT_MS = 2000;

/**
 * Every character outside ASCII (which is always loaded) anywhere in the
 * given values, each once and in a fixed order. Walks whole objects rather
 * than known fields, so it can name more than is drawn but never less.
 */
export const collectCharacters = (...values: unknown[]): string =>
  [...new Set(JSON.stringify(values))]
    .filter((char) => char > "\u007f")
    .sort()
    .join("");

/**
 * Loads what the ranker's font needs to draw `values`, before they are put on
 * the graphic: otherwise their characters would first show in another font.
 * Gives up waiting after a moment; the canvas redraws when they arrive.
 */
export const preloadGraphicText = async (
  ...values: unknown[]
): Promise<void> => {
  const { selectedFont } = useFontStore.getState();
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    loadFamily(
      selectedFont,
      collectDesignFontWeights(useCanvasStore.getState().design),
      collectCharacters(values),
    ).catch(() => {
      /* reported by `loadFamily`; the canvas falls back on its own */
    }),
    new Promise((resolve) => {
      timer = setTimeout(resolve, MAX_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);
};
