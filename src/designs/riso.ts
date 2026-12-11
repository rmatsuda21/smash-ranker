import {
  Design,
  ElementConfig,
  LayerDesign,
  LoopMotion,
  PlayerDesign,
} from "@/types/top8/Design";
import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";

// A risograph print: cream paper and three inks (pink, yellow, blue), each
// laid down by its own plate. Made for the animated export and meant to be
// calm in it: what the blue plate printed (every outline, and the second
// printing of the title) floats slowly in and out of register, each piece a
// little out of step with the next, while the halftone dots and the hatched
// rules creep along.
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const MARGIN = 80;

const p = (x: number, y: number) => ({ x, y });
const TRANSPARENT = "rgba(0, 0, 0, 0)";

/** Where the blue plate rests: a little down and right of true. */
const SLIP = p(9, 9);
/**
 * How something the blue plate printed moves: it floats round its resting
 * place on a small oval and rocks a touch, smoothly, and each piece a little
 * out of step with the last (`order`), so the misregistration drifts across
 * the sheet and never jumps. Every other piece goes round the other way.
 */
const plateDrift = (
  order: number,
  pivot?: { x: number; y: number },
): LoopMotion => ({
  type: "drift",
  x: order % 2 === 0 ? 5 : -5,
  y: 4,
  turn: pivot ? 0.45 : 0,
  pivot,
  phase: (order * 0.19) % 1,
});

const DOT_PITCH = 26;
const HATCH_PITCH = 16;
/** How far a 45° hatch repeats along a level line. */
const HATCH_REPEAT = HATCH_PITCH * Math.SQRT2;

const colorPalette: Design["colorPalette"] = {
  paper: { color: "rgb(244, 237, 221)", name: "Paper", group: "Background" },
  pink: { color: "rgb(255, 94, 126)", name: "Pink Ink", group: "Inks" },
  yellow: { color: "rgb(255, 204, 51)", name: "Yellow Ink", group: "Inks" },
  blue: { color: "rgb(36, 72, 214)", name: "Blue Ink", group: "Inks" },
  name: { color: "rgb(24, 40, 140)", name: "Name", group: "Text" },
  title: { color: "rgb(24, 40, 140)", name: "Title", group: "Text" },
};

type Card = {
  x: number;
  y: number;
  width: number;
  /** Height of the printed block the figure is on. */
  block: number;
  name: number;
  badge: number;
  icon: number;
  ink: "pink" | "yellow";
};

const BODY_Y = 222;
const BODY_BOTTOM = CANVAS_HEIGHT - MARGIN + 10;
const GUTTER = 36;
const WINNER_WIDTH = 580;
const REST_X = MARGIN + WINNER_WIDTH + 64;
const REST_WIDTH = CANVAS_WIDTH - MARGIN - REST_X;
const nameHeight = (size: number) => Math.round(size * 1.5);

const row = (
  y: number,
  columns: number,
  style: Pick<Card, "block" | "name" | "badge" | "icon">,
  inks: Card["ink"][],
): Card[] => {
  const width = (REST_WIDTH - (columns - 1) * GUTTER) / columns;
  return Array.from({ length: columns }, (_, column) => ({
    x: REST_X + column * (width + GUTTER),
    y,
    width,
    ink: inks[column % inks.length],
    ...style,
  }));
};

const WINNER_NAME = 80;
const ROW_A = { block: 316, name: 42, badge: 76, icon: 42 };
const ROW_B = { block: 250, name: 32, badge: 60, icon: 34 };
const ROW_B_Y = BODY_Y + ROW_A.block + nameHeight(ROW_A.name) + 44;

const CARDS: Card[] = [
  {
    x: MARGIN,
    y: BODY_Y,
    width: WINNER_WIDTH,
    block: BODY_BOTTOM - BODY_Y - nameHeight(WINNER_NAME) - 10,
    name: WINNER_NAME,
    badge: 120,
    icon: 60,
    ink: "pink",
  },
  ...row(BODY_Y, 3, ROW_A, ["yellow", "pink", "yellow"]),
  ...row(ROW_B_Y, 4, ROW_B, ["pink", "yellow", "pink", "yellow"]),
];

