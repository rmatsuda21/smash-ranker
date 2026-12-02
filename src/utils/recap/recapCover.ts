import { getArtBounds } from "@/utils/artBounds";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";

// What the cover says. Built by the slide, so every string is translated.
export type RecapCoverText = {
  issue: string;
  number: string;
  masthead: string;
  // Coverlines down the left: a headline number and a caption.
  lines: { value: string; caption: string }[];
  // Captions under the name, one bar each.
  bars: string[];
  // A coverline set vertically down the right edge (Japanese covers).
  vertical: string | null;
  stickerLabel: string;
  stickerName: string;
  strap: string;
  tag: string;
  site: string;
};

export type RecapCoverAssets = {
  art: HTMLImageElement | null;
};

export const COVER_WIDTH = 1080;
export const COVER_HEIGHT = 1920;

const DISPLAY_FONT = '"Big Shoulders Display", "M PLUS Rounded 1c", sans-serif';
const TEXT_FONT = '"M PLUS Rounded 1c", sans-serif';
const INK = "#0e0d13";
const BLUE = "#2740ff";
const YELLOW = "#ffd60a";
const PINK = "#e93d82";
// The layout is in hundredths of the story's width, of which the cover takes
// 88: one unit here is one `cqw` on screen.
const U = COVER_WIDTH / 88;
// Where the cover star's figure goes, in the same units: the top of its
// head, the most it may measure each way, and the line it is centred on.
const ART_TOP = 24;
const ART_HEIGHT = 128;
const ART_WIDTH = 112;
const ART_CENTRE = 58;
// The barcode's width, in the same units. It holds the site's address as
// Code 128, which wants every module (the narrowest bar) about 1.5 pixels
// wide at the cover's size to scan from a screen.
const BARCODE_WIDTH = 28;
// What the name block has beside the barcode: the cover's width less its
// margins, the barcode and a unit's gap.
const BESIDE_BARCODE = 88 - 8 - BARCODE_WIDTH - 1;
// When the last layer has landed, in seconds.
export const COVER_INTRO_SECONDS = 2.6;

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    // Drawn to a canvas that is exported, so it must not taint it.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

// `alt` is the costume the cover star is drawn in.
export const loadRecapCoverAssets = async (
  characterId: string | null,
  text: RecapCoverText,
  alt = 0,
): Promise<RecapCoverAssets> => {
  const sample = [
    text.masthead,
    text.tag,
    text.stickerName,
    ...text.lines.map((line) => line.value + line.caption),
    ...text.bars,
    text.vertical ?? "",
    // Measured to size Japanese in display text (`displayRuns`).
    "H国",
  ].join("");
  const [art] = await Promise.all([
    characterId ? loadImage(getCharImgUrl({ characterId, alt })) : null,
    // The canvas falls back silently to another face if these are not in.
    document.fonts.load(`900 100px ${DISPLAY_FONT}`, sample).catch(() => null),
    document.fonts.load(`800 40px ${TEXT_FONT}`, sample).catch(() => null),
  ]);
  return { art };
};

// How far a layer is into its entrance at `time`, eased, 0–1.
const entrance = (time: number, start: number, duration: number): number => {
  const raw = Math.min(1, Math.max(0, (time - start) / duration));
  return 1 - (1 - raw) ** 3;
};

const display = (size: number) => `900 ${size * U}px ${DISPLAY_FONT}`;
const body = (size: number) => `800 ${size * U}px ${TEXT_FONT}`;

// Big Shoulders Display covers Latin only. Anything else in display text
// (the 大会 of "30大会", a Japanese tag) is set in the text face, sized so a
// full-height kanji is exactly as tall as the display face's capitals and
// stood on the same baseline: left to the font stack, it comes out taller
// than the digits beside it, above and below them.
const NOT_DISPLAY = /[^\u0020-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20cf]/u;

type DisplayRun = { text: string; font: string; width: number; dy: number };

// `text` as runs of one face each, with the line's advance width and how far
// its first glyph's ink sits from the pen position (right of it is negative).
const displayRuns = (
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
const drawDisplay = (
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

// White text on an ink bar that hugs it; returns the bar's height.
const drawBar = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = "#fff",
): number => {
  ctx.font = body(3.2);
  const width = ctx.measureText(text).width + 4 * U;
  const height = 5.4 * U;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, x + 2 * U, y + height / 2 + 0.1 * U);
  return height;
};

