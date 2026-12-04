import {
  BARCODE_WIDTH,
  COVER_HEIGHT,
  COVER_WIDTH,
  FEATURE_HEIGHT,
  INK,
  RED,
  U,
  body,
  displayRuns,
  drawBarcode,
  drawDisplay,
  drawFeatureBox,
  drawHead,
  drawVerticalLine,
  ellipsize,
  entrance,
  fitDisplay,
  fitFigure,
  type RecapCoverAssets,
  type RecapCoverText,
} from "./kit";

// The cover: a newsweekly's. A coloured border around a studio portrait, the
// masthead behind the cover star's head, the other characters as two small
// portraits down the left, and one centred statement at the foot (the name,
// the player type, then the year in three numbers).

const BORDER = 3.6;

export const drawFrameCover = (
  ctx: CanvasRenderingContext2D,
  text: RecapCoverText,
  assets: RecapCoverAssets,
  time = Infinity,
) => {
  const W = COVER_WIDTH;
  const H = COVER_HEIGHT;
  const inner = {
    x: BORDER * U,
    y: BORDER * U,
    w: W - 2 * BORDER * U,
    h: H - 2 * BORDER * U,
  };

  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, W, H);

  // Studio backdrop: lit from the top, falling off towards the floor.
  ctx.save();
  ctx.beginPath();
  ctx.rect(inner.x, inner.y, inner.w, inner.h);
  ctx.clip();
  const backdrop = ctx.createRadialGradient(
    44 * U,
    54 * U,
    10 * U,
    44 * U,
    70 * U,
    110 * U,
  );
  backdrop.addColorStop(0, "#f6f4ee");
  backdrop.addColorStop(1, "#b9b4a8");
  ctx.fillStyle = backdrop;
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);

  // Issue line.
  ctx.font = body(2.6);
  ctx.fillStyle = INK;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(text.issue, 6.4 * U, 6 * U);
  ctx.textAlign = "right";
  ctx.fillText(text.number, W - 6.4 * U, 6 * U);

  // Masthead, centred, behind the cover star.
  const mast = entrance(time, 0.15, 0.5);
  const mastSize = fitDisplay(ctx, text.masthead, 70 * U, 31);
  const mastWidth = displayRuns(ctx, text.masthead, mastSize).width;
  ctx.save();
  ctx.globalAlpha = mast;
  ctx.fillStyle = RED;
  drawDisplay(
    ctx,
    text.masthead,
    (W - mastWidth) / 2,
    (11.4 + mastSize * 0.74) * U - (1 - mast) * 8 * U,
    mastSize,
    (run, rx, ry) => ctx.fillText(run, rx, ry),
  );
  ctx.restore();

  if (assets.art) {
    const rise = entrance(time, 0.4, 0.7);
    const place = fitFigure(assets.art, {
      centre: 44 * U,
      top: 24 * U,
      width: 86 * U,
      height: 106 * U,
    });
    ctx.save();
    ctx.globalAlpha = rise;
    ctx.drawImage(
      assets.art,
      place.left,
      place.top + (1 - rise) * 30 * U,
      place.width,
      place.height,
    );
    ctx.restore();
  }

  // The foot of the portrait goes dark for the words.
  const shade = ctx.createLinearGradient(0, 84 * U, 0, 126 * U);
  shade.addColorStop(0, "rgba(14, 13, 19, 0)");
  shade.addColorStop(1, "rgba(14, 13, 19, 0.94)");
  ctx.fillStyle = shade;
  ctx.fillRect(inner.x, 84 * U, inner.w, H - 84 * U);
  ctx.restore();

  // The other characters, as two small portraits down the left of the
  // picture: ringed in white, under a label on ink like the strap. No names: the
  // faces say who they are.
  if (assets.others.length) {
    const pop = entrance(time, 1.4, 0.4);
    const radius = 6.2 * U;
    const centreX = 6.4 * U + radius + 0.6 * U;
    ctx.save();
    ctx.globalAlpha = pop;
    ctx.font = body(2.1);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const label = ellipsize(ctx, text.alsoLabel.toUpperCase(), 26 * U);
    ctx.fillStyle = INK;
    ctx.fillRect(
      6.4 * U,
      40 * U,
      ctx.measureText(label).width + 2.6 * U,
      4.2 * U,
    );
    ctx.fillStyle = "#fff";
    ctx.fillText(label, 7.7 * U, 42.2 * U);
    assets.others.slice(0, 2).forEach((other, index) => {
      const centreY = (52 + index * 14.6) * U;
      ctx.save();
      ctx.beginPath();
      ctx.arc(centreX, centreY, radius + 0.6 * U, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
      ctx.fillStyle = index % 2 ? INK : RED;
      ctx.fill();
      ctx.clip();
      drawHead(ctx, other, centreX, centreY, radius * 2);
      ctx.restore();
    });
    ctx.restore();
  }

  // A Japanese cover's vertical coverline, down the right of the portrait.
  if (text.vertical) {
    const rise = entrance(time, 1.5, 0.5);
    ctx.save();
    ctx.globalAlpha = rise;
    const top = 46 * U;
    const room = 44 * U;
    const chars = text.vertical.match(/\d{1,3}|./gu) ?? [];
    const size = Math.min(3.4, room / (chars.length * 1.12 * U));
    const height = chars.length * size * 1.12 * U;
    ctx.fillStyle = INK;
    ctx.fillRect(W - 12.4 * U, top - 2.2 * U, 6 * U, height + 4.4 * U);
    ctx.fillStyle = "#fff";
    drawVerticalLine(ctx, text.vertical, W - 9.4 * U, top, 3.4, room);
    ctx.restore();
  }

  // Bottom row: the best tournament and the barcode.
  const rowTop = H - (BORDER + 2.6 + 13) * U;
  const code = entrance(time, 2.1, 0.3);
  if (text.feature) {
    ctx.save();
    ctx.globalAlpha = entrance(time, 1.7, 0.4);
    drawFeatureBox(
      ctx,
      text.feature,
      assets.icon,
      6.4 * U,
      rowTop + (13 - FEATURE_HEIGHT) * U,
      45.6 * U,
      { bg: "#fff", fg: INK, accent: RED },
    );
    ctx.restore();
  }
  if (code > 0) {
    ctx.save();
    ctx.globalAlpha = code;
    drawBarcode(ctx, text.site, W - 6.4 * U - BARCODE_WIDTH * U, rowTop);
    ctx.restore();
  }

  // The year in three numbers, a column each: the number, what it counts in
  // small capitals, and a quieter note under that. Every number is set at
  // the size the widest of them fits at, so the row reads as one line.
  const statsIn = entrance(time, 1.5, 0.5);
  ctx.save();
  ctx.globalAlpha = statsIn;
  ctx.translate(0, (1 - statsIn) * 5 * U);
  const columns = text.lines.slice(0, 3);
  const columnWidth = (W - 12.8 * U) / Math.max(1, columns.length);
  const valueBaseline = rowTop - 12.6 * U;
  const valueSize = Math.min(
    ...columns.map((line) =>
      fitDisplay(ctx, line.figure, columnWidth - 4 * U, 10),
    ),
  );
  columns.forEach((line, index) => {
    const centre = 6.4 * U + columnWidth * (index + 0.5);
    const width = displayRuns(ctx, line.figure, valueSize).width;
    ctx.fillStyle = "#fff";
    drawDisplay(
      ctx,
      line.figure,
      centre - width / 2,
      valueBaseline,
      valueSize,
      (run, rx, ry) => ctx.fillText(run, rx, ry),
    );
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = body(2.2);
    ctx.fillStyle = "#fff";
    ctx.fillText(
      ellipsize(ctx, line.label.toUpperCase(), columnWidth - 2.4 * U),
      centre,
      valueBaseline + 3.9 * U,
    );
    if (line.note) {
      ctx.font = body(2.1);
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.fillText(
        ellipsize(ctx, line.note, columnWidth - 2.4 * U),
        centre,
        valueBaseline + 7 * U,
      );
    }
    if (index > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(
        6.4 * U + columnWidth * index - 0.1 * U,
        valueBaseline - 7.4 * U,
        0.2 * U,
        15 * U,
      );
    }
  });
  ctx.restore();

  // The statement: who, and what kind of player the year made them.
  const nameIn = entrance(time, 1.2, 0.5);
  ctx.save();
  ctx.globalAlpha = nameIn;
  ctx.translate(0, (1 - nameIn) * 7 * U);
  const typeBaseline = valueBaseline - 12.2 * U;
  ctx.font = body(2.7);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const typeLine = ellipsize(
    ctx,
    `${text.typeLabel} — ${text.typeName}`.toUpperCase(),
    74 * U,
  );
  const typeWidth = ctx.measureText(typeLine).width;
  ctx.fillStyle = RED;
  ctx.fillRect(
    W / 2 - typeWidth / 2 - 2 * U,
    typeBaseline - 3.6 * U,
    typeWidth + 4 * U,
    5.2 * U,
  );
  ctx.fillStyle = "#fff";
  ctx.fillText(typeLine, W / 2, typeBaseline);

  const tag = text.tag.toUpperCase();
  const tagSize = fitDisplay(ctx, tag, 76 * U, 25);
  const tagWidth = displayRuns(ctx, tag, tagSize).width;
  const tagBaseline = typeBaseline - 5.6 * U;
  ctx.fillStyle = "#fff";
  drawDisplay(
    ctx,
    tag,
    (W - tagWidth) / 2,
    tagBaseline,
    tagSize,
    (run, rx, ry) => ctx.fillText(run, rx, ry),
  );
  // The strap, on ink: the portrait behind it can be any colour.
  ctx.font = body(2.7);
  ctx.textAlign = "center";
  const strap = text.strap.toUpperCase();
  const strapWidth = ctx.measureText(strap).width;
  const strapBaseline = tagBaseline - (tagSize * 0.74 + 2.8) * U;
  ctx.fillStyle = INK;
  ctx.fillRect(
    W / 2 - strapWidth / 2 - 2 * U,
    strapBaseline - 3.6 * U,
    strapWidth + 4 * U,
    5.2 * U,
  );
  ctx.fillStyle = "#fff";
  ctx.fillText(strap, W / 2, strapBaseline);
  ctx.restore();
};
