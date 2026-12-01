export type ArtBounds = { x: number; y: number; w: number; h: number };

// The part of a render that has something drawn in it, in the image's own
// pixels. Renders come on canvases of very different sizes with the figure
// anywhere inside, so fitting the whole file leaves some characters small.
type ArtScan = {
  bounds: ArtBounds;
  centre: { x: number; y: number };
  fill: number;
};

const artScans = new WeakMap<HTMLImageElement, ArtScan>();
const BOUNDS_SAMPLE = 192;
// Faint pixels (soft edges, stray specks) do not count as the figure.
const BOUNDS_ALPHA = 24;

const scanArt = (image: HTMLImageElement): ArtScan => {
  const known = artScans.get(image);
  if (known) return known;
  const whole = { x: 0, y: 0, w: image.width, h: image.height };
  let scan: ArtScan = { bounds: whole, centre: { x: 0.5, y: 0.5 }, fill: 1 };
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
      let weight = 0;
      let weightX = 0;
      let weightY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const alpha = data[(y * w + x) * 4 + 3];
          if (alpha < BOUNDS_ALPHA) continue;
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
          weight += alpha;
          weightX += alpha * (x + 0.5);
          weightY += alpha * (y + 0.5);
        }
      }
      if (right >= left && bottom >= top) {
        scan = {
          bounds: {
            x: left * step,
            y: top * step,
            w: Math.min(image.width, (right + 1) * step) - left * step,
            h: Math.min(image.height, (bottom + 1) * step) - top * step,
          },
          centre: { x: weightX / weight / w, y: weightY / weight / h },
          fill: weight / 255 / (w * h),
        };
      }
    }
  } catch {
    // An image that cannot be read back is fitted whole.
  }
  artScans.set(image, scan);
  return scan;
};

export const getArtBounds = (image: HTMLImageElement): ArtBounds =>
  scanArt(image).bounds;

// Where the figure's weight sits in the file, as shares of its width and
// height: the middle of what is drawn, counted by area. A pose that throws
// an arm, a weapon or a cape far to one side has its body well away from
// the middle of the file, so centring the file leaves the body off-centre.
export const getArtCentre = (
  image: HTMLImageElement,
): { x: number; y: number } => scanArt(image).centre;

// How much of the file is covered by the figure, 0 to 1. A round body
// (Jigglypuff) covers most of its file where a standing one covers a third,
// so two files fitted to the same box can differ a lot in how big they look.
export const getArtFill = (image: HTMLImageElement): number =>
  scanArt(image).fill;
