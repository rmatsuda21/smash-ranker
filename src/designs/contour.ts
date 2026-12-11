import {
  Design,
  ElementConfig,
  LayerDesign,
  PlayerDesign,
} from "@/types/top8/Design";
import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";
import { contourLines } from "@/utils/top8/contourLines";

// A survey map at night: the contour lines of a made-up terrain, with the
// players on smoked glass cards over it, so the land shows through. Made for
// the animated export and meant to be calm in it: each height's lines sway a
// little later than the height below, so a slow swell passes up through the
// land, and the survey points send out a ring now and then.
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const MARGIN = 80;

const p = (x: number, y: number) => ({ x, y });
const TRANSPARENT = "rgba(0, 0, 0, 0)";
const MEDIUM = 500;
const BOLD = 700;

const colorPalette: Design["colorPalette"] = {
  ground: { color: "rgb(11, 34, 38)", name: "Ground", group: "Background" },
  line: { color: "rgb(92, 190, 172)", name: "Contours", group: "Background" },
  grid: { color: "rgb(150, 220, 205)", name: "Grid", group: "Background" },
  card: { color: "rgb(5, 20, 23)", name: "Card", group: "Player" },
  edge: { color: "rgb(126, 214, 196)", name: "Card Edge", group: "Player" },
  name: { color: "rgb(232, 246, 241)", name: "Name", group: "Text" },
  accent: { color: "rgb(244, 196, 104)", name: "Accent", group: "Text" },
  title: { color: "rgb(232, 246, 241)", name: "Title", group: "Text" },
};

/** The land: a few hills and a gentle roll over all of it. */
const HILLS = [
  { x: 380, y: 660, spread: 430, height: 1 },
  { x: 1520, y: 250, spread: 340, height: 0.82 },
  { x: 1230, y: 1010, spread: 300, height: 0.66 },
  { x: 900, y: 60, spread: 250, height: 0.42 },
];
const terrain = (x: number, y: number): number =>
  HILLS.reduce(
    (sum, hill) =>
      sum +
      hill.height *
        Math.exp(
          -((x - hill.x) ** 2 + (y - hill.y) ** 2) / (2 * hill.spread ** 2),
        ),
    0.05 * Math.sin(x / 170 + 1) * Math.cos(y / 130),
  );

const LEVELS = 15;
const LEVEL_FROM = 0.1;
const LEVEL_STEP = 0.062;
/** Every fifth line is drawn heavier, as on a map. */
const INDEX_EVERY = 5;
/** The field is drawn a little past the canvas, so a line swaying inwards
 *  never shows its end. */
const OVERDRAW = 40;

/** One group of lines per height. Each sways a fifteenth of a cycle after
 *  the one below, which reads as a swell passing through the land. */
const contours = (): ElementConfig[] =>
  Array.from({ length: LEVELS }, (_, level): ElementConfig => {
    const index = level % INDEX_EVERY === 0;
    return {
      type: "group",
      id: `contours-${level}`,
      position: p(-OVERDRAW, -OVERDRAW),
      motion: { type: "sway", x: 7, y: 5, phase: level / LEVELS },
      elements: contourLines(
        (x, y) => terrain(x - OVERDRAW, y - OVERDRAW),
        LEVEL_FROM + level * LEVEL_STEP,
        {
          width: CANVAS_WIDTH + 2 * OVERDRAW,
          height: CANVAS_HEIGHT + 2 * OVERDRAW,
        },
        40,
      ).map((line): ElementConfig => ({
        type: "polygon",
        position: p(0, 0),
        points: line.points,
        closed: line.closed,
        tension: 0.5,
        stroke: "line",
        strokeWidth: index ? 2.5 : 1.25,
        lineJoin: "round",
        opacity: index ? 0.85 : 0.5,
      })),
    };
  });

/** The map's grid: faint lines every 240. */
const GRID_PITCH = 240;
const gridLines = (): ElementConfig[] => [
  ...Array.from(
    { length: Math.floor(CANVAS_WIDTH / GRID_PITCH) },
    (_, i): ElementConfig => ({
      type: "rect",
      fill: "grid",
      opacity: 0.09,
      position: p((i + 1) * GRID_PITCH, 0),
      size: { width: 1.5, height: CANVAS_HEIGHT },
    }),
  ),
  ...Array.from(
    { length: Math.floor(CANVAS_HEIGHT / GRID_PITCH) },
    (_, i): ElementConfig => ({
      type: "rect",
      fill: "grid",
      opacity: 0.09,
      position: p(0, (i + 1) * GRID_PITCH),
      size: { width: CANVAS_WIDTH, height: 1.5 },
    }),
  ),
];

