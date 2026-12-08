import type { Design, ElementConfig } from "@/types/top8/Design";
import type { EditableGradient } from "@/types/top8/Gradient";

/** The fade at the foot of a Kagaribi player card. */
export const CARD_FADE_ID = "cardFade";

export const cardFade = (
  colorStops: EditableGradient["colorStops"],
): Record<string, EditableGradient> => ({
  [CARD_FADE_ID]: { name: "Bottom Gradient", group: "Player", colorStops },
});

// Designs made before gradients could be edited (the one kept in the
// browser, saved templates) drew the card fade with stops of its own.
const LEGACY_FADE_NAME = "Bottom Gradient";

type Stops = EditableGradient["colorStops"];

const linkFades = (
  elements: ElementConfig[] | undefined,
  found: { stops?: Stops },
): ElementConfig[] | undefined => {
  if (!elements) return elements;
  let changed = false;

  const next = elements.map((element) => {
    if (
      element.type === "rect" &&
      element.name === LEGACY_FADE_NAME &&
      typeof element.fill === "object" &&
      !element.fill.paletteId
    ) {
      found.stops ??= element.fill.colorStops;
      changed = true;
      return {
        ...element,
        fill: { ...element.fill, paletteId: CARD_FADE_ID },
      };
    }
    return element;
  });

  return changed ? next : elements;
};

/**
 * A design whose card fade can be edited: one made before that was possible
 * gets the fade as a gradient palette entry (with the stops it had) and its
 * fade rects pointed at it. Any other design is returned as it is.
 */
export const withEditableGradients = (design: Design): Design => {
  if (design.gradientPalette?.[CARD_FADE_ID]) return design;

  const found: { stops?: Stops } = {};
  const baseElements = linkFades(design.basePlayer?.elements, found);
  const players = design.players?.map((player) => {
    const elements = linkFades(player.elements, found);
    return elements === player.elements ? player : { ...player, elements };
  });
  if (!found.stops) return design;

  return {
    ...design,
    basePlayer: { ...design.basePlayer, elements: baseElements ?? [] },
    players: players ?? design.players,
    gradientPalette: { ...design.gradientPalette, ...cardFade(found.stops) },
  };
};
