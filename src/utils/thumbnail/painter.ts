import {
  THUMBNAIL_HEIGHT,
  THUMBNAIL_WIDTH,
} from "@/consts/thumbnail/thumbnail";
import type {
  ThumbnailLook,
  ThumbnailMatch,
  ThumbnailSide,
} from "@/types/thumbnail/Thumbnail";
import { getArtBounds } from "@/utils/artBounds";
import { pickWeight } from "@/utils/fonts/fontLoader";
import {
  getCharacterCrop,
  type CharacterCrop,
} from "@/utils/top8/getCharacterCrop";

// What one thumbnail shows. `logoSrc` is the uploaded logo or, without one,
// the event's icon.
export type ThumbnailScene = {
  match: ThumbnailMatch;
  look: ThumbnailLook;
  logoSrc: string | null;
};

export type ThumbnailAssets = {
  art: [HTMLImageElement | null, HTMLImageElement | null];
  logo: HTMLImageElement | null;
};

export type Rect = { x: number; y: number; w: number; h: number };

// Handed to a template: the canvas, already scaled so that the template
// draws in 1280×720 whatever the canvas's real size.
export type Painter = {
  ctx: CanvasRenderingContext2D;
  scene: ThumbnailScene;
  assets: ThumbnailAssets;
  // Canvas pixels per template pixel, for the few settings (shadows) that
  // ignore the canvas transform.
  scale: number;
  family: string;
  weight: number;
};

export const W = THUMBNAIL_WIDTH;
export const H = THUMBNAIL_HEIGHT;
export const NIGHT = "#0b0b10";
export const PAPER = "#ffffff";

