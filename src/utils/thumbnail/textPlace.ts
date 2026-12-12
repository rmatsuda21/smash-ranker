import type {
  ThumbnailLook,
  ThumbnailOffset,
  ThumbnailTextSlot,
} from "@/types/thumbnail/Thumbnail";

const NO_OFFSET: ThumbnailOffset = { x: 0, y: 0 };

// How far the user moved a text of the look's current template from where
// the template draws it, in template pixels.
export const getTextPlace = (
  look: ThumbnailLook,
  slot: ThumbnailTextSlot,
): ThumbnailOffset => {
  const place = look.textPlace?.[look.templateId]?.[slot];
  return place && Number.isFinite(place.x) && Number.isFinite(place.y)
    ? place
    : NO_OFFSET;
};

// Whether a text or the logo of the current template is somewhere the
// user put it.
export const isLayoutMoved = (look: ThumbnailLook): boolean =>
  Object.values(look.textPlace?.[look.templateId] ?? {}).some(
    (place) => place && (place.x !== 0 || place.y !== 0),
  ) || !!look.logoPlace?.[look.templateId];
