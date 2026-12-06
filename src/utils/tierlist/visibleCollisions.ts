import { pointerWithin, type CollisionDetection } from "@dnd-kit/core";

const clips = (element: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(element);
  return overflowX !== "visible" || overflowY !== "visible";
};

// Whether the point is inside every box that clips the node: a row scrolled
// out of its scroll area still has a box there, but nobody can see or touch it.
const isVisibleAt = (node: HTMLElement, x: number, y: number): boolean => {
  for (let el = node.parentElement; el; el = el.parentElement) {
    if (!clips(el)) continue;
    const box = el.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) {
      return false;
    }
  }
  return true;
};

// `pointerWithin`, without the droppables hidden at the pointer. dnd-kit
// measures a droppable's whole box, so on a phone the tier rows scrolled under
// the docked roster were hit through it: a character dragged along the roster
// jumped into a row nobody could see and back, and when each jump moved the
// other container under the pointer the two moves fed each other until React
// stopped the page ("Maximum update depth exceeded").
export const visiblePointerWithin: CollisionDetection = (args) => {
  const collisions = pointerWithin(args);
  const pointer = args.pointerCoordinates;
  if (!pointer || collisions.length === 0) return collisions;

  return collisions.filter((collision) => {
    const node = args.droppableContainers.find(
      (container) => container.id === collision.id,
    )?.node.current;
    return !node || isVisibleAt(node, pointer.x, pointer.y);
  });
};
