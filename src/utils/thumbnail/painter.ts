import {
  THUMBNAIL_HEIGHT,
  THUMBNAIL_WIDTH,
} from "@/consts/thumbnail/thumbnail";
import type {
  ThumbnailLook,
  ThumbnailMatch,
  ThumbnailSide,
  ThumbnailTextInk,
  ThumbnailTextRole,
  ThumbnailTextSlot,
  ThumbnailTextStyle,
} from "@/types/thumbnail/Thumbnail";
import { getArtBounds } from "@/utils/artBounds";
import { fontStack, pickWeight } from "@/utils/fonts/fontLoader";
import { getLogoPlace } from "@/utils/thumbnail/logoPlace";
import { getTextPlace } from "@/utils/thumbnail/textPlace";
import {
  getTextColor,
  getTextScale,
  getTextStyles,
} from "@/utils/thumbnail/textStyle";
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

// Where a text, the logo or a player's figure was drawn, in template
// pixels: what the preview picks, drags and outlines by.
export type ThumbnailHit = {
  role: ThumbnailTextRole | "logo" | "art0" | "art1";
  rect: Rect;
  // For a text: what moves with it when it is dragged.
  slot?: ThumbnailTextSlot;
};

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
  // Filled in as texts with a role, and the logo, are drawn.
  hits: ThumbnailHit[];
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
  // Which of the user's text styles applies: its size multiplies `size`,
  // its color takes the place of `fill` (of `stroke` for a hollow text) and
  // its outline the place of `stroke` and `strokeWidth`.
  role?: ThumbnailTextRole;
  // With `role`: takes the size only, for a text whose colors the template
  // works out itself.
  ownColors?: boolean;
};

// The size a text of the role is drawn at, and the color the user gave it.
export const textScale = (p: Painter, role: ThumbnailTextRole): number =>
  getTextScale(p.scene.look, role);
export const textColor = (
  p: Painter,
  role: ThumbnailTextRole,
): string | undefined => getTextColor(p.scene.look, role);

export const textStyle = (
  p: Painter,
  role: ThumbnailTextRole,
): ThumbnailTextStyle => getTextStyles(p.scene.look)[role] ?? {};

// What a text is drawn in: the template's ink with the user's style over
// it. An outline nobody picked a color for keeps its job under a new fill:
// it is whichever of dark and white reads against it.
export const resolveTextInk = (
  ink: ThumbnailTextInk,
  style: ThumbnailTextStyle = {},
): Required<ThumbnailTextInk> => {
  const fill = style.color ?? ink.fill;
  return {
    fill,
    stroke:
      style.stroke ??
      (style.color && ink.stroke ? inkOn(style.color) : ink.stroke) ??
      inkOn(fill),
    strokeWidth: Math.max(0, style.strokeWidth ?? ink.strokeWidth ?? 0),
  };
};

// The options with the user's style for the role worked in.
const styled = <T extends TextOptions>(p: Painter, o: T): T => {
  if (!o.role) return o;
  const scale = textScale(p, o.role);
  const width = o.stroke ? (o.strokeWidth ?? 12) : 0;
  const sized = {
    ...o,
    role: undefined,
    size: o.size * scale,
    strokeWidth: width * scale,
    // The VS is fitted to a width that follows its size.
    maxWidth: o.role === "vs" ? o.maxWidth * scale : o.maxWidth,
  };
  if (o.ownColors) return sized;
  const style = textStyle(p, o.role);
  if (o.hollow) return { ...sized, stroke: style.color ?? o.stroke };
  const ink = resolveTextInk(
    { fill: o.fill, stroke: o.stroke, strokeWidth: width },
    style,
  );
  return {
    ...sized,
    fill: ink.fill,
    stroke: ink.strokeWidth > 0 ? ink.stroke : undefined,
    strokeWidth: ink.strokeWidth * scale,
  };
};

// Notes where a text ended up, whatever the canvas is turned or scaled by.
const noteHit = (
  p: Painter,
  role: ThumbnailTextRole,
  slot: ThumbnailTextSlot,
  o: TextOptions,
  width: number,
  size: number,
) => {
  const align = o.align ?? "center";
  const left =
    align === "center"
      ? o.x - width / 2
      : align === "right"
        ? o.x - width
        : o.x;
  const matrix = p.ctx.getTransform();
  const corners = [
    [left, o.y - size / 2],
    [left + width, o.y - size / 2],
    [left, o.y + size / 2],
    [left + width, o.y + size / 2],
  ].map(([x, y]) => [
    (matrix.a * x + matrix.c * y + matrix.e) / p.scale,
    (matrix.b * x + matrix.d * y + matrix.f) / p.scale,
  ]);
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  p.hits.push({
    role,
    slot,
    rect: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y },
  });
};

