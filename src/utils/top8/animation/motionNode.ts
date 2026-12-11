// How an element with a `motion` is marked on the stage: `ElementList` puts
// a group around it carrying the motion, and `stageAnimation` finds those
// groups by name. Kept apart from both so the element factory does not pull
// in the animation code.

/** Konva `name` of the group around a moving element. */
export const LOOP_MOTION_NAME = "loop-motion";
/** The attribute of that group that holds the element's `LoopMotion`. */
export const LOOP_MOTION_ATTR = "loopMotion";

type WithMotion = {
  motion?: unknown;
  elements?: unknown;
  elementTemplate?: unknown;
};

const anyMoves = (elements: unknown): boolean =>
  Array.isArray(elements) &&
  elements.some((element: WithMotion) => {
    if (!element || typeof element !== "object") return false;
    return (
      Boolean(element.motion) ||
      anyMoves(element.elements) ||
      anyMoves(element.elementTemplate ? [element.elementTemplate] : [])
    );
  });

/** Whether a design gives any of its elements a `motion`. */
export const hasLoopMotion = (design: {
  background: { elements: unknown };
  tournament: { elements: unknown };
  basePlayer: { elements: unknown };
  players: { elements?: unknown }[];
}): boolean =>
  anyMoves(design.background.elements) ||
  anyMoves(design.tournament.elements) ||
  anyMoves(design.basePlayer.elements) ||
  design.players.some((player) => anyMoves(player.elements));
