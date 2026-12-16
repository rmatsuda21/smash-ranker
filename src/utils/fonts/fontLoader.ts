import { useFontStore } from "@/store/fontStore";
import { logWarning } from "@/utils/observability/log";

import { fontsourceCanvasCssUrl } from "./fontsourceUrls";
import { pickClosestWeight } from "./weightFallback";

// Always loaded with a font: what Konva measures lines from, and what nearly
// every text is made of. Anything else is asked for through `text`.
const BASIC_TEXT = Array.from({ length: 95 }, (_, i) =>
  String.fromCharCode(32 + i),
).join("");

const inflight = new Map<string, Promise<void>>();
// Families outside the catalog, where per-weight tracking isn't possible.
const fullyLoaded = new Set<string>();
// Catalog families that can be drawn, at least in basic Latin.
const loadedFamilies = new Set<string>();
const customFamilies = new Map<string, number[]>();

const whenCatalogReady = (): Promise<void> => {
  const store = useFontStore.getState();
  if (!store.fetching) return Promise.resolve();
  return new Promise((resolve) => {
    const unsub = useFontStore.subscribe((state) => {
      if (!state.fetching) {
        unsub();
        resolve();
      }
    });
  });
};

const stylesheets = new Map<string, Promise<void>>();

const injectCanvasCss = (cssUrl: string): Promise<void> => {
  const existing = stylesheets.get(cssUrl);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = cssUrl;
    link.onload = () => resolve();
    link.onerror = () => {
      // Out of the way, so the next call tries again.
      link.remove();
      stylesheets.delete(cssUrl);
      reject(new Error(`Failed to load ${cssUrl}`));
    };
    document.head.appendChild(link);
  });
  stylesheets.set(cssUrl, promise);
  return promise;
};

const findFontMeta = (family: string) => {
  const fonts = useFontStore.getState().fonts;
  return Array.from(fonts).find((f) => f.fontFamily === family);
};

export const isLoaded = (family: string): boolean => {
  if (!family) return false;
  if (customFamilies.has(family)) return true;
  return fullyLoaded.has(family) || loadedFamilies.has(family);
};

export const getWeights = (family: string): number[] => {
  const custom = customFamilies.get(family);
  if (custom) return custom;
  const meta = findFontMeta(family);
  return meta?.weights ?? [400];
};

export const pickWeight = (family: string, requested: number): number =>
  pickClosestWeight(requested, getWeights(family));

// The weight a design is asking for, before snapping to what the family
// ships. Designs carry weight either as `fontWeight` or, in older ones,
// inside the `fontStyle` shorthand.
export const resolveRequestedWeight = (
  fontWeight: number | string | undefined,
  fontStyleRaw: string | undefined,
): number => {
  const styleLower = fontStyleRaw?.toLowerCase() ?? "";

  if (typeof fontWeight === "number") return fontWeight;
  if (typeof fontWeight === "string" && /^\d+$/.test(fontWeight)) {
    return Number.parseInt(fontWeight, 10);
  }
  if (fontStyleRaw && /^\d+$/.test(fontStyleRaw)) {
    return Number.parseInt(fontStyleRaw, 10);
  }
  if (
    styleLower === "bold" ||
    styleLower === "italic bold" ||
    styleLower === "bold italic"
  ) {
    return 700;
  }
  return 400;
};

// Compose a Konva-compatible `fontStyle` string from a design's separate
// fontWeight/fontStyle fields, snapping the requested weight to the closest
// weight the font family actually ships. Konva's `fontStyle` accepts the CSS
// shorthand `[<style>] <weight>` (e.g. `"italic 600"` or `"500"`).
export const composeFontStyle = (
  family: string,
  fontWeight: number | string | undefined,
  fontStyleRaw: string | undefined,
): string => {
  const styleLower = fontStyleRaw?.toLowerCase() ?? "";
  const isItalic =
    styleLower.includes("italic") || styleLower.includes("oblique");

  const picked = pickWeight(
    family,
    resolveRequestedWeight(fontWeight, fontStyleRaw),
  );
  return isItalic ? `italic ${picked}` : `${picked}`;
};

