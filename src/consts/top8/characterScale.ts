// How far the Design tab's "Character size" slider can take the renders,
// as a share of the size the template draws them at.
export const CHARACTER_SCALE_MIN = 0.5;
export const CHARACTER_SCALE_MAX = 1.5;
export const CHARACTER_SCALE_STEP = 0.05;

export const clampCharacterScale = (scale: number): number =>
  Math.max(CHARACTER_SCALE_MIN, Math.min(CHARACTER_SCALE_MAX, scale));
