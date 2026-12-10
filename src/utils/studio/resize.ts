import type { ElementConfig } from "@/types/top8/Design";
import type { ElementBox } from "@/types/studio/Studio";

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * What an element becomes when its box on the stage is dragged from `from`
 * to `to`. The box is measured from what was drawn, so it need not start at
 * the element's position: the position moves by as much as the box did.
 */
export const resizeElement = (
  element: ElementConfig,
  from: ElementBox,
  to: ElementBox,
): Partial<ElementConfig> => {
  const sx = from.width > 0 ? to.width / from.width : 1;
  const sy = from.height > 0 ? to.height / from.height : 1;
  const position = {
    x: round(element.position.x + (to.x - from.x)),
    y: round(element.position.y + (to.y - from.y)),
  };

  if (element.type === "polygon") {
    return {
      position,
      points: element.points.map((point) => ({
        x: round(point.x * sx),
        y: round(point.y * sy),
      })),
    } as Partial<ElementConfig>;
  }

  const size = {
    ...element.size,
    width: round((element.size?.width ?? from.width) * sx),
    height: round((element.size?.height ?? from.height) * sy),
  };

  if (element.type === "text" || element.type === "smartText") {
    return {
      position,
      // A text with no box of its own stays that way: only its letters grow.
      ...(element.size && { size }),
      fontSize: Math.max(4, round((element.fontSize ?? 20) * sy)),
    } as Partial<ElementConfig>;
  }

  if (element.type === "rect" && typeof element.cornerRadius === "number") {
    return {
      position,
      size,
      cornerRadius: round(element.cornerRadius * Math.min(sx, sy)),
    } as Partial<ElementConfig>;
  }

  return { position, size } as Partial<ElementConfig>;
};