const PING_POINTS = 40;

/** A survey point: a small cross, and a ring that spreads from it and
 *  fades. */
const surveyPoint = (
  id: string,
  centre: { x: number; y: number },
  reach: number,
  phase: number,
): ElementConfig[] => [
  {
    type: "polygon",
    id: `${id}-ring`,
    position: p(0, 0),
    points: Array.from({ length: PING_POINTS }, (_, i) => {
      const angle = (i / PING_POINTS) * 2 * Math.PI;
      return p(
        centre.x + Math.cos(angle) * reach,
        centre.y + Math.sin(angle) * reach,
      );
    }),
    stroke: "accent",
    strokeWidth: 2,
    opacity: 0.55,
    motion: { type: "ripple", from: 0.12, to: 1, pivot: centre, phase },
  },
  {
    type: "rect",
    fill: "accent",
    position: p(centre.x - 9, centre.y - 1),
    size: { width: 18, height: 2 },
  },
  {
    type: "rect",
    fill: "accent",
    position: p(centre.x - 1, centre.y - 9),
    size: { width: 2, height: 18 },
  },
];

type Card = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Height of the plate the name is on. */
  plate: number;
  name: number;
  icon: number;
};

const BODY_Y = 210;
const BODY_BOTTOM = CANVAS_HEIGHT - MARGIN;
const GUTTER = 28;
const WINNER_WIDTH = 560;
const REST_X = MARGIN + WINNER_WIDTH + GUTTER + 16;
const REST_WIDTH = CANVAS_WIDTH - MARGIN - REST_X;
const ROW_A_HEIGHT = 420;
const ROW_B_Y = BODY_Y + ROW_A_HEIGHT + GUTTER;

const row = (
  y: number,
  height: number,
  columns: number,
  style: Pick<Card, "plate" | "name" | "icon">,
): Card[] => {
  const width = (REST_WIDTH - (columns - 1) * GUTTER) / columns;
  return Array.from({ length: columns }, (_, column) => ({
    x: REST_X + column * (width + GUTTER),
    y,
    width,
    height,
    ...style,
  }));
};

const CARDS: Card[] = [
  {
    x: MARGIN,
    y: BODY_Y,
    width: WINNER_WIDTH,
    height: BODY_BOTTOM - BODY_Y,
    plate: 124,
    name: 66,
    icon: 60,
  },
  ...row(BODY_Y, ROW_A_HEIGHT, 3, { plate: 84, name: 42, icon: 44 }),
  ...row(ROW_B_Y, BODY_BOTTOM - ROW_B_Y, 4, { plate: 66, name: 32, icon: 36 }),
];

/** Marks at a card's corners, like the crop marks of a map sheet. */
const cornerMarks = (width: number, height: number): ElementConfig[] => {
  const arm = 22;
  const weight = 3;
  return [
    [0, 0, 1, 1],
    [width, 0, -1, 1],
    [0, height, 1, -1],
    [width, height, -1, -1],
  ].flatMap(([x, y, dx, dy]): ElementConfig[] => [
    {
      type: "rect",
      fill: "edge",
      position: p(dx > 0 ? x : x - arm, dy > 0 ? y : y - weight),
      size: { width: arm, height: weight },
    },
    {
      type: "rect",
      fill: "edge",
      position: p(dx > 0 ? x : x - weight, dy > 0 ? y : y - arm),
      size: { width: weight, height: arm },
    },
  ]);
};

