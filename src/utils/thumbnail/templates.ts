import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

import type {
  ThumbnailTemplateId,
  ThumbnailTextInk,
  ThumbnailTextRole,
} from "@/types/thumbnail/Thumbnail";
import {
  drawArt,
  drawLogo,
  drawName,
  drawText,
  fillPoly,
  H,
  inkOn,
  NIGHT,
  PAPER,
  poly,
  resolveTextInk,
  textScale,
  textStyle,
  W,
  withAlpha,
  type Painter,
  type Rect,
} from "@/utils/thumbnail/painter";

export type ThumbnailTemplate = {
  id: ThumbnailTemplateId;
  label: MessageDescriptor;
  // Where each player's art sits, for dragging it on the preview.
  artBoxes: [Rect, Rect];
  // What each text is drawn in until the user changes it (colors as hex):
  // the Look panel shows these on its controls.
  ink: Record<ThumbnailTextRole, ThumbnailTextInk>;
  draw: (p: Painter) => void;
};

// White and dark at 62%, for a sponsor beside its name.
const QUIET = "#ffffff9e";
const QUIET_DARK = "#0b0b109e";

// White lettering on dark bands, dark lettering on the white foot.
// The outlined VS of the templates that draw it over the art.
const vsInk = (size: number): ThumbnailTextInk => ({
  fill: PAPER,
  stroke: NIGHT,
  strokeWidth: Math.round(size * 0.13),
});

const bandInk = (vsSize: number): ThumbnailTemplate["ink"] => ({
  name: { fill: PAPER },
  sponsor: { fill: QUIET },
  round: { fill: NIGHT },
  event: { fill: NIGHT },
  vs: vsInk(vsSize),
});

const drawVs = (p: Painter, x: number, y: number, size: number) =>
  drawText(p, "VS", {
    x,
    y,
    maxWidth: size * 2,
    size,
    ...vsInk(size),
    role: "vs",
  });

// Two colors meeting on a slanted line, names in a band across the top and
// the event and round in a band across the bottom.
const split: ThumbnailTemplate = {
  id: "split",
  label: msg`Split`,
  artBoxes: [
    { x: 0, y: 104, w: 640, h: 528 },
    { x: 640, y: 104, w: 640, h: 528 },
  ],
  ink: bandInk(150),
  draw: (p) => {
    const { ctx, scene } = p;
    const { look, match } = scene;
    // The line runs from x=690 at the top to x=590 at the bottom.
    fillPoly(
      ctx,
      [
        [0, 0],
        [690, 0],
        [590, H],
        [0, H],
      ],
      look.left,
    );
    fillPoly(
      ctx,
      [
        [690, 0],
        [W, 0],
        [W, H],
        [590, H],
      ],
      look.right,
    );

    drawArt(p, 0, split.artBoxes[0], {
      clip: () =>
        poly(ctx, [
          [0, 104],
          [668, 104],
          [594, 632],
          [0, 632],
        ]),
      shadow: "rgba(0, 0, 0, 0.35)",
    });
    drawArt(p, 1, split.artBoxes[1], {
      clip: () =>
        poly(ctx, [
          [684, 104],
          [W, 104],
          [W, 632],
          [610, 632],
        ]),
      shadow: "rgba(0, 0, 0, 0.35)",
    });
    fillPoly(
      ctx,
      [
        [682, 0],
        [698, 0],
        [598, H],
        [582, H],
      ],
      NIGHT,
    );

    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, W, 104);
    const name = {
      y: 54,
      maxWidth: 540,
      size: 62,
      fill: PAPER,
      sponsorFill: QUIET,
      role: "name" as const,
    };
    drawName(p, match.sides[0], { ...name, x: 320 });
    drawName(p, match.sides[1], { ...name, x: 960 });

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 632, W, 88);
    const hasLogo = !!p.assets.logo;
    const foot = {
      y: 678,
      maxWidth: hasLogo ? 500 : 560,
      size: 40,
      fill: NIGHT,
    };
    drawText(p, look.eventText, {
      ...foot,
      x: 40,
      align: "left",
      role: "event",
    });
    drawText(p, match.round, {
      ...foot,
      x: W - 40,
      align: "right",
      role: "round",
    });
    drawLogo(p, 640, 638, 136);

    drawVs(p, 640, 360, 150);
  },
};

