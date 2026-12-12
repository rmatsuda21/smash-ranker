import { MAX_LOGO_SCALE, MIN_LOGO_SCALE } from "@/consts/thumbnail/thumbnail";
import type {
  ThumbnailLogoPlace,
  ThumbnailLook,
} from "@/types/thumbnail/Thumbnail";

export const DEFAULT_LOGO_PLACE: ThumbnailLogoPlace = { x: 0, y: 0, scale: 1 };

export const clampLogoScale = (scale: number): number =>
  Math.min(MAX_LOGO_SCALE, Math.max(MIN_LOGO_SCALE, scale));

// Where the user put the logo in the look's current template: an offset
// from the template's own spot and a multiple of its own size.
export const getLogoPlace = (look: ThumbnailLook): ThumbnailLogoPlace => {
  const place = look.logoPlace?.[look.templateId];
  if (!place) return DEFAULT_LOGO_PLACE;
  const number = (value: unknown, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return {
    x: number(place.x, 0),
    y: number(place.y, 0),
    scale: clampLogoScale(number(place.scale, 1)),
  };
};

export const isLogoMoved = (look: ThumbnailLook): boolean => {
  const { x, y, scale } = getLogoPlace(look);
  return x !== 0 || y !== 0 || scale !== 1;
};