const cardElements = (
  { width, block, name, badge, icon, ink }: Card,
  order: number,
): ElementConfig[] => {
  const line = Math.max(5, Math.round(badge / 14));

  return [
    {
      type: "rect",
      id: "block",
      fill: ink,
      position: p(0, 0),
      size: { width, height: block },
    },
    // The same block's screen of dots, in the other warm ink.
    {
      type: "pattern",
      id: "blockDots",
      pattern: "dots",
      color: ink === "pink" ? "yellow" : "pink",
      opacity: 0.55,
      spacing: Math.round(badge / 4),
      weight: badge / 22,
      angle: 30,
      position: p(0, 0),
      size: { width, height: block },
    },
    // The figure, with its blue printing fallen to one side.
    {
      type: "characterImage",
      id: "character",
      position: p(0, 0),
      size: { width, height: block },
      shadowColor: "blue",
      shadowBlur: 0,
      shadowOffset: p(line * 1.6, line * 1.6),
      shadowOpacity: 1,
    },
    {
      type: "altCharacterImage",
      id: "altCharacters",
      position: p(width - icon - 12, 12),
      size: { width: icon, height: block - 24 },
      justify: "start",
      gap: 6,
    },
    {
      type: "playerFlag",
      conditions: [DesignPlaceholder.PLAYER_COUNTRY],
      position: p(12, block - icon * 0.7 - 12),
      size: { width: icon, height: icon * 0.7 },
      fillMode: "contain",
    },
    // The blue plate's outline of the block.
    {
      type: "rect",
      id: "blockOutline",
      fill: TRANSPARENT,
      stroke: "blue",
      strokeWidth: line,
      position: SLIP,
      size: { width, height: block },
      motion: plateDrift(order, p(SLIP.x + width / 2, SLIP.y + block / 2)),
    },
    {
      type: "rect",
      id: "badge",
      fill: "paper",
      stroke: "blue",
      strokeWidth: line,
      cornerRadius: badge / 2,
      position: p(-badge * 0.3, -badge * 0.3),
      size: { width: badge, height: badge },
    },
    {
      type: "smartText",
      id: "placementText",
      text: DesignPlaceholder.PLAYER_PLACEMENT,
      fontSize: badge * 0.58,
      fill: "blue",
      align: "center",
      verticalAlign: "middle",
      position: p(-badge * 0.3, -badge * 0.3),
      size: { width: badge, height: badge },
    },
    {
      type: "flexGroup",
      id: "nameLine",
      position: p(0, block + 12),
      size: { width, height: nameHeight(name) },
      direction: "row",
      align: "center",
      justify: "start",
      gap: name * 0.3,
      elements: [
        {
          type: "smartText",
          id: "prefixText",
          text: DesignPlaceholder.PLAYER_PREFIX,
          conditions: [DesignPlaceholder.PLAYER_PREFIX],
          fontSize: name * 0.62,
          fill: "pink",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: nameHeight(name) },
          flex: { shrink: true },
        },
        {
          type: "smartText",
          id: "tagText",
          text: DesignPlaceholder.PLAYER_TAG,
          fontSize: name,
          fill: "name",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: nameHeight(name) },
          flex: { shrink: true },
        },
      ],
    },
  ];
};

const cardHeight = (card: Card) => card.block + 12 + nameHeight(card.name);

const basePlayer: PlayerDesign = {
  position: p(CARDS[1].x, CARDS[1].y),
  size: { width: CARDS[1].width, height: cardHeight(CARDS[1]) },
  scale: { x: 1, y: 1 },
  elements: cardElements(CARDS[1], 1),
};

const players: Design["players"] = CARDS.map((card, index) => ({
  id: `player-${index}`,
  position: p(card.x, card.y),
  size: { width: card.width, height: cardHeight(card) },
  elements: cardElements(card, index),
}));

/** A rule of slanted lines that run along it: a strip one repeat longer
 *  than its window, behind a clip. */
const hatchedRule = (
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): ElementConfig => ({
  type: "group",
  id,
  position: p(x, y),
  size: { width, height },
  clipPoints: [p(0, 0), p(width, 0), p(width, height), p(0, height)],
  elements: [
    {
      type: "pattern",
      pattern: "lines",
      color,
      spacing: HATCH_PITCH,
      weight: HATCH_PITCH / 2,
      angle: 45,
      position: p(-HATCH_REPEAT, -height),
      size: { width: width + 2 * HATCH_REPEAT, height: 3 * height },
      motion: { type: "scroll", x: HATCH_REPEAT },
    },
  ],
});

