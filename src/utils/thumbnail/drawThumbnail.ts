import { THUMBNAIL_WIDTH } from "@/consts/thumbnail/thumbnail";
import {
  H,
  thumbnailFont,
  W,
  type ThumbnailHit,
  type ThumbnailAssets,
  type ThumbnailScene,
} from "@/utils/thumbnail/painter";
import { getThumbnailTemplate } from "@/utils/thumbnail/templates";

// The one painter for a thumbnail: the preview, the template pictures and
// the saved image all come from here, at whatever size the canvas has.
export const drawThumbnail = (
  canvas: HTMLCanvasElement,
  scene: ThumbnailScene,
  assets: ThumbnailAssets,
): ThumbnailHit[] => {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const scale = canvas.width / THUMBNAIL_WIDTH;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  const hits: ThumbnailHit[] = [];
  getThumbnailTemplate(scene.look.templateId).draw({
    ctx,
    scene,
    assets,
    scale,
    hits,
    ...thumbnailFont(scene.look.font),
  });
  ctx.restore();
  // Where each text and the logo were drawn, for the preview to pick by.
  return hits;
};
