// Timing of an animated export. The clip is a loop: its last frame leads
// into its first, so everything that moves does a whole number of cycles in
// it. Pure; `stageAnimation.ts` applies it to the stage.

import type { CharacterMotion, LoopMotion } from "@/types/top8/Design";

/** The longest loop made: an animated image longer than this is cut short at
 *  the seam. */
const MAX_LOOP_SECONDS = 10;
/** Seconds one cycle of the character art's motion takes, about. */
const FLOAT_SECONDS = 4;
/** How far the art floats or drifts either way, as a share of the canvas
 *  height. */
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

/** How the character art is drawn at one moment, inside its box. Lengths
 *  are in canvas units; the swell and the tilt are about the box's foot. */
export type ArtPose = {
  x: number;
  y: number;
  scale: number;
  /** Degrees. */
  rotation: number;
  /** Where the band of light is, from 0 (about to come on at the left) to 1
   *  (gone off at the right); null while there is none. */
  sweep: number | null;
};

export const ART_AT_REST: ArtPose = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  sweep: null,
};

/** How much the art swells at full breath, at the usual strength. */
const BREATHE_SCALE = 0.014;
/** Degrees the art tilts either way, at the usual strength. */
const ROCK_DEGREES = 0.6;
/** How far the art drifts sideways, as a share of how far it drifts up. */
const DRIFT_WIDTH = 0.8;
/** The share of its cycle the band of light takes to cross the art; the
 *  rest of the time there is none. */
const SWEEP_SHARE = 0.32;
/** How far one slot's band of light runs behind the previous slot's, in
 *  cycles: the light passes down the placings. */
const SWEEP_PHASE_STEP = 0.07;

/** The furthest the art moves from its place, in canvas units. */
const getArtReach = (canvasHeight: number, amount: number): number =>
  canvasHeight * FLOAT_AMPLITUDE * amount;

/**
 * How much room the art needs round its box to be drawn in any pose `layers`
 * can put it in, in canvas units, for a box of that size.
 */
export const getArtMargin = (
  layers: CharacterMotion[],
  box: { width: number; height: number },
  canvasHeight: number,
  amount: number,
): number => {
  const moves = layers.includes("float") || layers.includes("drift");
  const shift = moves ? getArtReach(canvasHeight, amount) * 2 : 0;
  const swell = layers.includes("breathe")
    ? Math.max(box.width, box.height) * BREATHE_SCALE * amount
    : 0;
  const tilt = layers.includes("rock")
    ? Math.max(box.width, box.height) *
      Math.sin((ROCK_DEGREES * amount * Math.PI) / 180)
    : 0;
  return shift + swell + tilt + 1;
};

/**
 * Where character art `order` is `time` seconds into the loop, doing every
 * motion in `layers` at once. Each motion is on its own beat or its own
 * part of the beat, and each slot a little out of step with the last, so
 * the cards never move as one block and the art never comes to a stop.
 */
export const getArtPose = (
  layers: CharacterMotion[],
  time: number,
  loop: number,
  order: number,
  canvasHeight: number,
  speed = 1,
  amount = 1,
): ArtPose => {
  if (!layers.length || amount === 0) return ART_AT_REST;

  const cycles = cyclesIn(loop, FLOAT_SECONDS, speed);
  const phase = (time / loop) * cycles + order * FLOAT_PHASE_STEP;
  const angle = phase * 2 * Math.PI;
  const reach = getArtReach(canvasHeight, amount);
  const pose = { ...ART_AT_REST };

  if (layers.includes("float")) pose.y += Math.sin(angle) * reach;
  if (layers.includes("drift")) {
    // A third of a cycle off the float, so the two together are not one
    // bigger float.
    pose.x += Math.sin(angle + 2) * reach * DRIFT_WIDTH;
    pose.y += Math.cos(angle + 2) * reach;
  }
  if (layers.includes("breathe")) {
    pose.scale += Math.sin(angle - 1) * BREATHE_SCALE * amount;
  }
  if (layers.includes("rock")) {
    pose.rotation += Math.sin(angle + 0.7) * ROCK_DEGREES * amount;
  }
  if (layers.includes("sweep")) {
    const at =
      ((((time / loop) * cycles - order * SWEEP_PHASE_STEP) % 1) + 1) % 1;
    pose.sweep = at < SWEEP_SHARE ? at / SWEEP_SHARE : null;
  }
  return pose;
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
    case "drift": {
      const angle = (progress + (motion.phase ?? 0)) * 2 * Math.PI;
      return {
        ...MOTION_AT_REST,
        x: (motion.x ?? 0) * Math.sin(angle),
        y: (motion.y ?? 0) * Math.cos(angle),
        // An eighth of a cycle behind the float, so the rocking is not in
        // time with either direction of it.
        rotation: (motion.turn ?? 0) * Math.sin(angle - Math.PI / 4),
      };
    }
    case "breathe": {
      const wave = Math.sin((progress + (motion.phase ?? 0)) * 2 * Math.PI);
      return { ...MOTION_AT_REST, scale: 1 + (motion.scale - 1) * wave };
    }
    case "sway": {
      const at = (progress + (motion.phase ?? 0)) % 1;
      const held = motion.steps
        ? Math.floor(at * motion.steps + 1e-6) / motion.steps
        : at;
      const wave = Math.sin(held * 2 * Math.PI);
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
