import { getArtBounds } from "@/utils/artBounds";

// What the cover says. Built by the slide, so every string is translated.
export type RecapCoverText = {
  issue: string;
  number: string;
  masthead: string;
  // The year's numbers, a column each: a bare number over a label and a
  // quieter note ("30", "Tournaments", "4 cities").
  lines: {
    figure: string;
    label: string;
    note: string | null;
  }[];
  // A coverline set vertically down the right edge (Japanese covers).
  vertical: string | null;
  // The player's best tournament, shown with its icon.
  feature: {
    kicker: string;
    result: string;
    name: string;
    detail: string;
  } | null;
  // The label over the other characters played.
  alsoLabel: string;
  // The player type, as one line ("2026 type — Loyalist").
  typeLine: string;
  strap: string;
  tag: string;
  site: string;
};

// A character played besides the cover star: its render and the square of
// it the player cards show (the head, or just under it).
export type CoverOther = {
  image: HTMLImageElement;
  crop: { offset: { x: number; y: number }; scale: number };
};

export type RecapCoverAssets = {
  art: HTMLImageElement | null;
  // The best tournament's icon.
  icon: HTMLImageElement | null;
  others: CoverOther[];
};

export const COVER_WIDTH = 1080;
export const COVER_HEIGHT = 1920;
// When the last layer has landed, in seconds.
export const COVER_INTRO_SECONDS = 2.6;

export const DISPLAY_FONT =
  '"Big Shoulders Display", "M PLUS Rounded 1c", sans-serif';
export const TEXT_FONT = '"M PLUS Rounded 1c", sans-serif';
export const INK = "#0e0d13";
export const RED = "#f03a2e";
// The layout is in hundredths of the story's width, of which the cover takes
// 88: one unit here is one `cqw` on screen.
export const U = COVER_WIDTH / 88;
// The barcode's width, in the same units. It holds the site's address as
// Code 128, which wants every module (the narrowest bar) about 1.5 pixels
// wide at the cover's size to scan from a screen.
export const BARCODE_WIDTH = 28;

// How far a layer is into its entrance at `time`, eased, 0–1.
export const entrance = (
  time: number,
  start: number,
  duration: number,
): number => {
  const raw = Math.min(1, Math.max(0, (time - start) / duration));
  return 1 - (1 - raw) ** 3;
};

const display = (size: number) => `900 ${size * U}px ${DISPLAY_FONT}`;
export const body = (size: number) => `800 ${size * U}px ${TEXT_FONT}`;

// Big Shoulders Display covers Latin only. Anything else in display text
// (the 大会 of "30大会", a Japanese tag) is set in the text face, sized so a
// full-height kanji is exactly as tall as the display face's capitals and
// stood on the same baseline: left to the font stack, it comes out taller
// than the digits beside it, above and below them.
const NOT_DISPLAY = /[^\u0020-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20cf]/u;

type DisplayRun = {
  text: string;
  font: string;
  width: number;
  dy: number;
};

// `text` as runs of one face each, with the line's advance width and how far
// its first glyph's ink sits from the pen position (right of it is negative).
export const displayRuns = (
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
): { runs: DisplayRun[]; width: number; inkLeft: number } => {
  // Measured as drawn: the ink offsets depend on both.
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const latin = display(size);
  ctx.font = latin;
  const capHeight = ctx.measureText("H").actualBoundingBoxAscent;
  ctx.font = `900 ${size * U}px ${TEXT_FONT}`;
  const kanji = ctx.measureText("国");
  const scale =
    capHeight /
    (kanji.actualBoundingBoxAscent + kanji.actualBoundingBoxDescent);
  const other = `900 ${size * scale * U}px ${TEXT_FONT}`;
  const otherDy = -kanji.actualBoundingBoxDescent * scale;

  const runs: DisplayRun[] = [];
  for (const char of text) {
    const font = NOT_DISPLAY.test(char) ? other : latin;
    const last = runs[runs.length - 1];
    if (last?.font === font) last.text += char;
    else
      runs.push({
        text: char,
        font,
        width: 0,
        dy: font === latin ? 0 : otherDy,
      });
  }
  let width = 0;
  let inkLeft = 0;
  runs.forEach((run, index) => {
    ctx.font = run.font;
    const metrics = ctx.measureText(run.text);
    run.width = metrics.width;
    width += metrics.width;
    if (index === 0) inkLeft = metrics.actualBoundingBoxLeft;
  });
  return { runs, width, inkLeft };
};