// One line, shrunk to fit; past `minSize` it is squeezed instead.
export const drawText = (
  p: Painter,
  text: string,
  options: TextOptions,
): number => paint(p, text, styled(p, options), options.role);

// Draws a text whose style is already worked in; `role` is what a click on
// it picks and `slot` what it moves with (a role that is one text is its
// own slot). The user's offset for the slot is applied across the screen,
// whatever the canvas is turned by.
const paint = (
  p: Painter,
  text: string,
  o: TextOptions,
  role?: ThumbnailTextRole,
  slot: ThumbnailTextSlot | undefined = role === "round" ||
  role === "event" ||
  role === "vs"
    ? role
    : undefined,
): number => {
  if (!text) return 0;
  const { ctx } = p;
  const moved = slot ? getTextPlace(p.scene.look, slot) : null;
  if (moved && (moved.x !== 0 || moved.y !== 0)) {
    const m = ctx.getTransform();
    ctx.save();
    ctx.setTransform(
      m.a,
      m.b,
      m.c,
      m.d,
      m.e + moved.x * p.scale,
      m.f + moved.y * p.scale,
    );
    const size = paintInPlace(p, text, o, role, slot);
    ctx.restore();
    return size;
  }
  return paintInPlace(p, text, o, role, slot);
};

const paintInPlace = (
  p: Painter,
  text: string,
  o: TextOptions,
  role?: ThumbnailTextRole,
  slot?: ThumbnailTextSlot,
): number => {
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
  if (role && slot) {
    const width = Math.min(ctx.measureText(text).width, o.maxWidth);
    noteHit(p, role, slot, o, width, size);
  }
  return size;
};

// A player's name with the sponsor before it in a quieter color.
export const drawName = (
  p: Painter,
  side: ThumbnailSide,
  options: TextOptions & { sponsorFill: string },
) => {
  const { ctx } = p;
  const nameColor = options.role && textColor(p, options.role);
  const o = {
    ...styled(p, options),
    // A sponsor with no color of its own follows a recolored name.
    sponsorFill:
      textColor(p, "sponsor") ??
      (nameColor ? withAlpha(nameColor, 0.62) : options.sponsorFill),
  };
  const name = side.name.trim();
  const sponsor = side.sponsor.trim();
  const slot = p.scene.match.sides[1] === side ? "name1" : "name0";
  if (!sponsor) {
    paint(p, name, o, options.role, slot);
    return;
  }

  const full = `${sponsor} ${name}`;
  const size = fitSize(p, full, o.maxWidth, o.size, o.minSize ?? 20);
  setFont(p, size);
  const fullWidth = ctx.measureText(full).width;
  // Still too wide at the smallest size: the name alone, squeezed.
  if (fullWidth > o.maxWidth) {
    paint(p, name, o, options.role, slot);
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
  paint(
    p,
    sponsor,
    { ...scaled, x: start, fill: o.sponsorFill },
    options.role && "sponsor",
    slot,
  );
  paint(p, name, { ...scaled, x: start + lead }, options.role, slot);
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
    p.hits.push({ role: index === 0 ? "art0" : "art1", rect: box });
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
  const cx = placed.anchor.x + box.w * side.offset.x;
  const cy = placed.anchor.y + box.h * side.offset.y;
  const figure = getArtBounds(image);
  p.hits.push({
    role: index === 0 ? "art0" : "art1",
    rect: {
      x: cx - (figure.w * scale) / 2,
      y: cy - (figure.h * scale) / 2,
      w: figure.w * scale,
      h: figure.h * scale,
    },
  });

  ctx.translate(cx, cy);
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
// The logo in a square of `size` about a point, moved and resized by what
// the user set for the template.
export const drawLogo = (p: Painter, x: number, y: number, size: number) => {
  const { ctx } = p;
  const { logo } = p.assets;
  if (!logo) return;
  const place = getLogoPlace(p.scene.look);
  const cx = x + place.x;
  const cy = y + place.y;
  const side = size * place.scale;
  const scale = Math.min(side / logo.width, side / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.16);
  ctx.clip();
  ctx.drawImage(logo, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
  p.hits.push({ role: "logo", rect: { x: cx - w / 2, y: cy - h / 2, w, h } });
};

// The lettering's font: the chosen family at the heaviest weight it ships.
export const thumbnailFont = (font: string) => ({
  family: `${fontStack(font)}, "M PLUS Rounded 1c", sans-serif`,
  weight: pickWeight(font, 900),
});
