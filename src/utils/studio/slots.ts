import type { Design } from "@/types/top8/Design";

/**
 * How far it is from the top of one slot to the top of the next when the
 * slots are a single evenly spaced column, which is what a template needs
 * for its player count to be changed in the Ranker. `null` for any other
 * arrangement, and for fewer than two slots.
 */
export const stackPitch = (design: Design): number | null => {
  const positions = design.players.map(
    (slot) => slot.position ?? design.basePlayer.position,
  );
  if (positions.length < 2) return null;

  const pitch = positions[1].y - positions[0].y;
  if (pitch <= 0) return null;
  const even = positions.every(
    (position, index) =>
      position.x === positions[0].x &&
      position.y === positions[0].y + pitch * index,
  );
  return even ? pitch : null;
};