// The diagonal crosses the exact centre of the graphic, where the VS sits,
// with the white stripe centred on it. The stripe ends behind the name band,
// which is split in its own middle by a gap at the same lean, so the two
// plates are the same size.
const SLASH_BAND_TOP = 540;
const SLASH_BAND_BOTTOM = 656;
const SLASH_BAND_MIDDLE = (SLASH_BAND_TOP + SLASH_BAND_BOTTOM) / 2;
const SLASH_HALF_STRIPE = 19;
const SLASH_HALF_GAP = 36;
const SLASH_LEAN = 1 / 4;
const slashX = (y: number) => W / 2 + (H / 2 - y) * SLASH_LEAN;
// The middle of the gap between the name plates at a height.
const slashGapX = (y: number) => W / 2 + (SLASH_BAND_MIDDLE - y) * SLASH_LEAN;

const slash: ThumbnailTemplate = {
  id: "slash",
  label: msg`Slash`,
  artBoxes: [
    { x: 0, y: 30, w: 640, h: 630 },
    { x: 640, y: 30, w: 640, h: 630 },
  ],
  ink: bandInk(136),
  draw: (p) => {
    const { ctx, scene } = p;
    const { look, match } = scene;
    // Everything left (or right) of the line, `gap` away from it.
    const leftOf = (gap: number) => [
      [0, 0],
      [slashX(0) - gap, 0],
      [slashX(H) - gap, H],
      [0, H],
    ];
    const rightOf = (gap: number) => [
      [slashX(0) + gap, 0],
      [W, 0],
      [W, H],
      [slashX(H) + gap, H],
    ];

    fillPoly(ctx, leftOf(0), look.left);
    fillPoly(ctx, rightOf(0), look.right);

    drawArt(p, 0, slash.artBoxes[0], {
      clip: () => poly(ctx, leftOf(SLASH_HALF_STRIPE)),
      shadow: "rgba(0, 0, 0, 0.35)",
    });
    drawArt(p, 1, slash.artBoxes[1], {
      clip: () => poly(ctx, rightOf(SLASH_HALF_STRIPE)),
      shadow: "rgba(0, 0, 0, 0.35)",
    });
    fillPoly(
      ctx,
      [
        [slashX(0) - SLASH_HALF_STRIPE, 0],
        [slashX(0) + SLASH_HALF_STRIPE, 0],
        [slashX(H) + SLASH_HALF_STRIPE, H],
        [slashX(H) - SLASH_HALF_STRIPE, H],
      ],
      PAPER,
    );

    fillPoly(
      ctx,
      [
        [0, SLASH_BAND_TOP],
        [slashGapX(SLASH_BAND_TOP) - SLASH_HALF_GAP, SLASH_BAND_TOP],
        [slashGapX(SLASH_BAND_BOTTOM) - SLASH_HALF_GAP, SLASH_BAND_BOTTOM],
        [0, SLASH_BAND_BOTTOM],
      ],
      NIGHT,
    );
    fillPoly(
      ctx,
      [
        [slashGapX(SLASH_BAND_TOP) + SLASH_HALF_GAP, SLASH_BAND_TOP],
        [W, SLASH_BAND_TOP],
        [W, SLASH_BAND_BOTTOM],
        [slashGapX(SLASH_BAND_BOTTOM) + SLASH_HALF_GAP, SLASH_BAND_BOTTOM],
      ],
      NIGHT,
    );
    const name = {
      y: SLASH_BAND_MIDDLE,
      maxWidth: 520,
      size: 62,
      fill: PAPER,
      sponsorFill: QUIET,
      role: "name" as const,
    };
    drawName(p, match.sides[0], { ...name, x: 36, align: "left" });
    drawName(p, match.sides[1], { ...name, x: W - 36, align: "right" });

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, SLASH_BAND_BOTTOM, W, H - SLASH_BAND_BOTTOM);
    const foot = { y: 690, maxWidth: 560, size: 32, fill: NIGHT };
    drawText(p, look.eventText, {
      ...foot,
      x: 36,
      align: "left",
      role: "event",
    });
    drawText(p, match.round, {
      ...foot,
      x: W - 36,
      align: "right",
      role: "round",
    });

    drawLogo(p, 104, 104, 132);
    drawVs(p, W / 2, H / 2, 136);
  },
};

