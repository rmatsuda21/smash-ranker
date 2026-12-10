import { DesignPlaceholder } from "@/consts/top8/placeholders";
import type { Design, ElementConfig, Point } from "@/types/top8/Design";

// What the studio's Add menu can make. Each is a plain element config, placed
// near the middle of the box it is added to.

export type NewElementKind =
  | "text"
  | "playerName"
  | "playerSponsor"
  | "playerPlacement"
  | "playerCountry"
  | "playerTwitter"
  | "teammateName"
  | "teammateSponsor"
  | "teammateCharacter"
  | "teammateFlag"
  | "row"
  | "column"
  | "group"
  | "character"
  | "otherCharacters"
  | "flag"
  | "tournamentName"
  | "eventName"
  | "tournamentDate"
  | "tournamentCity"
  | "entrants"
  | "tournamentLogo"
  | "rectangle"
  | "circle"
  | "slant"
  | "chevron"
  | "star"
  | "dots"
  | "lines"
  | "burst"
  | "brick";

type Size = { width: number; height: number };

const POLYGONS: Record<"slant" | "chevron" | "star", Point[]> = {
  slant: [
    { x: 0.28, y: 0 },
    { x: 1, y: 0 },
    { x: 0.72, y: 1 },
    { x: 0, y: 1 },
  ],
  chevron: [
    { x: 0, y: 0 },
    { x: 0.62, y: 0 },
    { x: 1, y: 0.5 },
    { x: 0.62, y: 1 },
    { x: 0, y: 1 },
    { x: 0.38, y: 0.5 },
  ],
  star: [
    { x: 0.5, y: 0 },
    { x: 0.61, y: 0.35 },
    { x: 0.98, y: 0.35 },
    { x: 0.68, y: 0.57 },
    { x: 0.79, y: 0.91 },
    { x: 0.5, y: 0.7 },
    { x: 0.21, y: 0.91 },
    { x: 0.32, y: 0.57 },
    { x: 0.02, y: 0.35 },
    { x: 0.39, y: 0.35 },
  ],
};

const TEXTS: Partial<Record<NewElementKind, string>> = {
  text: "Text",
  playerName: DesignPlaceholder.PLAYER_TAG,
  playerSponsor: DesignPlaceholder.PLAYER_PREFIX,
  playerPlacement: DesignPlaceholder.PLAYER_PLACEMENT,
  playerCountry: DesignPlaceholder.PLAYER_COUNTRY,
  playerTwitter: `@${DesignPlaceholder.PLAYER_TWITTER}`,
  teammateName: DesignPlaceholder.TEAMMATE_TAG,
  teammateSponsor: DesignPlaceholder.TEAMMATE_PREFIX,
  tournamentName: DesignPlaceholder.TOURNAMENT_NAME,
  eventName: DesignPlaceholder.EVENT_NAME,
  tournamentDate: DesignPlaceholder.TOURNAMENT_DATE,
  tournamentCity: DesignPlaceholder.TOURNAMENT_CITY,
  entrants: DesignPlaceholder.ENTRANTS,
};

// A text that has nothing to show for some players is hidden for them.
const TEXT_CONDITIONS: Partial<Record<NewElementKind, DesignPlaceholder>> = {
  playerSponsor: DesignPlaceholder.PLAYER_PREFIX,
  playerCountry: DesignPlaceholder.PLAYER_COUNTRY,
  playerTwitter: DesignPlaceholder.PLAYER_TWITTER,
  teammateName: DesignPlaceholder.TEAMMATE_TAG,
  teammateSponsor: DesignPlaceholder.TEAMMATE_PREFIX,
};

/** The first of `keys` the design's palette has, or the fallback color. */
const paletteColor = (design: Design, keys: string[], fallback: string) =>
  keys.find((key) => design.colorPalette?.[key]) ?? fallback;