const cardElements = ({
  width,
  height,
  plate,
  name,
  icon,
}: Card): ElementConfig[] => {
  const artHeight = height - plate;
  const pad = name * 0.45;

  return [
    // Smoked glass: the land shows through.
    {
      type: "rect",
      id: "card",
      fill: "card",
      opacity: 0.52,
      position: p(0, 0),
      size: { width, height },
    },
    {
      type: "characterImage",
      id: "character",
      shadowEnabled: false,
      position: p(0, 0),
      size: { width, height: artHeight },
    },
    {
      type: "altCharacterImage",
      id: "altCharacters",
      position: p(width - icon - 12, 12),
      size: { width: icon, height: artHeight - 24 },
      justify: "start",
      gap: 6,
    },
    {
      type: "playerFlag",
      conditions: [DesignPlaceholder.PLAYER_COUNTRY],
      position: p(12, artHeight - icon * 0.7 - 12),
      size: { width: icon, height: icon * 0.7 },
      fillMode: "contain",
    },
    {
      type: "rect",
      id: "plate",
      fill: "card",
      opacity: 0.78,
      position: p(0, artHeight),
      size: { width, height: plate },
    },
    {
      type: "rect",
      id: "plateRule",
      fill: "edge",
      opacity: 0.5,
      position: p(0, artHeight),
      size: { width, height: 1.5 },
    },
    {
      type: "flexGroup",
      id: "nameLine",
      position: p(pad, artHeight),
      size: { width: width - 2 * pad, height: plate },
      direction: "row",
      align: "center",
      justify: "start",
      gap: name * 0.36,
      elements: [
        {
          type: "smartText",
          id: "placementText",
          text: DesignPlaceholder.PLAYER_PLACEMENT,
          fontSize: name,
          fontWeight: BOLD,
          fill: "accent",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: plate },
        },
        {
          type: "smartText",
          id: "prefixText",
          text: DesignPlaceholder.PLAYER_PREFIX,
          conditions: [DesignPlaceholder.PLAYER_PREFIX],
          fontSize: name * 0.62,
          fontWeight: MEDIUM,
          fill: "edge",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: plate },
          flex: { shrink: true },
        },
        {
          type: "smartText",
          id: "tagText",
          text: DesignPlaceholder.PLAYER_TAG,
          fontSize: name,
          fontWeight: BOLD,
          fill: "name",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: plate },
          flex: { shrink: true },
        },
      ],
    },
    {
      type: "rect",
      id: "cardEdge",
      fill: TRANSPARENT,
      stroke: "edge",
      strokeWidth: 1.5,
      opacity: 0.35,
      position: p(0, 0),
      size: { width, height },
    },
    ...cornerMarks(width, height),
  ];
};

const basePlayer: PlayerDesign = {
  position: p(CARDS[1].x, CARDS[1].y),
  size: { width: CARDS[1].width, height: CARDS[1].height },
  scale: { x: 1, y: 1 },
  elements: cardElements(CARDS[1]),
};

const players: Design["players"] = CARDS.map((card, index) => ({
  id: `player-${index}`,
  position: p(card.x, card.y),
  size: { width: card.width, height: card.height },
  elements: cardElements(card),
}));

const surveyPoints = (): ElementConfig[] => [
  ...surveyPoint(
    "pointA",
    p(REST_X - GUTTER / 2 - 8, ROW_B_Y - GUTTER / 2),
    60,
    0,
  ),
  ...surveyPoint("pointB", p(1210, 118), 70, 0.4),
  ...surveyPoint("pointC", p(CANVAS_WIDTH - 40, 640), 56, 0.7),
];

const background: LayerDesign = {
  elements: [
    {
      type: "rect",
      fill: "ground",
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    ...gridLines(),
    ...contours(),
    // Darker towards the edges, so the sheet has a middle.
    {
      type: "rect",
      fill: {
        type: "radial",
        colorStops: [
          { position: 0, color: "rgba(0, 0, 0, 0)" },
          { position: 0.6, color: "rgba(0, 0, 0, 0)" },
          { position: 1, color: "rgba(0, 0, 0, 0.45)" },
        ],
      },
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    ...surveyPoints(),
  ],
};

const ICON = 104;

const tournament: LayerDesign = {
  elements: [
    {
      type: "smartText",
      id: "tournamentNameText",
      textId: "tournamentName",
      fontSize: 64,
      fontWeight: BOLD,
      fill: "title",
      verticalAlign: "middle",
      selectable: true,
      position: p(MARGIN, 58),
      size: { width: 1040, height: 80 },
    },
    {
      type: "smartText",
      id: "tournamentInfoText",
      textId: "tournamentInfo",
      textTransform: "uppercase",
      fontSize: 22,
      fontWeight: MEDIUM,
      letterSpacing: 3,
      fill: "accent",
      verticalAlign: "middle",
      selectable: true,
      position: p(MARGIN + 2, 142),
      size: { width: 1040, height: 34 },
    },
    {
      type: "tournamentIcon",
      id: "tournamentIcon",
      name: "Tournament Icon",
      conditions: [RenderCondition.TOURNAMENT_ICON],
      selectable: true,
      position: p(CANVAS_WIDTH - MARGIN - ICON, 68),
      size: { width: ICON, height: ICON },
      fillMode: "contain",
    },
  ],
};

export const contourDesign: Design = {
  name: "Contour",
  canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  canvasDisplayScale: 0.25,
  colorPalette,
  textPalette: {
    tournamentName: {
      text: `${DesignPlaceholder.TOURNAMENT_NAME}`,
      name: "Tournament Name",
    },
    tournamentInfo: {
      text: `${DesignPlaceholder.EVENT_NAME} / ${DesignPlaceholder.TOURNAMENT_DATE} / ${DesignPlaceholder.ENTRANTS} Entrants`,
      name: "Tournament Info",
    },
  },
  background,
  tournament,
  basePlayer,
  players,
};
