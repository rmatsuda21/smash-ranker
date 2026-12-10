import { DesignPlaceholder } from "@/consts/top8/placeholders";
import type { Design, PlayerDesign } from "@/types/top8/Design";

// The template a new studio draft starts as: a tall winner card beside two
// rows of smaller ones. Every card is the same card at another scale, with
// the scales chosen so the two rows are exactly as tall as the winner.

const CANVAS = { width: 1920, height: 1080 };
const MARGIN = 56;
const GAP = 24;
const TOP = 230;

const CARD = { width: 600, height: 702 };
const WINNER_SCALE = 1.0812;
const ROW_A_SCALE = 0.6039;
const ROW_B_SCALE = 0.4429;

const PLATE_HEIGHT = 150;

export const STARTER_FONT = "Dela Gothic One";

const basePlayer: PlayerDesign = {
  position: { x: MARGIN, y: TOP },
  size: CARD,
  scale: { x: 1, y: 1 },
  elements: [
    {
      id: "card-color",
      name: "Card color",
      type: "rect",
      fill: "card",
      position: { x: 0, y: 0 },
      size: CARD,
    },
    {
      id: "character",
      name: "Character",
      type: "characterImage",
      position: { x: 0, y: 0 },
      size: CARD,
      clip: true,
    },
    {
      id: "name-plate",
      name: "Name plate",
      type: "rect",
      fill: "plate",
      position: { x: 0, y: CARD.height - PLATE_HEIGHT },
      size: { width: CARD.width, height: PLATE_HEIGHT },
    },
    {
      id: "sponsor",
      name: "Sponsor",
      type: "smartText",
      text: DesignPlaceholder.PLAYER_PREFIX,
      conditions: [DesignPlaceholder.PLAYER_PREFIX],
      fontSize: 34,
      fontWeight: 400,
      fill: "accent",
      verticalAlign: "middle",
      position: { x: 28, y: CARD.height - PLATE_HEIGHT + 10 },
      size: { width: CARD.width - 56, height: 44 },
    },
    {
      id: "name",
      name: "Name",
      type: "smartText",
      text: DesignPlaceholder.PLAYER_TAG,
      fontSize: 72,
      fontWeight: 400,
      fill: "text",
      verticalAlign: "middle",
      position: { x: 28, y: CARD.height - PLATE_HEIGHT + 52 },
      size: { width: CARD.width - 56, height: 90 },
    },
    {
      id: "placement",
      name: "Placement",
      type: "smartText",
      text: DesignPlaceholder.PLAYER_PLACEMENT,
      fontSize: 120,
      fontWeight: 400,
      fill: "text",
      verticalAlign: "middle",
      position: { x: 24, y: 12 },
      size: { width: 220, height: 130 },
    },
    {
      id: "other-characters",
      name: "Other characters",
      type: "altCharacterImage",
      position: { x: CARD.width - 110, y: 24 },
      justify: "end",
      size: { width: 86, height: 400 },
    },
  ],
};

const slot = (x: number, y: number, scale: number): Partial<PlayerDesign> => ({
  position: { x: Math.round(x), y: Math.round(y) },
  scale: { x: scale, y: scale },
});

const rowLeft = MARGIN + CARD.width * WINNER_SCALE + GAP;
const rowAStep = CARD.width * ROW_A_SCALE + GAP;
const rowBStep = CARD.width * ROW_B_SCALE + GAP;
const rowBTop = TOP + CARD.height * ROW_A_SCALE + GAP;

export const createStarterDesign = (): Design => ({
  name: "My template",
  canvasSize: CANVAS,
  canvasDisplayScale: 0.5,
  colorPalette: {
    background: { color: "#11141d", name: "Background" },
    panel: { color: "#182033", name: "Panel" },
    card: { color: "#e0483f", name: "Card" },
    plate: { color: "#0d0f15", name: "Name plate" },
    text: { color: "#ffffff", name: "Text" },
    accent: { color: "#ffb4ae", name: "Accent" },
  },
  textPalette: {},
  background: {
    elements: [
      {
        id: "fill",
        name: "Fill",
        type: "rect",
        fill: "background",
        position: { x: 0, y: 0 },
        size: CANVAS,
      },
      {
        id: "slanted-panel",
        name: "Slanted panel",
        type: "polygon",
        fill: "panel",
        position: { x: 1040, y: 0 },
        points: [
          { x: 260, y: 0 },
          { x: 880, y: 0 },
          { x: 620, y: 1080 },
          { x: 0, y: 1080 },
        ],
      },
    ],
  },
  tournament: {
    elements: [
      {
        id: "tournament-name",
        name: "Tournament name",
        type: "smartText",
        text: DesignPlaceholder.TOURNAMENT_NAME,
        fontSize: 84,
        fontWeight: 400,
        fill: "text",
        verticalAlign: "middle",
        position: { x: MARGIN, y: 36 },
        size: { width: 1560, height: 100 },
      },
      {
        id: "event-line",
        name: "Event and date",
        type: "smartText",
        text: `${DesignPlaceholder.EVENT_NAME}  ·  ${DesignPlaceholder.TOURNAMENT_DATE}  ·  ${DesignPlaceholder.ENTRANTS}`,
        fontSize: 36,
        fontWeight: 400,
        fill: "accent",
        verticalAlign: "middle",
        position: { x: MARGIN, y: 140 },
        size: { width: 1560, height: 50 },
      },
      {
        id: "tournament-logo",
        name: "Tournament logo",
        type: "tournamentIcon",
        position: { x: CANVAS.width - MARGIN - 150, y: 40 },
        size: { width: 150, height: 150 },
      },
    ],
  },
  basePlayer,
  players: [
    slot(MARGIN, TOP, WINNER_SCALE),
    slot(rowLeft, TOP, ROW_A_SCALE),
    slot(rowLeft + rowAStep, TOP, ROW_A_SCALE),
    slot(rowLeft + rowAStep * 2, TOP, ROW_A_SCALE),
    slot(rowLeft, rowBTop, ROW_B_SCALE),
    slot(rowLeft + rowBStep, rowBTop, ROW_B_SCALE),
    slot(rowLeft + rowBStep * 2, rowBTop, ROW_B_SCALE),
    slot(rowLeft + rowBStep * 3, rowBTop, ROW_B_SCALE),
  ],
});
