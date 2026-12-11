import {
  Design,
  ElementConfig,
  LayerDesign,
  PlayerDesign,
  Point,
} from "@/types/top8/Design";
import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";

// A poster in the Swiss manner: paper, black grotesque type flush left on a
// grid, black and white figures and one red field. Made for the animated
// export and meant to be calm in it: behind the winner, rings of arcs turn
// against each other at their own speeds (after Müller-Brockmann's concert
// posters), one line of giant outlined type travels across the whole sheet
// behind everything, changing colour where it crosses the red field, and the
// grid's register marks light one after another.
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const MARGIN = 80;

const p = (x: number, y: number) => ({ x, y });
const TRANSPARENT = "rgba(0, 0, 0, 0)";
const BLACK = 900;
const BOLD = 700;

const HEADER_RULE_Y = 172;
const BODY_Y = 210;
const BODY_BOTTOM = CANVAS_HEIGHT - MARGIN;

// The red field the winner stands in.
const FIELD = { x: MARGIN, y: BODY_Y, width: 680, height: 600 };
/** Where the arcs are centred, in the field's coordinates. */
const ARC_CENTRE = p(190, 450);
const ARC_BAND = 30;
const ARC_PITCH = 58;
const ARC_FIRST = 70;
const ARC_RINGS = 13;

// The other seven, in two rows of tiles.
const TILES_X = FIELD.x + FIELD.width + 60;
const TILES_WIDTH = CANVAS_WIDTH - MARGIN - TILES_X;
const TILE_GUTTER = 30;
type Row = { y: number; height: number; columns: number; name: number };
const ROWS: Row[] = [
  { y: BODY_Y, height: 380, columns: 3, name: 44 },
  { y: BODY_Y + 380 + 50, height: 360, columns: 4, name: 34 },
];

// The giant type: one line, the same words over and over, travelling left by
// one repeat per loop. Each repeat is fitted to a box of the same width, so
// the loop closes whatever the words are.
const TYPE_PITCH = 1760;
const TYPE_GAP = 150;
/** Where the first repeat starts in the still. */
const TYPE_START = 700;
const TYPE_SIZE = 700;
const TYPE_BAND = { y: BODY_Y + 40, height: 700 };
const TYPE_REPEATS = Math.ceil(CANVAS_WIDTH / TYPE_PITCH) + 2;
/** Seconds the type takes over one repeat: slow, so the loop is a long one. */
const LOOP_SECONDS = 8;

const colorPalette: Design["colorPalette"] = {
  paper: { color: "rgb(236, 231, 220)", name: "Paper", group: "Background" },
  ghost: {
    color: "rgb(188, 180, 163)",
    name: "Giant Type",
    group: "Background",
  },
  ghostField: {
    color: "rgb(196, 36, 26)",
    name: "Giant Type on Red",
    group: "Winner",
  },
  ink: { color: "rgb(20, 20, 20)", name: "Ink", group: "Theme" },
  red: { color: "rgb(226, 48, 36)", name: "Red", group: "Theme" },
  arc: { color: "rgb(236, 231, 220)", name: "Arcs", group: "Winner" },
  arcDark: { color: "rgb(168, 28, 20)", name: "Dark Arcs", group: "Winner" },
};

/** A band of a circle from one angle to another, as a polygon. */
const arcBand = (
  centre: Point,
  inner: number,
  outer: number,
  from: number,
  to: number,
): Point[] => {
  const steps = Math.max(4, Math.ceil(((to - from) * 180) / Math.PI / 3));
  const along = (radius: number, i: number) => {
    const angle = from + ((to - from) * i) / steps;
    return p(
      centre.x + Math.cos(angle) * radius,
      centre.y + Math.sin(angle) * radius,
    );
  };
  return [
    ...Array.from({ length: steps + 1 }, (_, i) => along(outer, i)),
    ...Array.from({ length: steps + 1 }, (_, i) => along(inner, steps - i)),
  ];
};

/** One ring: the same arc several times round, turning by one arc's share
 *  of the circle per loop, so it ends where it began. Wider rings have more
 *  arcs, which keeps their edges from moving much faster than the middle's. */
