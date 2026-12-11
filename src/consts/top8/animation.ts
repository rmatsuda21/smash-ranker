import type { AnimationSettings, CharacterMotion } from "@/types/top8/Design";

export const ANIMATION_SPEED_MIN = 0.5;
export const ANIMATION_SPEED_MAX = 2;
export const ANIMATION_SPEED_STEP = 0.25;

export const ANIMATION_FLOAT_MIN = 0;
export const ANIMATION_FLOAT_MAX = 3;
export const ANIMATION_FLOAT_STEP = 0.25;

/** Loop lengths offered, in seconds. */
export const ANIMATION_LOOP_OPTIONS = [2, 4, 6, 8] as const;

/** Every way the character art can move, in the order they are offered. */
export const CHARACTER_MOTIONS: CharacterMotion[] = [
  "breathe",
  "drift",
  "float",
  "rock",
  "sweep",
];

export const DEFAULT_ANIMATION: Required<AnimationSettings> = {
  speed: 1,
  float: 1,
  art: ["breathe", "drift"],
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
    // Known motions only, once each, in the order they are offered: two
    // lists with the same motions are then the same list.
    art: CHARACTER_MOTIONS.filter((motion) => merged.art.includes(motion)),
    motion: merged.motion,
    loop: ANIMATION_LOOP_OPTIONS.includes(
      merged.loop as (typeof ANIMATION_LOOP_OPTIONS)[number],
    )
      ? merged.loop
      : DEFAULT_ANIMATION.loop,
  };
};

/** A design's animation settings: its own defaults with the user's changes
 *  over them. What to hand `resolveAnimation` and `createStageAnimation`. */
export const getAnimationSettings = (design: {
  animation?: AnimationSettings;
  animationDefaults?: AnimationSettings;
}): AnimationSettings | undefined =>
  design.animation || design.animationDefaults
    ? { ...design.animationDefaults, ...design.animation }
    : undefined;

/** Whether the design's settings are what it starts with, so there is
 *  nothing to reset. */
export const isDefaultAnimation = (design: {
  animation?: AnimationSettings;
  animationDefaults?: AnimationSettings;
}): boolean => {
  const resolved = resolveAnimation(getAnimationSettings(design));
  const initial = resolveAnimation(design.animationDefaults);
  return (Object.keys(DEFAULT_ANIMATION) as (keyof AnimationSettings)[]).every(
    (key) =>
      key === "art"
        ? resolved.art.join() === initial.art.join()
        : resolved[key] === initial[key],
  );
};
