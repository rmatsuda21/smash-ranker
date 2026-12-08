import type { Design, ElementConfig } from "@/types/top8/Design";

type ClipOffset = NonNullable<ElementConfig["clipOffset"]>;

/** Whether an element is character art that its design lets reach past the
 *  player's card (Kagaribi's top and left edges, Tape's winner). */
const overflowsCard = (element: ElementConfig): boolean => {
  if (element.type !== "characterImage" || !element.clip) return false;
  const { top = 0, right = 0, bottom = 0, left = 0 } = element.clipOffset ?? {};
  return top > 0 || right > 0 || bottom > 0 || left > 0;
};

const anyOverflows = (elements: ElementConfig[] | undefined): boolean =>
  !!elements?.some(
    (element) =>
      overflowsCard(element) ||
      ("elements" in element && anyOverflows(element.elements)),
  );

/** Whether a design has character art that reaches out of its card, which is
 *  when the "keep inside" setting has something to do. */
export const hasCharacterOverflow = (design: Design): boolean =>
  anyOverflows(design.basePlayer.elements) ||
  design.players.some((player) => anyOverflows(player.elements));

/** The clip offset to use for an element: with `contain`, character art
 *  keeps only the sides that cut into the card. */
export const getClipOffset = (
  element: ElementConfig,
  contain: boolean | undefined,
): ClipOffset | undefined => {
  const offset = element.clipOffset;
  if (!offset || !contain || element.type !== "characterImage") return offset;
  return {
    top: Math.min(0, offset.top ?? 0),
    right: Math.min(0, offset.right ?? 0),
    bottom: Math.min(0, offset.bottom ?? 0),
    left: Math.min(0, offset.left ?? 0),
  };
};
