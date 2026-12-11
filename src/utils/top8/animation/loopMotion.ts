// Timing of an animated export. The clip is a loop: its last frame leads
// into its first, so everything that moves does a whole number of cycles in
// it. Pure; `stageAnimation.ts` applies it to the stage.

import type { LoopMotion } from "@/types/top8/Design";

/** The longest loop made: an animated image longer than this is cut short at
 *  the seam. */
const MAX_LOOP_SECONDS = 10;
/** Seconds one rise and fall of the character art takes, about. */
const FLOAT_SECONDS = 4;
/** How far the art floats either way, as a share of the canvas height. */
const FLOAT_AMPLITUDE = 0.006;
/** How far one slot's float runs ahead of the previous slot's, in cycles,
 *  so the cards do not move as one block. */
const FLOAT_PHASE_STEP = 0.31;

/**
 * Length of the loop, in seconds: the length asked for, or the longest
 * animated image's cycle when that is longer, so it plays through once.
 */
export const getLoopDuration = (
  imageDurations: number[],
  base: number,
): number => Math.min(MAX_LOOP_SECONDS, Math.max(base, ...imageDurations));

/** How many times something that takes `period` seconds at normal speed
 *  happens in the loop: a whole number, so the loop closes. */
const cyclesIn = (loop: number, period: number, speed: number) =>
  Math.max(1, Math.round((loop * speed) / period));

/**
 * Where an animated image is in its own cycle, `time` seconds into a loop of
 * `loop` seconds. The image plays a whole number of cycles per loop, which
 * means slightly faster or slower than its file says: a 1.5 s image in a 4 s
 * loop plays three cycles of 1.33 s.
 */
export const getImageTime = (
  time: number,
  loop: number,
  imageDuration: number,
): number => {
  if (imageDuration >= loop) return time;
  const cycles = Math.max(1, Math.round(loop / imageDuration));
  return ((time * cycles) / loop) * imageDuration;
};

/** The furthest the art floats either way, in canvas units. */
export const getFloatReach = (canvasHeight: number): number =>
  canvasHeight * FLOAT_AMPLITUDE;

/** How far character art `order` is from its place at `time`, in canvas
 *  units: a slow float up and down. */
export const getFloatOffset = (
  time: number,
  loop: number,
  order: number,
  canvasHeight: number,
  speed = 1,
): number => {
  const cycles = cyclesIn(loop, FLOAT_SECONDS, speed);
  const phase = (time / loop) * cycles + order * FLOAT_PHASE_STEP;
  return Math.sin(phase * 2 * Math.PI) * getFloatReach(canvasHeight);
};

/** Where a moving element is at one moment: what `stageAnimation` writes to
 *  the group around it. All zeros and full opacity is the element at rest. */
export type MotionState = {
  x: number;
  y: number;
  rotation: number;
  /** About the motion's pivot. */
  scale: number;
  opacity: number;
};

export const MOTION_AT_REST: MotionState = {
  x: 0,
  y: 0,
  rotation: 0,
  scale: 1,
  opacity: 1,
};

/** Seconds one cycle of a design's motion takes unless it says otherwise. */
const MOTION_SECONDS = 4;

/** An element's `motion`, `time` seconds into a loop of `loop` seconds. */
export const getMotionState = (
  motion: LoopMotion,
  time: number,
  loop: number,
  speed = 1,
): MotionState => {
  const cycles = cyclesIn(loop, motion.period ?? MOTION_SECONDS, speed);
  const progress = ((time / loop) * cycles) % 1;

  switch (motion.type) {
    case "scroll": {
      const at = motion.steps
        ? Math.floor(progress * motion.steps + 1e-6) / motion.steps
        : progress;
      return {
        ...MOTION_AT_REST,
        x: (motion.x ?? 0) * at,
        y: (motion.y ?? 0) * at,
      };
    }
    case "rotate":
      return { ...MOTION_AT_REST, rotation: motion.degrees * progress };
    case "pulse": {
      const wave =
        0.5 + 0.5 * Math.cos((progress + (motion.phase ?? 0)) * 2 * Math.PI);
      return {
        ...MOTION_AT_REST,
        opacity: motion.min + (1 - motion.min) * wave,
      };
    }
    case "sway": {
      const wave = Math.sin((progress + (motion.phase ?? 0)) * 2 * Math.PI);
      return {
        ...MOTION_AT_REST,
        x: (motion.x ?? 0) * wave,
        y: (motion.y ?? 0) * wave,
      };
    }
    case "ripple": {
      const at = (progress + (motion.phase ?? 0)) % 1;
      // Quick at first and slowing as it widens; in sight at once and gone
      // by the time it starts over, so the jump back is never seen.
      const spread = 1 - Math.pow(1 - at, 1.6);
      return {
        ...MOTION_AT_REST,
        scale: motion.from + (motion.to - motion.from) * spread,
        opacity: Math.min(1, at * 8) * Math.pow(1 - at, 1.4),
      };
    }
  }
};