const arcRing = (ring: number): ElementConfig => {
  const inner = ARC_FIRST + ring * ARC_PITCH;
  const repeats = Math.max(3, Math.round(inner / 55));
  const share = (2 * Math.PI) / repeats;
  // How much of its share each arc fills, and where the ring starts: both
  // differ from ring to ring so the arcs never line up.
  const fill = 0.45 + ((ring * 37) % 40) / 100;
  const start = ring * 1.9;
  const clockwise = ring % 2 === 0;

  return {
    type: "group",
    id: `arcs-${ring}`,
    position: p(0, 0),
    motion: {
      type: "rotate",
      degrees: ((clockwise ? 1 : -1) * 360) / repeats,
      pivot: ARC_CENTRE,
    },
    elements: Array.from({ length: repeats }, (_, i): ElementConfig => ({
      type: "polygon",
      position: p(0, 0),
      fill: ring % 4 === 2 ? "arcDark" : "arc",
      points: arcBand(
        ARC_CENTRE,
        inner,
        inner + ARC_BAND,
        start + i * share,
        start + (i + fill) * share,
      ),
    })),
  };
};

/** A register mark: a small cross. */
const cross = (x: number, y: number): ElementConfig[] => [
  {
    type: "rect",
    fill: "ink",
    position: p(x - 9, y - 1),
    size: { width: 18, height: 2 },
  },
  {
    type: "rect",
    fill: "ink",
    position: p(x - 1, y - 9),
    size: { width: 2, height: 18 },
  },
];

const CROSS_SETS = 4;

/** Register marks on the grid's lines, lit in a wave from left to right. */
const crosses = (): ElementConfig[] => {
  const sets: ElementConfig[][] = Array.from({ length: CROSS_SETS }, () => []);
  const columns = 12;
  const pitch = (CANVAS_WIDTH - 2 * MARGIN) / columns;
  const gutterY = ROWS[0].y + ROWS[0].height + 25;

  for (let column = 0; column <= columns; column++) {
    const x = MARGIN + column * pitch;
    for (const y of [gutterY, BODY_BOTTOM + 40]) {
      // The gutter's marks stay clear of the winner's side.
      if (y === gutterY && x < TILES_X - 10) continue;
      sets[column % CROSS_SETS].push(...cross(x, y));
    }
  }

  return sets.map((elements, set): ElementConfig => ({
    type: "group",
    id: `crosses-${set}`,
    position: p(0, 0),
    motion: { type: "pulse", min: 0.15, phase: 1 - set / CROSS_SETS },
    elements,
  }));
};

/**
 * The line of giant type as it shows through a window: `area` is the window
 * in canvas coordinates. Every window draws the same line with the same
 * motion, so the type passes from one to the next in one piece.
 */
const giantType = (
  id: string,
  area: { x: number; y: number; width: number; height: number },
  ink: { fill: string } | { stroke: string },
): ElementConfig => ({
  type: "group",
  id,
  position: p(area.x, area.y),
  size: { width: area.width, height: area.height },
  clipPoints: [
    p(0, 0),
    p(area.width, 0),
    p(area.width, area.height),
    p(0, area.height),
  ],
  elements: [
    {
      type: "group",
      id: `${id}Line`,
      position: p(TYPE_START - TYPE_PITCH - area.x, TYPE_BAND.y - area.y),
      motion: { type: "scroll", x: -TYPE_PITCH, period: LOOP_SECONDS },
      elements: Array.from(
        { length: TYPE_REPEATS },
        (_, repeat): ElementConfig => ({
          type: "smartText",
          id: `${id}Text-${repeat}`,
          textId: "ghost",
          textTransform: "uppercase",
          fontSize: TYPE_SIZE,
          fontWeight: BLACK,
          ...("fill" in ink
            ? { fill: ink.fill }
            : { fill: TRANSPARENT, stroke: ink.stroke, strokeWidth: 4 }),
          verticalAlign: "middle",
          position: p(repeat * TYPE_PITCH, 0),
          size: { width: TYPE_PITCH - TYPE_GAP, height: TYPE_BAND.height },
        }),
      ),
    },
  ],
});