// Full-height art with a dark block for each player near the top and one each
// for the event and the round near the bottom. A block is as tall as its text
// plus padding, runs from its edge of the graphic to the centre, and is
// turned about its own middle, all four the same way (rising to the right),
// which leaves a step where a pair meets.
const BANNER_TILT = (2 * Math.PI) / 180;
const banner: ThumbnailTemplate = {
  id: "banner",
  label: msg`Banner`,
  artBoxes: [
    { x: 0, y: 124, w: 640, h: 596 },
    { x: 640, y: 124, w: 640, h: 596 },
  ],
  ink: {
    name: { fill: PAPER },
    sponsor: { fill: QUIET },
    round: { fill: PAPER },
    event: { fill: PAPER },
    vs: vsInk(168),
  },
  draw: (p) => {
    const { ctx, scene } = p;
    const { look, match } = scene;
    ctx.fillStyle = look.left;
    ctx.fillRect(0, 0, 640, H);
    ctx.fillStyle = look.right;
    ctx.fillRect(640, 0, 640, H);
    // The boxes start under the name blocks so heads clear them, but art
    // that is moved or enlarged may use its whole half.
    const half = (x: number) => () => {
      ctx.beginPath();
      ctx.rect(x, 0, W / 2, H);
    };
    drawArt(p, 0, banner.artBoxes[0], {
      clip: half(0),
      shadow: "rgba(0, 0, 0, 0.35)",
    });
    drawArt(p, 1, banner.artBoxes[1], {
      clip: half(W / 2),
      shadow: "rgba(0, 0, 0, 0.35)",
    });

    // A block on one half, turned about its own centre. `draw` works in the
    // block's coordinates: 0 is its middle, the centre of the graphic is
    // 320 towards `inward`.
    const block = (
      index: 0 | 1,
      y: number,
      height: number,
      draw: (inward: 1 | -1) => void,
    ) => {
      const inward = index === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(W / 2 - inward * 320, y);
      ctx.rotate(-BANNER_TILT);
      ctx.fillStyle = NIGHT;
      // Past the outer edge, so the tilt never uncovers the corner.
      ctx.fillRect(inward === 1 ? -400 : -320, -height / 2, 720, height);
      draw(inward);
      ctx.restore();
    };

    const name = {
      x: 0,
      y: 0,
      maxWidth: 560,
      size: 60,
      fill: PAPER,
      sponsorFill: QUIET,
      role: "name" as const,
    };
    // A block is its text's height plus padding, whatever size the text is.
    const nameBlock = 28 + 60 * textScale(p, "name");
    block(0, 82, nameBlock, () => drawName(p, match.sides[0], name));
    block(1, 82, nameBlock, () => drawName(p, match.sides[1], name));

    const hasLogo = !!p.assets.logo;
    const foot = {
      y: 0,
      maxWidth: hasLogo ? 500 : 560,
      size: 38,
      fill: PAPER,
    };
    block(0, H - 66, 24 + 38 * textScale(p, "event"), () =>
      drawText(p, look.eventText, {
        ...foot,
        x: -284,
        align: "left",
        role: "event",
      }),
    );
    block(1, H - 66, 24 + 38 * textScale(p, "round"), () =>
      drawText(p, match.round, {
        ...foot,
        x: 284,
        align: "right",
        role: "round",
      }),
    );
    drawLogo(p, W / 2, H - 84, 140);

    drawVs(p, 640, 372, 168);
  },
};

