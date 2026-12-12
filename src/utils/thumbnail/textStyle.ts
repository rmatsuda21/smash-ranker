import { MAX_TEXT_SCALE, MIN_TEXT_SCALE } from "@/consts/thumbnail/thumbnail";
import type {
  ThumbnailLook,
  ThumbnailTextRole,
  ThumbnailTextStyles,
} from "@/types/thumbnail/Thumbnail";

// The text styles the user set for the look's current template.
export const getTextStyles = (look: ThumbnailLook): ThumbnailTextStyles =>
  look.text?.[look.templateId] ?? {};

// How much bigger than the template's own size a text is drawn.
export const getTextScale = (
  look: ThumbnailLook,
  role: ThumbnailTextRole,
): number => {
  const size = getTextStyles(look)[role]?.size;
  return typeof size === "number" && Number.isFinite(size)
    ? Math.min(MAX_TEXT_SCALE, Math.max(MIN_TEXT_SCALE, size))
    : 1;
};

// The color the user gave a text, if any.
export const getTextColor = (
  look: ThumbnailLook,
  role: ThumbnailTextRole,
): string | undefined => getTextStyles(look)[role]?.color || undefined;

// Whether the user changed anything about a text.
export const hasTextStyle = (
  look: ThumbnailLook,
  role: ThumbnailTextRole,
): boolean =>
  Object.values(getTextStyles(look)[role] ?? {}).some(
    (value) => value !== undefined,
  );
