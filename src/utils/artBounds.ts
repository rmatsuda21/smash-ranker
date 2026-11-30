export type ArtBounds = { x: number; y: number; w: number; h: number };

// The part of a render that has something drawn in it, in the image's own
// pixels. Renders come on canvases of very different sizes with the figure
// anywhere inside, so fitting the whole file leaves some characters small.
const artBounds = new WeakMap<HTMLImageElement, ArtBounds>();
const BOUNDS_SAMPLE = 192;
// Faint pixels (soft edges, stray specks) do not count as the figure.
const BOUNDS_ALPHA = 24;

export const getArtBounds = (image: HTMLImageElement): ArtBounds => {
  const known = artBounds.get(image);
  if (known) return known;
  const whole = { x: 0, y: 0, w: image.width, h: image.height };
  let bounds = whole;
  try {
    const step = Math.max(image.width, image.height) / BOUNDS_SAMPLE;
    const w = Math.max(1, Math.round(image.width / step));
    const h = Math.max(1, Math.round(image.height / step));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(image, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      let left = w;
      let top = h;
      let right = -1;
      let bottom = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] < BOUNDS_ALPHA) continue;
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
      }
      if (right >= left && bottom >= top) {
        bounds = {
          x: left * step,
          y: top * step,
          w: Math.min(image.width, (right + 1) * step) - left * step,
          h: Math.min(image.height, (bottom + 1) * step) - top * step,
        };
      }
    }
  } catch {
    // An image that cannot be read back is fitted whole.
    bounds = whole;
  }
  artBounds.set(image, bounds);
  return bounds;
};