// Draws display text with its ink starting at `x` (not its pen position, which
// sits left of the ink by a glyph's side bearing), so it lines up with the
// edge of the bars around it. `paint` draws one run (fill, stroke or shadow).
export const drawDisplay = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baseline: number,
  size: number,
  paint: (run: string, x: number, y: number) => void,
) => {
  const { runs, inkLeft } = displayRuns(ctx, text, size);
  let penX = x + inkLeft;
  for (const run of runs) {
    ctx.font = run.font;
    paint(run.text, penX, baseline + run.dy);
    penX += run.width;
  }
};

// Code 128: the widths of each symbol's bars and spaces, in modules, by value.
const CODE128 = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
  "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
  "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
  "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
  "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
  "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
  "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
  "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
  "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
  "114131 311141 411131 211412 211214 211232 2331112"
).split(" ");
const CODE128_START_B = 104;
const CODE128_STOP = 106;
// The clear space a scanner needs either side of the bars, in modules.
const CODE128_QUIET = 10;

// `text` (printable ASCII) as Code 128 set B: the widths of its bars and
// spaces in turn, a bar first.
const encodeCode128 = (text: string): number[] => {
  const values = [...text]
    .map((char) => char.charCodeAt(0) - 32)
    .filter((value) => value >= 0 && value < 95);
  const check =
    values.reduce(
      (sum, value, index) => sum + value * (index + 1),
      CODE128_START_B,
    ) % 103;
  return [CODE128_START_B, ...values, check, CODE128_STOP].flatMap((value) =>
    [...CODE128[value]].map(Number),
  );
};

// Text set vertically keeps most characters upright, but not all of them.
// Long vowel marks, dashes and brackets are turned to run down the line;
// small kana and Japanese commas and full stops sit in the top right of
// their square.
const TURNED = /[ー〜～…‥―—–\-−ｰ「」『』（）()［］[\]【】〈〉《》：:；;＝=]/;
const SMALL_KANA = /[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/;
const STOPS = /[、。，．]/;

// One square of a vertical line (a character, or a short number), centred on
// (x, y).
const drawVerticalChar = (
  ctx: CanvasRenderingContext2D,
  char: string,
  x: number,
  y: number,
  size: number,
) => {
  if (TURNED.test(char)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  } else if (SMALL_KANA.test(char)) {
    ctx.fillText(char, x + size * 0.1, y - size * 0.1);
  } else if (STOPS.test(char)) {
    ctx.fillText(char, x + size * 0.6, y - size * 0.55);
  } else {
    // Squeezed to the square's width when it is more than one digit.
    ctx.fillText(char, x, y, size * 1.25);
  }
};

// The size (in units) at which display text is `width` wide, up to `max`.
export const fitDisplay = (
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  max: number,
): number =>
  Math.min(max, (10 * width) / Math.max(1, displayRuns(ctx, text, 10).width));

// `text` cut with an ellipsis to fit `maxWidth` in the context's font.
export const ellipsize = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = [...text];
  while (chars.length > 1) {
    chars.pop();
    const cut = chars.join("").trimEnd() + "…";
    if (ctx.measureText(cut).width <= maxWidth) return cut;
  }
  return "…";
};

// Where a figure goes when it is fitted inside a box: the file's top left and
// its scale. The figure, not the file, is what is fitted: renders come framed
// very differently from game to game. `centre` and `top` are where the
// figure's middle and the top of its head land.
export const fitFigure = (
  art: HTMLImageElement,
  box: { centre: number; top: number; width: number; height: number },
) => {
  const figure = getArtBounds(art);
  const scale = Math.min(box.height / figure.h, box.width / figure.w);
  return {
    left: box.centre - (figure.x + figure.w / 2) * scale,
    top: box.top - figure.y * scale,
    scale,
    figure,
    width: art.width * scale,
    height: art.height * scale,
    // The figure's own box on the cover.
    figureWidth: figure.w * scale,
    figureHeight: figure.h * scale,
  };
};

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

// An image filling a rounded box, cropped to it from its middle.
const drawImageCover = (
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) => {
  const scale = Math.max(w / image.width, h / image.height);
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(
    image,
    x + (w - image.width * scale) / 2,
    y + (h - image.height * scale) / 2,
    image.width * scale,
    image.height * scale,
  );
  ctx.restore();
};

