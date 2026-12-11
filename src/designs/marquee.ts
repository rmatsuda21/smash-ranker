import {
  Design,
  ElementConfig,
  LayerDesign,
  PlayerDesign,
} from "@/types/top8/Design";
import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";

// A theatre marquee: cream bill cards on a sunburst, inside a dark frame
// studded with bulbs, over a ticker band that names the tournament. Made for
// the animated export, where the sunburst turns, the bulbs chase round the
// frame, the ticker runs and the winner's card glows; as a still it is all
// of that at rest.
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

const p = (x: number, y: number) => ({ x, y });
const TRANSPARENT = "rgba(0, 0, 0, 0)";

// The frame, and the bulbs along the middle of it.
const FRAME = 60;
const BULB_PITCH = 60;
const BULB_RADIUS = 11;
/** Every third bulb is lit together, and the light passes from one set to
 *  the next: the count of bulbs round the frame has to divide by this. */
const BULB_SETS = 3;
/** Seconds the light takes to pass three bulbs. */
const CHASE_SECONDS = 1;

// The ticker band along the foot, inside the frame.
const TICKER_HEIGHT = 72;
const TICKER_Y = CANVAS_HEIGHT - FRAME - TICKER_HEIGHT;
const TICKER_WIDTH = CANVAS_WIDTH - 2 * FRAME;
/** One copy of the ticker's text and the star after it. The band scrolls by
 *  exactly this much per loop, so it has to divide the band's width. */
const TICKER_PITCH = 600;
const TICKER_STAR = 90;

// The sunburst: a square big enough to cover the canvas at any angle.
const BURST_SIZE = 2400;
const BURST_RAYS = 36;
/** The burst's rays repeat every third one. */
const BURST_REPEAT_DEGREES = (360 / BURST_RAYS) * 3;

type CardKind = "winner" | "mid" | "small";
type Card = {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: CardKind;
};

const GUTTER = 24;
const CARDS_X = 100;
const CARDS_Y = 222;
const CARDS_HEIGHT = 696;
const WINNER_WIDTH = 576;
const REST_X = CARDS_X + WINNER_WIDTH + GUTTER;
const REST_WIDTH = CANVAS_WIDTH - CARDS_X - REST_X;
const MID_HEIGHT = 396;
const MID_WIDTH = (REST_WIDTH - 2 * GUTTER) / 3;
const SMALL_Y = CARDS_Y + MID_HEIGHT + GUTTER;
const SMALL_HEIGHT = CARDS_HEIGHT - MID_HEIGHT - GUTTER;
const SMALL_WIDTH = (REST_WIDTH - 3 * GUTTER) / 4;

const CARDS: Card[] = [
  {
    x: CARDS_X,
    y: CARDS_Y,
    width: WINNER_WIDTH,
    height: CARDS_HEIGHT,
    kind: "winner",
  },
  ...[0, 1, 2].map((i): Card => ({
    x: REST_X + i * (MID_WIDTH + GUTTER),
    y: CARDS_Y,
    width: MID_WIDTH,
    height: MID_HEIGHT,
    kind: "mid",
  })),
  ...[0, 1, 2, 3].map((i): Card => ({
    x: REST_X + i * (SMALL_WIDTH + GUTTER),
    y: SMALL_Y,
    width: SMALL_WIDTH,
    height: SMALL_HEIGHT,
    kind: "small",
  })),
];

const CARD_STYLE: Record<
  CardKind,
  { plate: number; tag: number; badge: number; icon: number; border: number }
> = {
  winner: { plate: 112, tag: 70, badge: 112, icon: 68, border: 6 },
  mid: { plate: 78, tag: 46, badge: 78, icon: 50, border: 5 },
  small: { plate: 60, tag: 34, badge: 60, icon: 40, border: 4 },
};

