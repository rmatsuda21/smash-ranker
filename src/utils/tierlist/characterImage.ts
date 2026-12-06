import { ImageDisplayMode } from "@/types/tierlist/TierList";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";

// The image a tier list character shows in an image mode. A render style's
// mode is that style's art where the character has some (its standard
// render otherwise).
export const getTierCharacterImageUrl = (
  characterId: string,
  alt: number,
  imageMode: ImageDisplayMode,
): string =>
  getCharImgUrl({
    characterId,
    alt,
    type: imageMode === "stock" ? "stock" : "main",
    style:
      imageMode === "stock" || imageMode === "main" ? undefined : imageMode,
  });