const SUN = 690;
const SUN_CENTRE = p(MARGIN + WINNER_WIDTH / 2, 650);
const TITLE_WIDTH = 1180;
const ICON = 108;

const background: LayerDesign = {
  elements: [
    {
      type: "rect",
      fill: "paper",
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    // A screen of blue dots over the whole sheet, creeping down and right by
    // one dot. One dot bigger than the sheet each way.
    {
      type: "pattern",
      id: "sheetDots",
      pattern: "dots",
      color: "blue",
      opacity: 0.13,
      spacing: DOT_PITCH,
      weight: 4.5,
      position: p(-DOT_PITCH, -DOT_PITCH),
      size: {
        width: CANVAS_WIDTH + DOT_PITCH,
        height: CANVAS_HEIGHT + DOT_PITCH,
      },
      motion: { type: "scroll", x: DOT_PITCH, y: DOT_PITCH },
    },
    // A yellow sun behind the winner, and the blue plate's ring round it.
    {
      type: "rect",
      id: "sun",
      fill: "yellow",
      cornerRadius: SUN / 2,
      position: p(SUN_CENTRE.x - SUN / 2, SUN_CENTRE.y - SUN / 2),
      size: { width: SUN, height: SUN },
    },
    {
      type: "rect",
      id: "sunOutline",
      fill: TRANSPARENT,
      stroke: "blue",
      strokeWidth: 8,
      cornerRadius: SUN / 2,
      position: p(
        SUN_CENTRE.x - SUN / 2 + SLIP.x * 1.5,
        SUN_CENTRE.y - SUN / 2 + SLIP.y * 1.5,
      ),
      size: { width: SUN, height: SUN },
      motion: plateDrift(3),
    },
    hatchedRule("ruleTop", MARGIN, 180, CANVAS_WIDTH - 2 * MARGIN, 14, "pink"),
    hatchedRule("ruleFoot", REST_X, CANVAS_HEIGHT - 52, REST_WIDTH, 14, "blue"),
  ],
};

const titleText = (
  id: string,
  fill: string,
  offset: { x: number; y: number },
): ElementConfig => ({
  type: "smartText",
  id,
  textId: "tournamentName",
  fontSize: 76,
  fill,
  verticalAlign: "middle",
  position: p(MARGIN + offset.x, 50 + offset.y),
  size: { width: TITLE_WIDTH, height: 92 },
});

const tournament: LayerDesign = {
  elements: [
    // The title is printed twice: pink, and blue over it out of register.
    titleText("tournamentNamePink", "pink", p(0, 0)),
    {
      ...titleText("tournamentNameText", "title", p(-6, -5)),
      motion: plateDrift(6),
    },
    {
      type: "smartText",
      id: "tournamentInfoText",
      textId: "tournamentInfo",
      fontSize: 26,
      letterSpacing: 2,
      fill: "blue",
      verticalAlign: "middle",
      selectable: true,
      position: p(MARGIN, 138),
      size: { width: TITLE_WIDTH, height: 36 },
    },
    {
      type: "tournamentIcon",
      id: "tournamentIcon",
      name: "Tournament Icon",
      conditions: [RenderCondition.TOURNAMENT_ICON],
      selectable: true,
      position: p(CANVAS_WIDTH - MARGIN - ICON, 56),
      size: { width: ICON, height: ICON },
      fillMode: "contain",
    },
  ],
};

export const risoDesign: Design = {
  name: "Riso",
  canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  canvasDisplayScale: 0.25,
  colorPalette,
  textPalette: {
    tournamentName: {
      text: `${DesignPlaceholder.TOURNAMENT_NAME}`,
      name: "Tournament Name",
    },
    tournamentInfo: {
      text: `${DesignPlaceholder.EVENT_NAME} ✳ ${DesignPlaceholder.TOURNAMENT_DATE} ✳ ${DesignPlaceholder.ENTRANTS} Entrants`,
      name: "Tournament Info",
    },
  },
  background,
  tournament,
  basePlayer,
  players,
};