const background: LayerDesign = {
  elements: [
    {
      type: "rect",
      fill: "paper",
      position: p(0, 0),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    },
    giantType(
      "ghost",
      { x: 0, y: BODY_Y, width: CANVAS_WIDTH, height: BODY_BOTTOM - BODY_Y },
      { stroke: "ghost" },
    ),
    {
      type: "rect",
      id: "field",
      fill: "red",
      position: p(FIELD.x, FIELD.y),
      size: { width: FIELD.width, height: FIELD.height },
    },
    // The same line again where it crosses the field: solid there, a shade
    // of the field's red.
    giantType("ghostField", FIELD, { fill: "ghostField" }),
    {
      type: "group",
      id: "arcs",
      position: p(FIELD.x, FIELD.y),
      size: { width: FIELD.width, height: FIELD.height },
      clipPoints: [
        p(0, 0),
        p(FIELD.width, 0),
        p(FIELD.width, FIELD.height),
        p(0, FIELD.height),
      ],
      elements: Array.from({ length: ARC_RINGS }, (_, ring) => arcRing(ring)),
    },
    {
      type: "rect",
      id: "headerRule",
      fill: "ink",
      position: p(MARGIN, HEADER_RULE_Y),
      size: { width: CANVAS_WIDTH - 2 * MARGIN, height: 8 },
    },
    ...crosses(),
  ],
};

const figure = (
  x: number,
  y: number,
  width: number,
  height: number,
): ElementConfig => ({
  type: "characterImage",
  id: "character",
  shadowEnabled: false,
  tone: { grayscale: true, contrast: 1.2 },
  position: p(x, y),
  size: { width, height },
});

const WINNER_NAME = 84;
const WINNER_NUMERAL = 230;
const WINNER = {
  x: FIELD.x,
  y: FIELD.y,
  width: FIELD.width,
  height: BODY_BOTTOM - FIELD.y,
};
const WINNER_TEXT_X = 170;

const winnerElements: ElementConfig[] = [
  figure(0, 0, FIELD.width, FIELD.height),
  {
    type: "altCharacterImage",
    id: "altCharacters",
    position: p(FIELD.width - 64, 16),
    size: { width: 48, height: FIELD.height - 32 },
    justify: "start",
    gap: 8,
  },
  {
    type: "playerFlag",
    conditions: [DesignPlaceholder.PLAYER_COUNTRY],
    position: p(16, 16),
    size: { width: 60, height: 42 },
    fillMode: "contain",
  },
  {
    type: "smartText",
    id: "placementText",
    text: DesignPlaceholder.PLAYER_PLACEMENT,
    fontSize: WINNER_NUMERAL,
    fontWeight: BLACK,
    fill: "ink",
    verticalAlign: "middle",
    position: p(-8, FIELD.height + 6),
    size: { width: WINNER_TEXT_X, height: WINNER.height - FIELD.height - 6 },
  },
  {
    type: "smartText",
    id: "prefixText",
    text: DesignPlaceholder.PLAYER_PREFIX,
    conditions: [DesignPlaceholder.PLAYER_PREFIX],
    textTransform: "uppercase",
    fontSize: 28,
    fontWeight: BOLD,
    letterSpacing: 3,
    fill: "red",
    verticalAlign: "bottom",
    position: p(WINNER_TEXT_X, FIELD.height + 22),
    size: { width: WINNER.width - WINNER_TEXT_X, height: 36 },
  },
  {
    type: "smartText",
    id: "tagText",
    text: DesignPlaceholder.PLAYER_TAG,
    fontSize: WINNER_NAME,
    fontWeight: BLACK,
    fill: "ink",
    verticalAlign: "middle",
    position: p(WINNER_TEXT_X, FIELD.height + 58),
    size: { width: WINNER.width - WINNER_TEXT_X, height: 110 },
  },
];

type Tile = { x: number; y: number; width: number; height: number; row: Row };

const TILES: Tile[] = ROWS.flatMap((row) => {
  const width = (TILES_WIDTH - (row.columns - 1) * TILE_GUTTER) / row.columns;
  return Array.from({ length: row.columns }, (_, column) => ({
    x: TILES_X + column * (width + TILE_GUTTER),
    y: row.y,
    width,
    height: row.height,
    row,
  }));
});