export const createElement = (
  kind: NewElementKind,
  name: string,
  design: Design,
  box: Size,
): ElementConfig => {
  const id = `el-${crypto.randomUUID().slice(0, 8)}`;
  const unit = Math.round(Math.min(box.width, box.height) / 4);
  const centred = (size: Size) => ({
    x: Math.round((box.width - size.width) / 2),
    y: Math.round((box.height - size.height) / 2),
  });
  const textColor = paletteColor(design, ["text", "playerText"], "#ffffff");
  const shapeColor = paletteColor(design, ["accent", "primary"], "#e0483f");

  const text = TEXTS[kind];
  if (text !== undefined) {
    const size = {
      width: Math.round(box.width * 0.6),
      height: Math.round(unit * 0.6),
    };
    const condition = TEXT_CONDITIONS[kind];
    return {
      id,
      name,
      type: "smartText",
      text,
      fontSize: Math.round(unit * 0.45),
      fontWeight: 400,
      fill: textColor,
      verticalAlign: "middle",
      position: centred(size),
      size,
      ...(condition && { conditions: [condition] }),
    };
  }

  switch (kind) {
    case "character":
    case "teammateCharacter":
      return {
        id,
        name,
        type: "characterImage",
        position: { x: 0, y: 0 },
        size: { ...box },
        clip: true,
        ...(kind === "teammateCharacter" && { member: "teammate" as const }),
      };
    // A row or column places what is put inside it, one after another; a
    // group only holds its parts together.
    case "row":
    case "column": {
      const size =
        kind === "row"
          ? {
              width: Math.round(box.width * 0.6),
              height: Math.round(unit * 0.6),
            }
          : { width: Math.round(box.width * 0.6), height: unit * 2 };
      return {
        id,
        name,
        type: "flexGroup",
        direction: kind,
        gap: Math.round(unit / 10),
        align: kind === "row" ? "center" : "start",
        position: centred(size),
        size,
        elements: [],
      };
    }
    case "group": {
      const size = { width: unit * 2, height: unit * 2 };
      return {
        id,
        name,
        type: "group",
        position: centred(size),
        size,
        elements: [],
      };
    }
    case "otherCharacters": {
      const size = { width: Math.round(unit * 0.6), height: unit * 2 };
      return {
        id,
        name,
        type: "altCharacterImage",
        position: centred(size),
        justify: "end",
        size,
      };
    }
    case "flag":
    case "teammateFlag": {
      const size = { width: Math.round(unit * 0.75), height: unit / 2 };
      return {
        id,
        name,
        type: "playerFlag",
        position: centred(size),
        size,
        ...(kind === "teammateFlag" && { member: "teammate" as const }),
      };
    }
    case "tournamentLogo": {
      const size = { width: unit, height: unit };
      return {
        id,
        name,
        type: "tournamentIcon",
        position: centred(size),
        size,
      };
    }
    case "rectangle": {
      const size = { width: unit * 2, height: unit };
      return {
        id,
        name,
        type: "rect",
        fill: shapeColor,
        position: centred(size),
        size,
      };
    }
    case "circle": {
      const size = { width: unit, height: unit };
      return {
        id,
        name,
        type: "rect",
        fill: shapeColor,
        cornerRadius: unit / 2,
        position: centred(size),
        size,
      };
    }
    case "slant":
    case "chevron":
    case "star": {
      const size =
        kind === "slant"
          ? { width: unit * 2, height: unit }
          : { width: unit, height: unit };
      return {
        id,
        name,
        type: "polygon",
        fill: shapeColor,
        position: centred(size),
        points: POLYGONS[kind].map((point) => ({
          x: Math.round(point.x * size.width),
          y: Math.round(point.y * size.height),
        })),
      };
    }
    default: {
      const size = { width: unit * 2, height: unit * 2 };
      return {
        id,
        name,
        type: "pattern",
        pattern: kind as "dots" | "lines" | "burst" | "brick",
        color: textColor,
        opacity: 0.25,
        spacing: kind === "brick" ? 40 : 24,
        weight: kind === "burst" ? 0.5 : 4,
        ...(kind === "burst" && { rays: 18 }),
        ...(kind === "lines" && { angle: 45 }),
        position: centred(size),
        size,
      };
    }
  }
};