// Dark ground, each side lit in its color, names large at the bottom.
const night: ThumbnailTemplate = {
  id: "night",
  label: msg`Night`,
  artBoxes: [
    { x: 30, y: 96, w: 590, h: 624 },
    { x: 660, y: 96, w: 590, h: 624 },
  ],
  // The sponsor and the event are opaque: a see-through fill over its own
  // dark edge turns grey.
  ink: {
    name: { fill: PAPER, stroke: NIGHT, strokeWidth: 12 },
    sponsor: { fill: "#c4c4d0" },
    round: { fill: PAPER, stroke: NIGHT, strokeWidth: 10 },
    event: { fill: "#dcdce6", stroke: NIGHT, strokeWidth: 6 },
    // The fill is the hollow letters' line, the outline the dark copy
    // under it.
    vs: { fill: PAPER, stroke: NIGHT, strokeWidth: 18 },
  },
  draw: (p) => {
    const { ctx, scene } = p;
    const { look, match } = scene;
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, W, H);
    const light = (x: number, color: string) => {
      const gradient = ctx.createRadialGradient(x, 400, 40, x, 400, 560);
      gradient.addColorStop(0, withAlpha(color, 0.7));
      gradient.addColorStop(1, withAlpha(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);
    };
    light(300, look.left);
    light(980, look.right);

    // The boxes only place the art here. Clipping to them would cut the
    // glow off in a straight line, so the art is clipped to the whole
    // graphic instead.
    const whole = () => {
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
    };
    drawArt(p, 0, night.artBoxes[0], {
      clip: whole,
      glow: withAlpha(look.left, 0.9),
    });
    drawArt(p, 1, night.artBoxes[1], {
      clip: whole,
      glow: withAlpha(look.right, 0.9),
    });

    const fade = ctx.createLinearGradient(0, 470, 0, H);
    fade.addColorStop(0, withAlpha(NIGHT, 0));
    fade.addColorStop(0.75, withAlpha(NIGHT, 0.92));
    ctx.fillStyle = fade;
    ctx.fillRect(0, 470, W, 250);

    const name = {
      y: 628,
      maxWidth: 540,
      size: 66,
      ...night.ink.name,
      sponsorFill: night.ink.sponsor.fill,
      role: "name" as const,
    };
    drawName(p, match.sides[0], { ...name, x: 56, align: "left" });
    drawName(p, match.sides[1], { ...name, x: W - 56, align: "right" });
    ctx.fillStyle = look.left;
    ctx.fillRect(56, 674, 200, 10);
    ctx.fillStyle = look.right;
    ctx.fillRect(W - 256, 674, 200, 10);

    const hasLogo = !!p.assets.logo;
    drawLogo(p, 640, 76, 104);
    const top = hasLogo ? 162 : 56;
    // Wide poses reach the middle, and light text over a white glove or a
    // blond head cannot be read: every text here carries a dark edge, as the
    // VS does.
    drawText(p, match.round, {
      x: 640,
      y: top,
      maxWidth: 520,
      size: 40,
      ...night.ink.round,
      role: "round",
    });
    drawText(p, look.eventText, {
      x: 640,
      // Under the round, whatever size either is.
      y: top + 12 + 20 * textScale(p, "round") + 12 * textScale(p, "event"),
      maxWidth: 520,
      size: 24,
      ...night.ink.event,
      role: "event",
    });

    // An outline in white alone disappears over light art, so it sits on a
    // dark copy of itself: a thick dark edge and a dark, see-through fill.
    const vs = {
      x: 640,
      y: 400,
      maxWidth: 260,
      size: 120,
      role: "vs" as const,
    };
    const backing = resolveTextInk(night.ink.vs, textStyle(p, "vs"));
    if (backing.strokeWidth > 0) {
      drawText(p, "VS", {
        ...vs,
        fill: withAlpha(backing.stroke, 0.6),
        stroke: backing.stroke,
        strokeWidth: backing.strokeWidth,
        ownColors: true,
      });
    }
    drawText(p, "VS", {
      ...vs,
      fill: PAPER,
      stroke: PAPER,
      strokeWidth: 5,
      hollow: true,
    });
  },
};

// Light ground with the two players on colored cards.
const card: ThumbnailTemplate = {
  id: "card",
  label: msg`Card`,
  artBoxes: [
    { x: 56, y: 124, w: 540, h: 440 },
    { x: 684, y: 124, w: 540, h: 440 },
  ],
  ink: {
    name: { fill: NIGHT },
    sponsor: { fill: QUIET_DARK },
    round: { fill: NIGHT },
    event: { fill: NIGHT },
    vs: { fill: PAPER },
  },
  draw: (p) => {
    const { ctx, scene } = p;
    const { look, match } = scene;
    const ground = "#f3f0e8";
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, W, H);

    const panel = (index: 0 | 1, color: string) => {
      const box = card.artBoxes[index];
      const path = () => {
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 28);
      };
      path();
      ctx.fillStyle = color;
      ctx.fill();
      drawArt(p, index, box, { clip: path, shadow: "rgba(0, 0, 0, 0.3)" });
    };
    panel(0, look.left);
    panel(1, look.right);

    const name = {
      y: 632,
      maxWidth: 540,
      size: 58,
      fill: NIGHT,
      sponsorFill: QUIET_DARK,
      role: "name" as const,
    };
    drawName(p, match.sides[0], { ...name, x: 326 });
    drawName(p, match.sides[1], { ...name, x: 954 });

    const hasLogo = !!p.assets.logo;
    const head = {
      y: 64,
      maxWidth: hasLogo ? 500 : 560,
      size: 36,
      fill: NIGHT,
    };
    drawText(p, look.eventText, {
      ...head,
      x: 56,
      align: "left",
      role: "event",
    });
    drawText(p, match.round, {
      ...head,
      x: W - 56,
      align: "right",
      role: "round",
    });
    drawLogo(p, 640, 62, 110);

    ctx.beginPath();
    ctx.arc(640, 344, 70 * textScale(p, "vs"), 0, Math.PI * 2);
    ctx.fillStyle = NIGHT;
    ctx.fill();
    drawText(p, "VS", {
      x: 640,
      y: 348,
      maxWidth: 110,
      size: 62,
      fill: inkOn(NIGHT),
      role: "vs",
    });
  },
};

export const THUMBNAIL_TEMPLATES: ThumbnailTemplate[] = [
  split,
  slash,
  banner,
  night,
  card,
];

export const getThumbnailTemplate = (
  id: ThumbnailTemplateId,
): ThumbnailTemplate =>
  THUMBNAIL_TEMPLATES.find((template) => template.id === id) ?? split;