export const registerCustomFamily = (
  family: string,
  weights: number[] = [400],
): void => {
  customFamilies.set(family, weights);
  fullyLoaded.add(family);
};

export const unregisterCustomFamily = (family: string): void => {
  customFamilies.delete(family);
  fullyLoaded.delete(family);
  loadedFamilies.delete(family);
};

// Has the browser fetch the files that hold `text`, so Konva can measure and
// paint with correct metrics. Files already loaded are not fetched again.
const loadFaces = async (
  family: string,
  weights: number[],
  text: string,
): Promise<void> => {
  const fonts =
    weights.length > 0
      ? weights.map((weight) => `${weight} 16px "${family}"`)
      : [`16px "${family}"`];

  await Promise.all(
    fonts.map((font) =>
      document.fonts.load(font, text).catch(() => {
        /* one file that fails shouldn't block the rest */
      }),
    ),
  );
};

// A font that fails to load leaves the canvas on fallback metrics. Each
// family is reported once per page load, so a Fontsource or jsDelivr outage
// shows up without one warning per render.
const reportedFontFailures = new Set<string>();

export const reportFontFailure = (
  family: string,
  error: unknown,
  stage: "load" | "custom" | "catalog",
) => {
  const key = `${stage}:${family}`;
  if (reportedFontFailures.has(key)) return;
  reportedFontFailures.add(key);
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  logWarning("font load failed", {
    area: "fonts",
    family,
    stage,
    error: error instanceof Error ? error.message : String(error),
  });
};

/**
 * Loads a font family for canvas use.
 *
 * Pass `requestedWeights` (see `collectDesignFontWeights`) to fetch only the
 * weights a design uses; each is snapped to the closest weight the family
 * ships, matching what `composeFontStyle` picks at render time. Omit it to
 * load every weight, for surfaces where the user can pick any weight.
 *
 * Fonts come in small files by character, and only basic Latin is loaded by
 * default. Pass the characters about to be drawn as `text` (see
 * `collectCharacters`); one that was not asked for shows in a fallback font
 * until the browser has fetched it. Nothing is fetched twice.
 */
export const loadFamily = (
  family: string,
  requestedWeights?: number[],
  text = "",
): Promise<void> => {
  if (!family) return Promise.resolve();
  if (customFamilies.has(family)) return Promise.resolve();

  const weightsKey = requestedWeights
    ? [...new Set(requestedWeights)].sort((a, b) => a - b).join(",")
    : "*";
  const inflightKey = `${family}|${weightsKey}|${text}`;

  const existing = inflight.get(inflightKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      await whenCatalogReady();

      if (customFamilies.has(family)) return;

      const meta = findFontMeta(family);
      const id = meta?.id;
      if (!meta || !id) {
        // Family isn't in the Fontsource catalog (custom font without
        // registration, or unknown family). Best-effort: wait for whatever
        // FontFaces are already declared.
        if (fullyLoaded.has(family)) return;
        await loadFaces(family, [], BASIC_TEXT + text);
        fullyLoaded.add(family);
        return;
      }

      const wanted = requestedWeights
        ? [
            ...new Set(
              requestedWeights.map((w) => pickClosestWeight(w, meta.weights)),
            ),
          ]
        : meta.weights;

      await Promise.all(
        wanted.map((weight) =>
          injectCanvasCss(fontsourceCanvasCssUrl(id, weight)),
        ),
      );
      await loadFaces(family, wanted, BASIC_TEXT + text);
      loadedFamilies.add(family);
    } catch (error) {
      reportFontFailure(family, error, "load");
      throw error;
    }
  })();

  inflight.set(inflightKey, promise);
  // `finally` returns a promise of its own, which rejects with the load: the
  // caller hears of the failure through `promise`, so this one is swallowed.
  promise.finally(() => inflight.delete(inflightKey)).catch(() => {});
  return promise;
};
