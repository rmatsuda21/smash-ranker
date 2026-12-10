import type { Design } from "@/types/top8/Design";
import type {
  GradientColorStop,
  GradientConfig,
  LinearGradientConfig,
} from "@/types/top8/Gradient";
import { MIN_GRADIENT_STOPS } from "@/utils/top8/gradientStops";
import { resolveColor } from "@/utils/top8/resolveColor";
import { colorStringToRgba } from "@/utils/top8/rgbStringToHex";

// A gradient fill in the studio. Its stops are its own, or, when someone
// using the template may change them in the Ranker, an entry of the
// design's gradient palette that the fill names (`paletteId`), as on
// Kagaribi's cards.

export type GradientKind = GradientConfig["type"];

/** The palette entry a fill draws its stops from, if it has a usable one. */
export const linkedGradient = (
  fill: GradientConfig,
  gradientPalette: Design["gradientPalette"],
) => {
  const entry = fill.paletteId ? gradientPalette?.[fill.paletteId] : undefined;
  return entry && entry.colorStops.length >= MIN_GRADIENT_STOPS
    ? entry
    : undefined;
};

/** Stops with palette keys turned into the colors they stand for: the
 *  gradient editor and the gradient palette hold plain colors only. */
export const literalStops = (
  stops: GradientColorStop[],
  palette: Design["colorPalette"],
): GradientColorStop[] =>
  stops.map((stop) => ({
    ...stop,
    color: resolveColor(stop.color, palette) ?? stop.color,
  }));

/** The gradient a solid fill starts as: a fade into that color, top to
 *  bottom. */
export const gradientFromColor = (color: string): LinearGradientConfig => {
  const { r, g, b } = colorStringToRgba(color);
  return {
    type: "linear",
    angle: 180,
    colorStops: [
      { position: 0, color: `rgba(${r}, ${g}, ${b}, 0)` },
      { position: 1, color },
    ],
  };
};

/** The same stops as another kind of gradient. */
export const withGradientKind = (
  fill: GradientConfig,
  type: GradientKind,
): GradientConfig => {
  const { colorStops, paletteId } = fill;
  const shared = paletteId ? { colorStops, paletteId } : { colorStops };
  if (type === "linear") return { ...shared, type, angle: 180 };
  if (type === "angular") return { ...shared, type, angle: 0 };
  return { ...shared, type };
};

export const newGradientId = (gradientPalette: Design["gradientPalette"]) => {
  let id: string;
  do {
    id = `gradient-${Math.random().toString(36).slice(2, 8)}`;
  } while (gradientPalette?.[id]);
  return id;
};

const collectGradientIds = (value: unknown, found: Set<string>) => {
  if (Array.isArray(value)) {
    for (const item of value) collectGradientIds(item, found);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      if (key === "paletteId" && typeof item === "string") found.add(item);
      else collectGradientIds(item, found);
    }
  }
};

/**
 * The design without the gradient palette entries nothing draws any more
 * (their shape was removed, or stopped sharing its gradient): the Ranker
 * would list each as a gradient to edit that changes nothing.
 */
export const pruneGradients = (design: Design): Design => {
  const { gradientPalette } = design;
  if (!gradientPalette) return design;

  const used = new Set<string>();
  collectGradientIds(
    [design.basePlayer, design.players, design.tournament, design.background],
    used,
  );
  const kept = Object.entries(gradientPalette).filter(([id]) => used.has(id));
  if (kept.length === Object.keys(gradientPalette).length) return design;

  return { ...design, gradientPalette: Object.fromEntries(kept) };
};