const colorPalette: Design["colorPalette"] = {
  ground: { color: "rgb(120, 16, 36)", name: "Ground", group: "Background" },
  rays: { color: "rgb(150, 26, 48)", name: "Rays", group: "Background" },
  frame: { color: "rgb(26, 13, 17)", name: "Frame", group: "Frame" },
  bulb: { color: "rgb(255, 236, 170)", name: "Bulbs", group: "Frame" },
  bulbGlow: { color: "rgb(255, 170, 40)", name: "Bulb Glow", group: "Frame" },
  gold: { color: "rgb(240, 184, 64)", name: "Gold", group: "Theme" },
  title: { color: "rgb(255, 244, 220)", name: "Title", group: "Text" },
  card: { color: "rgb(250, 240, 214)", name: "Card", group: "Player" },
  panel: { color: "rgb(236, 214, 168)", name: "Art Panel", group: "Player" },
  ink: { color: "rgb(26, 13, 17)", name: "Ink", group: "Player" },
  name: { color: "rgb(255, 244, 220)", name: "Name", group: "Player" },
};

const cardElements = ({ width, height, kind }: Card): ElementConfig[] => {
  const { plate, tag, badge, icon, border } = CARD_STYLE[kind];
  const artHeight = height - plate;
  const box = { position: p(0, 0), size: { width, height } };
  const pad = tag * 0.4;

  return [
    // The winner's card is lit from behind, and the light swells and fades.
    ...(kind === "winner"
      ? [
          {
            type: "rect",
            id: "spotlight",
            fill: "gold",
            shadowColor: "bulbGlow",
            shadowBlur: 70,
            shadowOffset: p(0, 0),
            shadowOpacity: 1,
            motion: { type: "pulse", min: 0.3, period: 2 },
            ...box,
          } satisfies ElementConfig,
        ]
      : []),
    { type: "rect", id: "cardShadow", fill: "ink", ...box, position: p(8, 8) },
    { type: "rect", id: "card", fill: "panel", ...box },
    {
      type: "pattern",
      id: "screentone",
      pattern: "dots",
      color: "gold",
      opacity: 0.45,
      spacing: kind === "winner" ? 22 : 16,
      weight: kind === "winner" ? 5 : 3.5,
      angle: 45,
      position: p(0, 0),
      size: { width, height: artHeight },
    },
    {
      type: "characterImage",
      id: "character",
      position: p(0, 0),
      size: { width, height: artHeight },
      shadowColor: "ink",
      shadowBlur: 0,
      shadowOffset: p(6, 6),
      shadowOpacity: 0.35,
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
      position: p(12, artHeight - icon * 0.7 - 10),
      size: { width: icon, height: icon * 0.7 },
      fillMode: "contain",
    },
    {
      type: "rect",
      id: "plate",
      fill: "ink",
      position: p(0, artHeight),
      size: { width, height: plate },
    },
    {
      type: "flexGroup",
      id: "nameLine",
      position: p(pad, artHeight),
      size: { width: width - 2 * pad, height: plate },
      direction: "row",
      align: "center",
      justify: "center",
      gap: tag * 0.3,
      elements: [
        {
          type: "smartText",
          id: "prefixText",
          text: DesignPlaceholder.PLAYER_PREFIX,
          conditions: [DesignPlaceholder.PLAYER_PREFIX],
          fontSize: tag * 0.62,
          fill: "gold",
          verticalAlign: "middle",
          position: p(0, 0),
          size: { height: plate },
          flex: { shrink: true },
        },
        {
          type: "smartText",
          id: "tagText",
          text: DesignPlaceholder.PLAYER_TAG,
          fontSize: tag,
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
      id: "cardBorder",
      fill: TRANSPARENT,
      stroke: "ink",
      strokeWidth: border,
      ...box,
    },
    // The placement, on a gold disc that hangs off the card's corner.
    {
      type: "rect",
      id: "badge",
      fill: "gold",
      stroke: "ink",
      strokeWidth: border,
      cornerRadius: badge / 2,
      position: p(-badge * 0.22, -badge * 0.22),
      size: { width: badge, height: badge },
    },
    {
      type: "smartText",
      id: "placementText",
      text: DesignPlaceholder.PLAYER_PLACEMENT,
      fontSize: badge * 0.6,
      fill: "ink",
      align: "center",
      verticalAlign: "middle",
      position: p(-badge * 0.22, -badge * 0.22),
      size: { width: badge, height: badge },
    },
  ];
};

const basePlayer: PlayerDesign = {
  position: p(CARDS[0].x, CARDS[0].y),
  size: { width: CARDS[0].width, height: CARDS[0].height },
  scale: { x: 1, y: 1 },
  elements: cardElements(CARDS[0]),
};

const players: Design["players"] = CARDS.map((card, index) => ({
  id: `player-${index}`,
  position: p(card.x, card.y),
  size: { width: card.width, height: card.height },
  elements: cardElements(card),
}));

/** Centres of the bulbs, clockwise from the top left corner. */
const bulbCentres = (): { x: number; y: number }[] => {
  const left = FRAME / 2;
  const top = FRAME / 2;
  const right = CANVAS_WIDTH - FRAME / 2;
  const bottom = CANVAS_HEIGHT - FRAME / 2;
  const across = (right - left) / BULB_PITCH;
  const down = (bottom - top) / BULB_PITCH;
  const steps = (count: number) => Array.from({ length: count }, (_, i) => i);

  return [
    ...steps(across).map((i) => p(left + i * BULB_PITCH, top)),
    ...steps(down).map((i) => p(right, top + i * BULB_PITCH)),
    ...steps(across).map((i) => p(right - i * BULB_PITCH, bottom)),
    ...steps(down).map((i) => p(left, bottom - i * BULB_PITCH)),
  ];
};

/** The bulbs as three sets, each fading in turn: the light runs clockwise. */
const bulbSets = (): ElementConfig[] => {
  const centres = bulbCentres();

  return Array.from({ length: BULB_SETS }, (_, set): ElementConfig => ({
    type: "group",
    id: `bulbs-${set}`,
    position: p(0, 0),
    size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    motion: {
      type: "pulse",
      min: 0.22,
      period: CHASE_SECONDS,
      phase: (BULB_SETS - set) / BULB_SETS,
    },
    elements: centres
      .filter((_, index) => index % BULB_SETS === set)
      .map((centre): ElementConfig => ({
        type: "rect",
        fill: "bulb",
        cornerRadius: BULB_RADIUS,
        shadowColor: "bulbGlow",
        shadowBlur: 18,
        shadowOffset: p(0, 0),
        shadowOpacity: 1,
        position: p(centre.x - BULB_RADIUS, centre.y - BULB_RADIUS),
        size: { width: 2 * BULB_RADIUS, height: 2 * BULB_RADIUS },
      })),
  }));
};

const background: LayerDesign = {
  elements: [
    {
      type: "rect",
      fill: "ground",
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    {
      type: "pattern",
      id: "sunburst",
      pattern: "burst",
      color: "rays",
      rays: BURST_RAYS,
      weight: 0.5,
      position: p(
        (CANVAS_WIDTH - BURST_SIZE) / 2,
        (CANVAS_HEIGHT - BURST_SIZE) / 2,
      ),
      size: { width: BURST_SIZE, height: BURST_SIZE },
      motion: {
        type: "rotate",
        degrees: BURST_REPEAT_DEGREES,
        pivot: p(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2),
      },
    },
    // Light in the middle, dark towards the frame.
    {
      type: "rect",
      fill: {
        type: "radial",
        colorStops: [
          { position: 0, color: "rgba(255, 190, 110, 0.22)" },
          { position: 0.5, color: "rgba(255, 190, 110, 0)" },
          { position: 1, color: "rgba(0, 0, 0, 0.5)" },
        ],
      },
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    {
      type: "rect",
      id: "frame",
      fill: TRANSPARENT,
      stroke: "frame",
      strokeWidth: FRAME,
      position: p(FRAME / 2, FRAME / 2),
      size: { width: CANVAS_WIDTH - FRAME, height: CANVAS_HEIGHT - FRAME },
    },
    {
      type: "rect",
      id: "frameLine",
      fill: TRANSPARENT,
      stroke: "gold",
      strokeWidth: 4,
      position: p(FRAME, FRAME),
      size: {
        width: CANVAS_WIDTH - 2 * FRAME,
        height: CANVAS_HEIGHT - 2 * FRAME,
      },
    },
    ...bulbSets(),
    // In the background so the winner's placement disc, which hangs off the
    // card's corner just under it, is drawn over it.
    {
      type: "tournamentIcon",
      id: "tournamentIcon",
      name: "Tournament Icon",
      conditions: [RenderCondition.TOURNAMENT_ICON],
      position: p(CARDS_X, 78),
      size: { width: 120, height: 120 },
      fillMode: "contain",
    },
  ],
};

const tickerCell = (index: number): ElementConfig[] => [
  {
    type: "smartText",
    id: `tickerText-${index}`,
    textId: "ticker",
    textTransform: "uppercase",
    fontSize: 38,
    fill: "ink",
    align: "center",
    verticalAlign: "middle",
    position: p(index * TICKER_PITCH, 0),
    size: { width: TICKER_PITCH - TICKER_STAR, height: TICKER_HEIGHT },
  },
  {
    type: "text",
    text: "★",
    fontSize: 34,
    fill: "ground",
    align: "center",
    verticalAlign: "middle",
    position: p((index + 1) * TICKER_PITCH - TICKER_STAR, 0),
    size: { width: TICKER_STAR, height: TICKER_HEIGHT },
  },
];

const TITLE_X = 250;

const tournament: LayerDesign = {
  elements: [
    {
      type: "smartText",
      id: "tournamentNameText",
      textId: "tournamentName",
      fontSize: 80,
      fill: "title",
      align: "center",
      verticalAlign: "middle",
      shadowColor: "frame",
      shadowBlur: 0,
      shadowOffset: p(6, 6),
      shadowOpacity: 1,
      selectable: true,
      position: p(TITLE_X, 70),
      size: { width: CANVAS_WIDTH - 2 * TITLE_X, height: 96 },
    },
    {
      type: "smartText",
      id: "tournamentInfoText",
      textId: "tournamentInfo",
      textTransform: "uppercase",
      fontSize: 24,
      letterSpacing: 4,
      fill: "gold",
      align: "center",
      verticalAlign: "middle",
      selectable: true,
      position: p(TITLE_X, 166),
      size: { width: CANVAS_WIDTH - 2 * TITLE_X, height: 38 },
    },
    // The ticker: a band the width of the frame's opening, and behind that
    // clip a row of copies one longer than fits, which slides left by one
    // copy and starts over.
    {
      type: "group",
      id: "ticker",
      position: p(FRAME, TICKER_Y),
      size: { width: TICKER_WIDTH, height: TICKER_HEIGHT },
      clipPoints: [
        p(0, 0),
        p(TICKER_WIDTH, 0),
        p(TICKER_WIDTH, TICKER_HEIGHT),
        p(0, TICKER_HEIGHT),
      ],
      elements: [
        {
          type: "rect",
          fill: "gold",
          position: p(0, 0),
          size: { width: TICKER_WIDTH, height: TICKER_HEIGHT },
        },
        {
          type: "group",
          id: "tickerRow",
          position: p(0, 0),
          size: { width: TICKER_WIDTH + TICKER_PITCH, height: TICKER_HEIGHT },
          motion: { type: "scroll", x: -TICKER_PITCH },
          elements: Array.from(
            { length: TICKER_WIDTH / TICKER_PITCH + 1 },
            (_, index) => tickerCell(index),
          ).flat(),
        },
        {
          type: "rect",
          fill: "frame",
          position: p(0, 0),
          size: { width: TICKER_WIDTH, height: 4 },
        },
      ],
    },
  ],
};

export const marqueeDesign: Design = {
  name: "Marquee",
  canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  canvasDisplayScale: 0.25,
  colorPalette,
  textPalette: {
    tournamentName: {
      text: `${DesignPlaceholder.TOURNAMENT_NAME}`,
      name: "Tournament Name",
    },
    tournamentInfo: {
      text: `${DesignPlaceholder.EVENT_NAME} · ${DesignPlaceholder.TOURNAMENT_DATE} · ${DesignPlaceholder.ENTRANTS} Entrants`,
      name: "Tournament Info",
    },
    ticker: {
      text: `${DesignPlaceholder.TOURNAMENT_NAME} Top 8`,
      name: "Ticker",
    },
  },
  background,
  tournament,
  basePlayer,
  players,
};