const parseHex = (hex: string): [number, number, number] => {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((c) => c + c)
          .join("")
      : value;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const withAlpha = (hex: string, alpha: number): string => {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Dark or white lettering, whichever reads on the color.
export const inkOn = (hex: string): string => {
  const [r, g, b] = parseHex(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? NIGHT : PAPER;
};

export const poly = (ctx: CanvasRenderingContext2D, points: number[][]) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

export const fillPoly = (
  ctx: CanvasRenderingContext2D,
  points: number[][],
  fill: string,
) => {
  poly(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
};

const setFont = (p: Painter, size: number) => {
  p.ctx.font = `${p.weight} ${size}px ${p.family}`;
};

// The largest size, up to `max`, at which the text fits the width.
const fitSize = (
  p: Painter,
  text: string,
  maxWidth: number,
  max: number,
  min: number,
): number => {
  setFont(p, max);
  const width = p.ctx.measureText(text).width;
  if (width <= maxWidth) return max;
  return Math.max(min, Math.floor((max * maxWidth) / width));
};

export type TextOptions = {
  x: number;
  y: number;
  maxWidth: number;
  size: number;
  minSize?: number;
  align?: CanvasTextAlign;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  // Draws the outline only.
  hollow?: boolean;
};

// One line, shrunk to fit; past `minSize` it is squeezed instead.
export const drawText = (p: Painter, text: string, o: TextOptions): number => {
  if (!text) return 0;
  const { ctx } = p;
  const size = fitSize(p, text, o.maxWidth, o.size, o.minSize ?? 20);
  setFont(p, size);
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = "middle";
  if (o.stroke) {
    ctx.lineJoin = "round";
    ctx.lineWidth = ((o.strokeWidth ?? 12) * size) / o.size;
    ctx.strokeStyle = o.stroke;
    ctx.strokeText(text, o.x, o.y, o.maxWidth);
  }
  if (!o.hollow) {
    ctx.fillStyle = o.fill;
    ctx.fillText(text, o.x, o.y, o.maxWidth);
  }
  return size;
};

// A player's name with the sponsor before it in a quieter color.
export const drawName = (
  p: Painter,
  side: ThumbnailSide,
  o: TextOptions & { sponsorFill: string },
) => {
  const { ctx } = p;
  const name = side.name.trim();
  const sponsor = side.sponsor.trim();
  if (!sponsor) {
    drawText(p, name, o);
    return;
  }

  const full = `${sponsor} ${name}`;
  const size = fitSize(p, full, o.maxWidth, o.size, o.minSize ?? 20);
  setFont(p, size);
  const fullWidth = ctx.measureText(full).width;
  // Still too wide at the smallest size: the name alone, squeezed.
  if (fullWidth > o.maxWidth) {
    drawText(p, name, o);
    return;
  }
  const lead = ctx.measureText(`${sponsor} `).width;
  const align = o.align ?? "center";
  const start =
    align === "center"
      ? o.x - fullWidth / 2
      : align === "right"
        ? o.x - fullWidth
        : o.x;
  const scaled = { ...o, size, align: "left" as const, maxWidth: fullWidth };
  drawText(p, sponsor, { ...scaled, x: start, fill: o.sponsorFill });
  drawText(p, name, { ...scaled, x: start + lead });
};

type ArtOptions = {
  // Path to clip the art to, when it is not the box itself.
  clip?: () => void;
  // Color of a hard drop shadow thrown away from the centre line.
  shadow?: string;
  // Color of a soft glow around the art.
  glow?: string;
};

// Where a character's art goes in its box: the file's scale and the point of
// the file that lands on the box's anchor.
export type ArtPlacement = {
  scale: number;
  // The box point the art is hung from, before the player's own offset.
  anchor: { x: number; y: number };
  // The file point (in its own pixels) drawn on the anchor.
  origin: { x: number; y: number };
  // The face frame in file pixels, for the audit sheet.
  face: Rect;
};

// The figure may be this much taller than its box, and this much wider.
const FIGURE_MAX_HEIGHT = 1.04;
const FIGURE_MAX_WIDTH = 1.12;
// The face frame (the ranker's crop: head and shoulders) is at most this
// share of the box's height, so a character whose render is mostly head is
// not far bigger than the rest.
const FACE_MAX_HEIGHT = 0.7;
// The figure's middle sits a little under the box's, as long as that leaves
// the face between these two heights (shares of the box, from its top).
const FIGURE_CENTRE_Y = 0.52;
const FACE_TOP = 0.28;
const FACE_BOTTOM = 0.44;
// How far past the box's sides, and past its top and bottom, the figure may
// be pushed to bring the face there, as shares of the box.
const OVERFLOW_X = 0.14;
const OVERFLOW_Y = 0.04;
// The face is never lower than this, whatever the figure then loses at the
// top: a pose with the head at its foot (Melee's Sheik) would otherwise have
// its face under the names.
const FACE_LOWEST = 0.56;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

// Where the middle of something `size` long goes so that `wanted` holds, kept
// inside `from`..`to` widened by `spill` at each end. Something longer than
// that room is centred in it.
const settle = (
  wanted: number,
  size: number,
  from: number,
  to: number,
  spill: number,
): number => {
  const low = from - spill + size / 2;
  const high = to + spill - size / 2;
  return low > high ? (from + to) / 2 : clamp(wanted, low, high);
};

// A character in its box, before the player moves or resizes it. The figure
// (not the file it comes in) is fitted to the box, and then moved so the face
// sits across the middle of the box, and in its upper half, as far as the
// figure can go without leaving it: a pose that throws an arm or a weapon far to one side has its face well
// away from the middle of what is drawn. The face is where the ranker's crop
// for the character points.
export const placeArt = (
  image: HTMLImageElement,
  crop: CharacterCrop,
  box: Rect,
  mirrored = false,
): ArtPlacement => {
  const figure = getArtBounds(image);
  const faceSide = Math.max(image.width, image.height) / crop.scale;
  const faceX = (0.5 - crop.offset.x) * image.width;
  const faceY = (0.5 - crop.offset.y) * image.height;

  const scale = Math.min(
    (box.h * FIGURE_MAX_HEIGHT) / figure.h,
    (box.w * FIGURE_MAX_WIDTH) / figure.w,
    (box.h * FACE_MAX_HEIGHT) / faceSide,
  );

  // Distances from the figure's middle to the face, as drawn. Mirroring
  // turns the art about the anchor, so the face is on the other side.
  const flip = mirrored ? -1 : 1;
  const faceDx = (faceX - (figure.x + figure.w / 2)) * scale * flip;
  const faceDy = (faceY - (figure.y + figure.h / 2)) * scale;

  const figureX = settle(
    box.x + box.w / 2 - faceDx,
    figure.w * scale,
    box.x,
    box.x + box.w,
    box.w * OVERFLOW_X,
  );
  // Up and down the figure stays where it is centred unless that leaves the
  // face too high or too low.
  const faceAt = clamp(FIGURE_CENTRE_Y + faceDy / box.h, FACE_TOP, FACE_BOTTOM);
  const figureY = Math.min(
    settle(
      box.y + box.h * faceAt - faceDy,
      figure.h * scale,
      box.y,
      box.y + box.h,
      box.h * OVERFLOW_Y,
    ),
    box.y + box.h * FACE_LOWEST - faceDy,
  );

  return {
    scale,
    anchor: { x: figureX, y: figureY },
    origin: { x: figure.x + figure.w / 2, y: figure.y + figure.h / 2 },
    face: {
      x: faceX - faceSide / 2,
      y: faceY - faceSide / 2,
      w: faceSide,
      h: faceSide,
    },
  };
};

// A player's character in its box, placed by `placeArt` and then moved and
// resized as the player's settings say.
export const drawArt = (
  p: Painter,
  index: 0 | 1,
  box: Rect,
  options: ArtOptions = {},
) => {
  const { ctx } = p;
  const side = p.scene.match.sides[index];
  const image = p.assets.art[index];

  ctx.save();
  if (options.clip) {
    options.clip();
  } else {
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
  }
  ctx.clip();

  if (!image) {
    // No art to draw: an unknown character, or art that failed to load.
    ctx.globalAlpha = 0.35;
    drawText(p, "?", {
      x: box.x + box.w * (0.5 + side.offset.x),
      y: box.y + box.h * (0.5 + side.offset.y),
      maxWidth: box.w,
      size: box.h * 0.6 * side.zoom,
      fill: PAPER,
    });
    ctx.restore();
    return;
  }

  // Both sides are drawn as the art comes; a side is mirrored only when asked.
  const mirrored = side.flip;
  const placed = placeArt(
    image,
    getCharacterCrop(side.characterId, side.alt),
    box,
    mirrored,
  );
  const scale = placed.scale * side.zoom;

  ctx.translate(
    placed.anchor.x + box.w * side.offset.x,
    placed.anchor.y + box.h * side.offset.y,
  );
  if (mirrored) ctx.scale(-1, 1);
  if (options.shadow) {
    ctx.shadowColor = options.shadow;
    ctx.shadowOffsetX = (index === 0 ? 16 : -16) * p.scale;
    ctx.shadowOffsetY = 12 * p.scale;
  } else if (options.glow) {
    ctx.shadowColor = options.glow;
    ctx.shadowBlur = 48 * p.scale;
  }
  ctx.drawImage(
    image,
    -placed.origin.x * scale,
    -placed.origin.y * scale,
    image.width * scale,
    image.height * scale,
  );
  ctx.restore();
};

// The logo, fitted inside a square of `size` centred on the point, with its
// corners rounded. Nothing is drawn behind it, so a logo that is not square
// keeps its own shape.
export const drawLogo = (p: Painter, cx: number, cy: number, size: number) => {
  const { ctx } = p;
  const { logo } = p.assets;
  if (!logo) return;
  const scale = Math.min(size / logo.width, size / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.16);
  ctx.clip();
  ctx.drawImage(logo, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
};

// The lettering's font: the chosen family at the heaviest weight it ships.
export const thumbnailFont = (font: string) => ({
  family: `"${font}", "M PLUS Rounded 1c", sans-serif`,
  weight: pickWeight(font, 900),
});
