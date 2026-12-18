import type {
  Design,
  SmartTextElementConfig,
  TextElementConfig,
  TextRole,
} from "@/types/top8/Design";
import type { ElementFactoryContext } from "@/types/top8/ElementFactory";
import {
  composeFontStyle,
  resolveRequestedWeight,
} from "@/utils/fonts/fontLoader";
import {
  getTextRole,
  type TextTarget,
  walkTexts,
} from "@/utils/top8/textColor";

// A text's weight is its element's unless the user gave it one of its own in
// the Texts tab, kept the same way as its color: per text for the editable
// texts (`textPalette[id].fontWeight`), per role for what is written on a
// player's card (`Design.textWeights`).
//
// What is kept is the weight that was asked for, never the one a font had to
// offer instead. `composeFontStyle` picks the closest weight the font ships
// each time it draws, so going to a font without the weight and back, or on
// to a third, loses nothing.

type TextElement = TextElementConfig | SmartTextElementConfig;

const getOverride = (
  element: TextElement,
  design: ElementFactoryContext["design"],
): number | undefined => {
  if (element.textId) return design?.textPalette?.[element.textId]?.fontWeight;
  const role = design?.textWeights && getTextRole(element.text);
  return role ? design?.textWeights?.[role] : undefined;
};

/** The `fontStyle` a text element is drawn and measured with. Everything
 *  that does either goes through this, or text is laid out for a weight it
 *  is not drawn in. */
export const getTextFontStyle = (
  element: TextElement,
  context: Pick<ElementFactoryContext, "design">,
  fontFamily: string,
): string =>
  composeFontStyle(
    fontFamily,
    getOverride(element, context.design) ?? element.fontWeight,
    element.fontStyle,
  );

const weightOf = (element: TextElement): number =>
  resolveRequestedWeight(element.fontWeight, element.fontStyle);

/** The design's own weights for an editable text: one for nearly all, more
 *  when elements that show it differ. */
export const getTemplateTextWeights = (
  design: Design,
  textId: string,
): number[] => {
  const weights = new Set<number>();
  const visit = (element: TextElement) => {
    if (element.textId === textId) weights.add(weightOf(element));
  };
  walkTexts(design.tournament?.elements, visit);
  walkTexts(design.background?.elements, visit);
  return [...weights];
};

/** The design's own weights for a player text role: more than one when, say,
 *  the winner's name is heavier than the others'. */
export const getTemplateRoleWeights = (
  design: Design,
  role: TextRole,
): number[] => {
  const weights = new Set<number>();
  const visit = (element: TextElement) => {
    if (!element.textId && getTextRole(element.text) === role) {
      weights.add(weightOf(element));
    }
  };
  // A slot with elements of its own does not draw the shared card's.
  for (const player of design.players ?? []) {
    walkTexts(player.elements ?? design.basePlayer?.elements, visit);
  }
  return [...weights];
};

/** The design with a text's own weight set, or with `null` handed back to
 *  the design's. An editable text the design does not have is left alone. */
export const setTextWeight = (
  design: Design,
  target: TextTarget,
  weight: number | null,
): Design => {
  if ("textId" in target) {
    const entry = design.textPalette?.[target.textId];
    if (!entry) return design;
    const next = { ...entry };
    if (weight === null) delete next.fontWeight;
    else next.fontWeight = weight;
    return {
      ...design,
      textPalette: { ...design.textPalette, [target.textId]: next },
    };
  }

  const textWeights = { ...design.textWeights };
  if (weight === null) delete textWeights[target.role];
  else textWeights[target.role] = weight;
  return { ...design, textWeights };
};
