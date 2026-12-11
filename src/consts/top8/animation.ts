import type { AnimationSettings } from "@/types/top8/Design";

export const ANIMATION_SPEED_MIN = 0.5;
export const ANIMATION_SPEED_MAX = 2;
export const ANIMATION_SPEED_STEP = 0.25;

export const ANIMATION_FLOAT_MIN = 0;
export const ANIMATION_FLOAT_MAX = 3;
export const ANIMATION_FLOAT_STEP = 0.25;

/** Loop lengths offered, in seconds. */
export const ANIMATION_LOOP_OPTIONS = [2, 4, 6, 8] as const;

export const DEFAULT_ANIMATION: Required<AnimationSettings> = {
  speed: 1,
  float: 1,
  motion: true,
  loop: 4,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** A design's animation settings with the defaults filled in and every
 *  number inside its range. */
export const resolveAnimation = (
  settings: AnimationSettings | undefined,
): Required<AnimationSettings> => {
  const merged = { ...DEFAULT_ANIMATION, ...settings };
  return {
    speed: clamp(merged.speed, ANIMATION_SPEED_MIN, ANIMATION_SPEED_MAX),
    float: clamp(merged.float, ANIMATION_FLOAT_MIN, ANIMATION_FLOAT_MAX),
    motion: merged.motion,
    loop: ANIMATION_LOOP_OPTIONS.includes(
      merged.loop as (typeof ANIMATION_LOOP_OPTIONS)[number],
    )
      ? merged.loop
      : DEFAULT_ANIMATION.loop,
  };
};

/** Whether the settings are the defaults, so there is nothing to reset. */
export const isDefaultAnimation = (
  settings: AnimationSettings | undefined,
): boolean => {
  const resolved = resolveAnimation(settings);
  return (Object.keys(DEFAULT_ANIMATION) as (keyof AnimationSettings)[]).every(
    (key) => resolved[key] === DEFAULT_ANIMATION[key],
  );
};
