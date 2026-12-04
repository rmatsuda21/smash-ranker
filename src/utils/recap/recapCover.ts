import { getCharacterCrop } from "@/utils/top8/getCharacterCrop";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";

import { drawFrameCover } from "./cover/frame";
import {
  COVER_HEIGHT,
  COVER_WIDTH,
  DISPLAY_FONT,
  TEXT_FONT,
  type CoverOther,
  type RecapCoverAssets,
  type RecapCoverText,
} from "./cover/kit";

export {
  COVER_HEIGHT,
  COVER_INTRO_SECONDS,
  COVER_WIDTH,
  type RecapCoverAssets,
  type RecapCoverText,
} from "./cover/kit";

// The cover is a magazine cover drawn by one painter
// (`src/utils/recap/cover/frame.ts`), for the screen and for the shared image.

const loadImage = (src: string | null): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    // Drawn to a canvas that is exported, so it must not taint it.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

// A tournament icon: fetched afresh, because the same file may be in the
// browser's cache from a request made without CORS, and a CORS request
// answered from that copy fails.
const loadIcon = async (
  src: string | null,
): Promise<HTMLImageElement | null> => {
  if (!src) return null;
  try {
    const response = await fetch(src, { cache: "reload", mode: "cors" });
    if (!response.ok) return null;
    const url = URL.createObjectURL(await response.blob());
    const image = await loadImage(url);
    // The decoded image keeps its pixels; the address is no longer needed.
    URL.revokeObjectURL(url);
    return image;
  } catch {
    return null;
  }
};

// What the cover draws besides its text: `alt` is the costume the cover star
// wears, `iconUrl` the best tournament's icon, `otherIds` the other
// characters played, most played first.
export const loadRecapCoverAssets = async (
  characterId: string | null,
  text: RecapCoverText,
  alt = 0,
  iconUrl: string | null = null,
  otherIds: string[] = [],
): Promise<RecapCoverAssets> => {
  const sample = [
    text.masthead,
    text.tag,
    text.typeLine,
    text.feature ? Object.values(text.feature).join("") : "",
    ...text.lines.map((line) => line.figure + line.label + (line.note ?? "")),
    text.alsoLabel,
    text.vertical ?? "",
    // Measured to size Japanese in display text (`displayRuns`).
    "H国",
  ].join("");
  const [art, icon, others] = await Promise.all([
    loadImage(characterId ? getCharImgUrl({ characterId, alt }) : null),
    loadIcon(iconUrl),
    Promise.all(
      otherIds.map(async (id): Promise<CoverOther | null> => {
        const image = await loadImage(getCharImgUrl({ characterId: id }));
        return image ? { image, crop: getCharacterCrop(id, 0) } : null;
      }),
    ),
    // The canvas falls back silently to another face if these are not in.
    document.fonts.load(`900 100px ${DISPLAY_FONT}`, sample).catch(() => null),
    document.fonts.load(`800 40px ${TEXT_FONT}`, sample).catch(() => null),
  ]);
  return {
    art,
    icon,
    others: others.filter((other): other is CoverOther => other !== null),
  };
};

// Draws the cover at COVER_WIDTH × COVER_HEIGHT. `time` (seconds since the
// slide appeared) plays the layers in one after another; left out, the cover
// is drawn finished, which is what the shared image is.
export const drawRecapCover = (
  ctx: CanvasRenderingContext2D,
  text: RecapCoverText,
  assets: RecapCoverAssets,
  time = Infinity,
) => {
  ctx.save();
  ctx.clearRect(0, 0, COVER_WIDTH, COVER_HEIGHT);
  drawFrameCover(ctx, text, assets, time);
  ctx.restore();
};

// The finished cover as a PNG, for sharing.
export const renderRecapCoverImage = (
  text: RecapCoverText,
  assets: RecapCoverAssets,
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = COVER_WIDTH;
    canvas.height = COVER_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("no canvas context"));
      return;
    }
    drawRecapCover(ctx, text, assets);
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("cover export failed")),
      "image/png",
    );
  });