const tileElements = ({ width, height, row }: Tile): ElementConfig[] => {
  const nameHeight = Math.round(row.name * 1.4);
  const prefixHeight = Math.round(row.name * 0.6);
  const numeral = Math.round(height * 0.3);
  const side = Math.round(width * 0.24);
  const artTop = 18;
  const artHeight = height - artTop - nameHeight - prefixHeight - 6;
  const icon = Math.round(side * 0.6);

  return [
    {
      type: "rect",
      id: "rule",
      fill: "ink",
      position: p(0, 0),
      size: { width, height: 6 },
    },
    figure(side, artTop, width - side, artHeight),
    {
      type: "smartText",
      id: "placementText",
      text: DesignPlaceholder.PLAYER_PLACEMENT,
      fontSize: numeral,
      fontWeight: BLACK,
      fill: "ink",
      verticalAlign: "top",
      position: p(-3, 12),
      size: { width: side + 10, height: numeral },
    },
    {
      type: "altCharacterImage",
      id: "altCharacters",
      position: p(0, 12 + numeral + 6),
      size: { width: icon, height: artHeight - numeral - 40 },
      justify: "start",
      gap: 6,
    },
    {
      type: "playerFlag",
      conditions: [DesignPlaceholder.PLAYER_COUNTRY],
      position: p(0, artTop + artHeight - icon * 0.7),
      size: { width: icon, height: icon * 0.7 },
      fillMode: "contain",
    },
    {
      type: "smartText",
      id: "prefixText",
      text: DesignPlaceholder.PLAYER_PREFIX,
      conditions: [DesignPlaceholder.PLAYER_PREFIX],
      textTransform: "uppercase",
      fontSize: prefixHeight * 0.72,
      fontWeight: BOLD,
      letterSpacing: 2,
      fill: "red",
      verticalAlign: "bottom",
      position: p(0, height - nameHeight - prefixHeight),
      size: { width, height: prefixHeight },
    },
    {
      type: "smartText",
      id: "tagText",
      text: DesignPlaceholder.PLAYER_TAG,
      fontSize: row.name,
      fontWeight: BLACK,
      fill: "ink",
      verticalAlign: "middle",
      position: p(0, height - nameHeight),
      size: { width, height: nameHeight },
    },
  ];
};

const basePlayer: PlayerDesign = {
  position: p(TILES[0].x, TILES[0].y),
  size: { width: TILES[0].width, height: TILES[0].height },
  scale: { x: 1, y: 1 },
  elements: tileElements(TILES[0]),
};

const players: Design["players"] = [
  {
    id: "player-0",
    position: p(WINNER.x, WINNER.y),
    size: { width: WINNER.width, height: WINNER.height },
    elements: winnerElements,
  },
  ...TILES.map((tile, index) => ({
    id: `player-${index + 1}`,
    position: p(tile.x, tile.y),
    size: { width: tile.width, height: tile.height },
    elements: tileElements(tile),
  })),
];

const INFO_X = 1300;
const ICON = 96;

const tournament: LayerDesign = {
  elements: [
    {
      type: "smartText",
      id: "tournamentNameText",
      textId: "tournamentName",
      fontSize: 84,
      fontWeight: BLACK,
      fill: "ink",
      verticalAlign: "bottom",
      selectable: true,
      position: p(MARGIN - 4, 52),
      size: { width: INFO_X - MARGIN - 60, height: 108 },
    },
    {
      type: "smartText",
      id: "tournamentEventText",
      textId: "tournamentEvent",
      textTransform: "uppercase",
      fontSize: 24,
      fontWeight: BOLD,
      letterSpacing: 2,
      fill: "red",
      verticalAlign: "bottom",
      selectable: true,
      position: p(INFO_X, 82),
      size: { width: CANVAS_WIDTH - MARGIN - ICON - 30 - INFO_X, height: 34 },
    },
    {
      type: "smartText",
      id: "tournamentInfoText",
      textId: "tournamentInfo",
      textTransform: "uppercase",
      fontSize: 24,
      fontWeight: BOLD,
      letterSpacing: 2,
      fill: "ink",
      verticalAlign: "bottom",
      selectable: true,
      position: p(INFO_X, 118),
      size: { width: CANVAS_WIDTH - MARGIN - ICON - 30 - INFO_X, height: 34 },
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

export const swissDesign: Design = {
  name: "Swiss Grid",
  canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  canvasDisplayScale: 0.25,
  animationDefaults: { loop: LOOP_SECONDS },
  colorPalette,
  textPalette: {
    tournamentName: {
      text: `${DesignPlaceholder.TOURNAMENT_NAME}`,
      name: "Tournament Name",
    },
    tournamentEvent: {
      text: `${DesignPlaceholder.EVENT_NAME}`,
      name: "Event",
    },
    tournamentInfo: {
      text: `${DesignPlaceholder.TOURNAMENT_DATE} — ${DesignPlaceholder.ENTRANTS} Entrants`,
      name: "Tournament Info",
    },
    ghost: { text: "Top 8", name: "Giant Type" },
  },
  background,
  tournament,
  basePlayer,
  players,
};