// Breaks `text` into lines no wider than `maxWidth`, at spaces where it has
// them and between characters where it does not (Japanese).
const wrap = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] => {
  const pieces = text.includes(" ") ? text.split(" ") : [...text];
  const joiner = text.includes(" ") ? " " : "";
  const lines: string[] = [];
  let line = "";
  for (const piece of pieces) {
    const next = line ? line + joiner + piece : piece;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = piece;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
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

// The tag is one line at up to this size. A name too long for that at
// `TAG_MIN` is given the cover's whole width, above the barcode, and then
// a second line.
const TAG_MAX = 27;
const TAG_MIN = 13;
const TAG_TWO_LINE_MAX = 18;
// Below this even two lines of a name with no space in it are cut in half.
const TAG_BREAK_BELOW = 9;

// A long name as two lines: at the space nearest its middle, or, with no
// space to break at, down the middle.
const splitTag = (tag: string, anywhere: boolean): string[] | null => {
  const chars = [...tag];
  const middle = chars.length / 2;
  let best = -1;
  chars.forEach((char, index) => {
    if (char !== " ") return;
    if (best < 0 || Math.abs(index - middle) < Math.abs(best - middle)) {
      best = index;
    }
  });
  if (best > 0) {
    return [chars.slice(0, best).join(""), chars.slice(best + 1).join("")];
  }
  if (!anywhere || chars.length < 8) return null;
  const half = Math.ceil(middle);
  return [chars.slice(0, half).join(""), chars.slice(half).join("")];
};

// Where the name block goes: the tag's lines and size, the caption bars under
// it, the y its bottom edge starts from and the y its strap sits at.
type NameLayout = {
  lines: string[];
  size: number;
  barLines: string[];
  // Moved up clear of the barcode, across the cover's width.
  wide: boolean;
  bottom: number;
  top: number;
  // Where the tag's capitals start, and its right edge, shadow included.
  tagTop: number;
  right: number;
};

const TAG_LEADING = 0.84;

const layoutName = (
  ctx: CanvasRenderingContext2D,
  text: RecapCoverText,
  barcodeTop: number,
): NameLayout => {
  const tag = text.tag.toUpperCase();
  const fit = (lines: string[], width: number, max: number) =>
    Math.min(
      max,
      ...lines.map((line) => (10 * width) / displayRuns(ctx, line, 10).width),
    );
  let lines = [tag];
  let size = fit(lines, BESIDE_BARCODE * U, TAG_MAX);
  // A long name moves up clear of the barcode and takes the cover's width
  // (short of the vertical coverline, where there is one).
  const wide = size < TAG_MIN;
  if (wide) {
    const width = (text.vertical ? 72 : 80) * U;
    size = fit(lines, width, TAG_MAX);
    if (size < TAG_MIN) {
      const split = splitTag(tag, size < TAG_BREAK_BELOW);
      if (split) {
        lines = split;
        size = fit(lines, width, TAG_TWO_LINE_MAX);
      }
    }
  }
  ctx.font = body(3.2);
  // A caption bar is its text and 2 units either side. Beside the barcode it
  // must end short of it; above it (a long name), it has more room.
  const barText = (wide ? 52 : BESIDE_BARCODE - 4) * U;
  const barLines = text.bars.flatMap((bar) => wrap(ctx, bar, barText));
  const bottom = wide ? barcodeTop - 2 * U : COVER_HEIGHT - 4 * U;
  const tagBaseline = bottom - barLines.length * 6 * U - 2.4 * U;
  // Where the top line's capitals end, then the strap above them.
  const tagTop =
    tagBaseline - (lines.length - 1) * size * TAG_LEADING * U - size * 0.74 * U;
  const right =
    4.9 * U +
    Math.max(...lines.map((line) => displayRuns(ctx, line, size).width));
  return {
    lines,
    size,
    barLines,
    wide,
    bottom,
    top: tagTop - 7.4 * U,
    tagTop,
    right,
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
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

  // Issue line.
  ctx.font = body(2.9);
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(text.issue, 4 * U, 3.4 * U);
  ctx.textAlign = "right";
  ctx.fillText(text.number, COVER_WIDTH - 4 * U, 3.4 * U);
  // Where the issue line's ink ends, measured with a descender and a kanji
  // too, so the masthead sits at the same height in every language.
  const issueBottom =
    3.4 * U +
    Math.max(
      ...[text.issue, text.number, "gy国"].map(
        (line) => ctx.measureText(line).actualBoundingBoxDescent,
      ),
    );

  // Masthead, sized to span the cover, its capitals a little under the
  // issue line.
  const mast = entrance(time, 0.15, 0.5);
  ctx.save();
  ctx.translate(0, -(1 - mast) * 40 * U);
  ctx.font = display(10);
  const mastSize = Math.min(
    34,
    (10 * 80 * U) / ctx.measureText(text.masthead).width,
  );
  ctx.font = display(mastSize);
  ctx.fillStyle = YELLOW;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const mastAscent = ctx.measureText(text.masthead).actualBoundingBoxAscent;
  ctx.fillText(text.masthead, 3 * U, issueBottom + 1.4 * U + mastAscent);
  ctx.restore();

  // The cover star stands over the masthead. The figure, not the file, is
  // what is placed: renders come framed very differently from game to game,
  // and a file set by its own edges can leave the character half off the
  // cover. It is as tall as the space under the issue line allows, or as
  // wide as the cover and a little more for a broad pose, centred right of
  // the middle so the coverlines keep the left.
  if (assets.art) {
    const rise = entrance(time, 0.4, 0.7);
    const figure = getArtBounds(assets.art);
    const scale = Math.min(
      (ART_HEIGHT * U) / figure.h,
      (ART_WIDTH * U) / figure.w,
    );
    const left = ART_CENTRE * U - (figure.x + figure.w / 2) * scale;
    const top = ART_TOP * U - figure.y * scale + (1 - rise) * 40 * U;
    ctx.save();
    ctx.globalAlpha = rise;
    ctx.drawImage(
      assets.art,
      left,
      top,
      assets.art.width * scale,
      assets.art.height * scale,
    );
    ctx.restore();
  }

  const barcodeTop = COVER_HEIGHT - 17 * U;
  const name = layoutName(ctx, text, barcodeTop);

  // Coverlines. One that a long name's block would cover is left out.
  let y = 39 * U;
  text.lines.forEach((line, index) => {
    if (y + 18.5 * U > name.top) return;
    const slide = entrance(time, 0.9 + index * 0.13, 0.45);
    ctx.save();
    ctx.globalAlpha = slide;
    ctx.translate(-(1 - slide) * 14 * U, 0);
    const baseline = y + 10.4 * U;
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.3 * U;
    ctx.strokeStyle = INK;
    ctx.fillStyle = YELLOW;
    // The outline's outer edge lines up with the caption bar's. Every run is
    // outlined before any is filled, so no outline cuts into a neighbour.
    const inkX = 4 * U + ctx.lineWidth / 2;
    drawDisplay(ctx, line.value, inkX, baseline, 13, (run, x, runY) =>
      ctx.strokeText(run, x, runY),
    );
    drawDisplay(ctx, line.value, inkX, baseline, 13, (run, x, runY) =>
      ctx.fillText(run, x, runY),
    );
    drawBar(ctx, line.caption, 4 * U, y + 12.4 * U);
    ctx.restore();
    y += 21.5 * U;
  });

  // Vertical coverline. A long one is set smaller, so it ends above the
  // barcode.
  if (text.vertical) {
    const rise = entrance(time, 1.5, 0.5);
    // A number of up to three digits shares one square, set across it.
    const chars = text.vertical.match(/\d{1,3}|./gu) ?? [];
    const restTop = 80 * U;
    const room = barcodeTop - 2 * U - restTop - 5 * U;
    const size = Math.min(3.6, room / (chars.length * 1.12 * U));
    const step = size * 1.12 * U;
    const barWidth = 6.4 * U;
    const barHeight = chars.length * step + 5 * U;
    const x = COVER_WIDTH - 3 * U - barWidth;
    const top = restTop + (1 - rise) * 7 * U;
    ctx.save();
    ctx.globalAlpha = rise;
    ctx.fillStyle = INK;
    ctx.fillRect(x, top, barWidth, barHeight);
    ctx.font = body(size);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    chars.forEach((char, index) => {
      drawVerticalChar(
        ctx,
        char,
        x + barWidth / 2,
        top + 2.5 * U + step * (index + 0.5),
        size * U,
      );
    });
    ctx.restore();
  }

  // Name block, built up from the bottom edge.
  const nameIn = entrance(time, 1.3, 0.5);
  ctx.save();
  ctx.globalAlpha = nameIn;
  ctx.translate(0, (1 - nameIn) * 7 * U);
  let bottom = name.bottom;
  [...name.barLines].reverse().forEach((line) => {
    bottom -= 5.4 * U;
    drawBar(ctx, line, 4 * U, bottom);
    bottom -= 0.6 * U;
  });
  let tagBaseline = bottom - 2.4 * U;
  [...name.lines].reverse().forEach((line) => {
    // The shadow first, then the face, whose ink lines up with the bars.
    ctx.fillStyle = INK;
    drawDisplay(
      ctx,
      line,
      4.9 * U,
      tagBaseline + 0.9 * U,
      name.size,
      (run, x, runY) => ctx.fillText(run, x, runY),
    );
    ctx.fillStyle = "#fff";
    drawDisplay(ctx, line, 4 * U, tagBaseline, name.size, (run, x, runY) =>
      ctx.fillText(run, x, runY),
    );
    tagBaseline -= name.size * TAG_LEADING * U;
  });
  drawBar(ctx, text.strap, 4 * U, name.top, YELLOW);
  ctx.restore();

  // Player type sticker.
  const stamp = entrance(time, 1.8, 0.45);
  if (stamp > 0) {
    const radius = 17 * U;
    const centreX = COVER_WIDTH - (text.vertical ? 30 : 23) * U;
    ctx.save();
    // A name across the whole cover pushes the sticker up above it, and so
    // does one beside the barcode that reaches under it (a wide name, or one
    // that captions running to several lines have lifted).
    const rest = COVER_HEIGHT - 53 * U;
    ctx.translate(
      centreX,
      name.wide
        ? Math.min(rest, name.top - 2 * U - radius)
        : name.right > centreX - radius
          ? Math.min(rest, name.tagTop - 2 * U - radius)
          : rest,
    );
    ctx.rotate((10 * Math.PI) / 180);
    ctx.scale(2.6 - 1.6 * stamp, 2.6 - 1.6 * stamp);
    ctx.globalAlpha = stamp;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const r = i % 2 ? radius * 0.88 : radius;
      const angle = (i / 40) * Math.PI * 2;
      ctx.lineTo(r * Math.cos(angle), r * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const words = text.stickerName.toUpperCase().split(" ");
    ctx.font = display(7.5);
    const widest = Math.max(...words.map((w) => ctx.measureText(w).width));
    const size = Math.min(7.5, (7.5 * 25 * U) / widest);
    const lineHeight = size * 0.92 * U;
    const blockTop = -((words.length * lineHeight) / 2) + 1.6 * U;
    ctx.font = body(2.8);
    ctx.fillText(text.stickerLabel, 0, blockTop - 1.4 * U);
    ctx.font = display(size);
    words.forEach((word, index) => {
      ctx.fillText(word, 0, blockTop + lineHeight * (index + 0.86));
    });
    ctx.restore();
  }

  // Barcode: the site's address as Code 128, which a scanner reads. The
  // white box is the clear space it needs either side of the bars.
  const code = entrance(time, 2.1, 0.3);
  if (code > 0) {
    const width = BARCODE_WIDTH * U;
    const height = 13 * U;
    const x = COVER_WIDTH - 4 * U - width;
    const top = barcodeTop;
    ctx.save();
    ctx.globalAlpha = code;
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, top, width, height);
    ctx.fillStyle = INK;
    const widths = encodeCode128(text.site);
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
    ctx.fillText(text.site, x + width / 2, top + height - 1.1 * U);
    ctx.restore();
  }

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
