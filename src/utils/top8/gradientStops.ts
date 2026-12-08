import type { GradientColorStop } from "@/types/top8/Gradient";
import { colorStringToRgba } from "@/utils/top8/rgbStringToHex";

// Pure helpers for the gradients a user edits (`Design.gradientPalette`):
// what the canvas draws, what the editor's bar shows, and the edits.

export const MIN_GRADIENT_STOPS = 2;
export const MAX_GRADIENT_STOPS = 6;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const toHex = (value: number) =>
  Math.round(Math.max(0, Math.min(255, value)))
    .toString(16)
    .padStart(2, "0");

/**
 * Edited stops as they are drawn: in order of position, and with each fully
 * transparent stop taking the hue of the nearest stop that has one. A canvas
 * blends straight between stops, so "transparent" kept as transparent black
 * would put grey into the fade towards any other colour.
 */
export const prepareEditedStops = (
  stops: GradientColorStop[],
): GradientColorStop[] => {
  const sorted = stops
    .map((stop) => ({ ...stop, position: clamp01(stop.position) }))
    .sort((a, b) => a.position - b.position);
  const parsed = sorted.map((stop) => colorStringToRgba(stop.color));

  return sorted.map((stop, index) => {
    if (parsed[index].a > 0) return stop;

    let nearest: number | null = null;
    parsed.forEach((color, other) => {
      if (color.a === 0) return;
      const distance = Math.abs(sorted[other].position - stop.position);
      if (
        nearest === null ||
        distance < Math.abs(sorted[nearest].position - stop.position)
      ) {
        nearest = other;
      }
    });
    if (nearest === null) return stop;

    const { r, g, b } = parsed[nearest];
    return { ...stop, color: `rgba(${r}, ${g}, ${b}, 0)` };
  });
};

/** A CSS gradient of the stops running left to right, for the editor's bar. */
export const stopsToCss = (stops: GradientColorStop[]): string =>
  `linear-gradient(to right, ${prepareEditedStops(stops)
    .map((stop) => `${stop.color} ${(stop.position * 100).toFixed(1)}%`)
    .join(", ")})`;

/** The colour the gradient has at a position, as #rrggbbaa: what a stop
 *  added there starts as, so adding one changes nothing until it is edited. */
export const colorAt = (
  stops: GradientColorStop[],
  position: number,
): string => {
  const sorted = prepareEditedStops(stops);
  if (sorted.length === 0) return "#000000ff";

  const at = clamp01(position);
  const after = sorted.findIndex((stop) => stop.position >= at);
  const from =
    sorted[after === -1 ? sorted.length - 1 : Math.max(0, after - 1)];
  const to = sorted[after === -1 ? sorted.length - 1 : after];
  const span = to.position - from.position;
  const t = span > 0 ? clamp01((at - from.position) / span) : 0;

  const a = colorStringToRgba(from.color);
  const b = colorStringToRgba(to.color);
  const mix = (x: number, y: number) => x + (y - x) * t;

  return `#${toHex(mix(a.r, b.r))}${toHex(mix(a.g, b.g))}${toHex(
    mix(a.b, b.b),
  )}${toHex(mix(a.a, b.a) * 255)}`;
};

/** Position as a whole percentage, the precision the editor works in. */
export const snapPosition = (position: number): number =>
  Math.round(clamp01(position) * 100) / 100;