// A character's head in a box: the square the player cards show, centred
// on (cx, cy) and `size` across. The caller clips.
export const drawHead = (
  ctx: CanvasRenderingContext2D,
  other: CoverOther,
  cx: number,
  cy: number,
  size: number,
) => {
  const { image, crop } = other;
  const scale = (size * crop.scale) / Math.max(image.width, image.height);
  ctx.drawImage(
    image,
    cx - (0.5 - crop.offset.x) * image.width * scale,
    cy - (0.5 - crop.offset.y) * image.height * scale,
    image.width * scale,
    image.height * scale,
  );
};

// A line set vertically from `top`, centred on `x`, sized to end by
// `maxHeight`. A number of up to three digits shares one square. Returns the
// height it took. The caller sets the fill; `weight` picks the face's weight.
export const drawVerticalLine = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  top: number,
  maxSize: number,
  maxHeight: number,
): number => {
  const chars = text.match(/\d{1,3}|./gu) ?? [];
  const size = Math.min(maxSize, maxHeight / (chars.length * 1.12 * U));
  const step = size * 1.12 * U;
  ctx.font = body(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  chars.forEach((char, index) => {
    drawVerticalChar(ctx, char, x, top + step * (index + 0.5), size * U);
  });
  return chars.length * step;
};

// The site's address as Code 128 in a white box (the clear space a scanner
// needs), `BARCODE_WIDTH` wide and 13 units tall, with the address under it.
export const drawBarcode = (
  ctx: CanvasRenderingContext2D,
  site: string,
  x: number,
  top: number,
) => {
  const width = BARCODE_WIDTH * U;
  const height = 13 * U;
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, top, width, height);
  ctx.fillStyle = INK;
  const widths = encodeCode128(site);
  const modules = widths.reduce((sum, w) => sum + w, 0);
  const moduleWidth = width / (modules + 2 * CODE128_QUIET);
  let barX = x + CODE128_QUIET * moduleWidth;
  widths.forEach((w, index) => {
    if (index % 2 === 0) {
      ctx.fillRect(barX, top + 1.6 * U, w * moduleWidth, 8 * U);
    }
    barX += w * moduleWidth;
  });
  ctx.font = body(2.1);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(site, x + width / 2, top + height - 1.1 * U);
};

// The best tournament's box, as tall as the barcode beside it: its icon, then
// four lines (what it is, the result, the tournament's name, when and where).
// The date and place have a line of their own: beside the label they never
// fitted.
export const FEATURE_HEIGHT = 13;

export const drawFeatureBox = (
  ctx: CanvasRenderingContext2D,
  feature: NonNullable<RecapCoverText["feature"]>,
  icon: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  colors: { bg: string; fg: string; accent: string },
) => {
  ctx.fillStyle = colors.bg;
  ctx.fillRect(x, y, width, FEATURE_HEIGHT * U);
  let textX = x + 2 * U;
  if (icon) {
    const size = (FEATURE_HEIGHT - 2) * U;
    drawImageCover(ctx, icon, x + U, y + U, size, size, 1.4 * U);
    textX = x + size + 2.4 * U;
  }
  const room = x + width - 1.6 * U - textX;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = body(2.1);
  ctx.fillStyle = colors.accent;
  ctx.fillText(
    ellipsize(ctx, feature.kicker.toUpperCase(), room),
    textX,
    y + 3 * U,
  );
  ctx.fillStyle = colors.fg;
  const size = fitDisplay(ctx, feature.result, room, 4.4);
  drawDisplay(ctx, feature.result, textX, y + 6.9 * U, size, (run, rx, ry) =>
    ctx.fillText(run, rx, ry),
  );
  ctx.font = body(2.4);
  ctx.fillStyle = colors.fg;
  ctx.fillText(ellipsize(ctx, feature.name, room), textX, y + 9.5 * U);
  // A long place name is set a little smaller before it is cut.
  ctx.font = body(2.1);
  if (ctx.measureText(feature.detail).width > room) ctx.font = body(1.8);
  ctx.globalAlpha *= 0.62;
  ctx.fillText(ellipsize(ctx, feature.detail, room), textX, y + 12 * U);
};
