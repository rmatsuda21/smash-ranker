import {
  Design,
  ElementConfig,
  LayerDesign,
  PlayerDesign,
} from "@/types/top8/Design";
import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";
import { baselineShift } from "@/utils/top8/baselineShift";

const CANVAS_WIDTH = 800;
const PADDING_BLOCK = 28;
const PADDING_INLINE = 32;
const TOURNAMENT_ICON_SIZE = 100;
const HEADER_GAP = 24;
const PLAYER_SPACING = 8;
const PLAYER_WIDTH = CANVAS_WIDTH - PADDING_INLINE * 2;
const PLAYER_HEIGHT = 68;
const PLAYER_PADDING_BLOCK = 10;
const PLACEMENT_WIDTH = 44;
const FLAG_SIZE = 36;
const CHARACTER_IMAGE_SIZE = 48;
const CHARACTER_RADIUS = 8;
const TAG_FONT_SIZE = 28;
const PREFIX_FONT_SIZE = 22;

export type MinimalTheme = "dark" | "light";

const darkPalette: Design["colorPalette"] = {
  backgroundStart: {
    color: "rgb(24, 24, 27)",
    name: "Gradient Start",
    group: "Background",
  },
  backgroundEnd: {
    color: "rgb(12, 12, 14)",
    name: "Gradient End",
    group: "Background",
  },
  divider: {
    color: "rgba(255, 255, 255, 0.1)",
    name: "Divider",
    group: "Player",
  },
  characterBackground: {
    color: "rgba(255, 255, 255, 0.08)",
    name: "Character BG",
    group: "Player",
  },
  characterBorder: {
    color: "rgba(255, 255, 255, 0.14)",
    name: "Character Border",
    group: "Player",
  },
  text: { color: "rgb(245, 245, 245)", name: "Text", group: "Text" },
  mutedText: {
    color: "rgb(150, 150, 156)",
    name: "Secondary Text",
    group: "Text",
  },
};

const lightPalette: Design["colorPalette"] = {
  backgroundStart: {
    color: "rgb(251, 251, 250)",
    name: "Gradient Start",
    group: "Background",
  },
  backgroundEnd: {
    color: "rgb(240, 240, 238)",
    name: "Gradient End",
    group: "Background",
  },
  divider: {
    color: "rgba(0, 0, 0, 0.1)",
    name: "Divider",
    group: "Player",
  },
  characterBackground: {
    color: "rgba(0, 0, 0, 0.05)",
    name: "Character BG",
    group: "Player",
  },
  characterBorder: {
    color: "rgba(0, 0, 0, 0.12)",
    name: "Character Border",
    group: "Player",
  },
  text: { color: "rgb(24, 24, 27)", name: "Text", group: "Text" },
  mutedText: {
    color: "rgb(120, 120, 126)",
    name: "Secondary Text",
    group: "Text",
  },
};

const palettes: Record<MinimalTheme, Design["colorPalette"]> = {
  dark: darkPalette,
  light: lightPalette,
};

const basePlayer: PlayerDesign = {
  position: { x: PADDING_INLINE, y: 190 },
  size: { width: PLAYER_WIDTH, height: PLAYER_HEIGHT },
  scale: { x: 1, y: 1 },
  // A ledger: no card behind the row, just a hairline above it. Placement
  // and prefix are quiet so the name carries the row.
  elements: [
    {
      type: "rect",
      id: "divider",
      fill: "divider",
      position: { x: 0, y: -PLAYER_SPACING / 2 - 1 },
      size: { width: PLAYER_WIDTH, height: 2 },
    },
    {
      type: "flexGroup",
      id: "main",
      name: "Main",
      position: { x: 0, y: PLAYER_PADDING_BLOCK },
      size: { width: PLAYER_WIDTH, height: PLAYER_HEIGHT },
      direction: "row",
      gap: 16,
      elements: [
        {
          type: "smartText",
          text: DesignPlaceholder.PLAYER_PLACEMENT,
          fontSize: 32,
          fontWeight: 800,
          fill: "mutedText",
          align: "center",
          verticalAlign: "middle",
          position: { x: 0, y: 0 },
          size: { width: PLACEMENT_WIDTH, height: CHARACTER_IMAGE_SIZE },
        },
        {
          type: "playerFlag",
          position: { x: 0, y: 0 },
          size: { width: FLAG_SIZE, height: CHARACTER_IMAGE_SIZE },
          conditions: [DesignPlaceholder.PLAYER_COUNTRY],
          fillMode: "contain",
        },
        {
          type: "flexGroup",
          id: "fullNameGroup",
          position: { x: 0, y: 0 },
          size: { height: CHARACTER_IMAGE_SIZE },
          direction: "row",
          align: "center",
          gap: 8,
          conditions: [DesignPlaceholder.PLAYER_PREFIX],
          flex: { grow: true },
          elements: [
            {
              type: "smartText",
              text: `${DesignPlaceholder.PLAYER_PREFIX}`,
              id: "fullNameText",
              fontSize: PREFIX_FONT_SIZE,
              fontWeight: 500,
              fill: "mutedText",
              verticalAlign: "middle",
              // Smaller than the tag, so shifted onto its baseline.
              position: {
                x: 0,
                y: baselineShift(PREFIX_FONT_SIZE, TAG_FONT_SIZE),
              },
              size: { height: CHARACTER_IMAGE_SIZE },
            },
            {
              type: "smartText",
              text: DesignPlaceholder.PLAYER_TAG,
              id: "tagText",
              fontSize: TAG_FONT_SIZE,
              fontWeight: 700,
              fill: "text",
              verticalAlign: "middle",
              position: { x: 0, y: 0 },
              size: { height: CHARACTER_IMAGE_SIZE },
              flex: { shrink: true },
            },
          ],
        },
        {
          type: "smartText",
          text: DesignPlaceholder.PLAYER_TAG,
          id: "tagText",
          fontSize: TAG_FONT_SIZE,
          fontWeight: 700,
          fill: "text",
          verticalAlign: "middle",
          position: { x: 0, y: 0 },
          size: { height: CHARACTER_IMAGE_SIZE },
          conditions: [RenderCondition.NOT, DesignPlaceholder.PLAYER_PREFIX],
          align: "left",
          flex: { shrink: true, grow: true },
        },
        {
          type: "flexGroup",
          id: "characterImageGroup",
          position: { x: 0, y: 0 },
          size: {
            maxWidth: CHARACTER_IMAGE_SIZE * 6 + 6 * 5,
            height: CHARACTER_IMAGE_SIZE,
          },
          direction: "row",
          align: "start",
          justify: "end",
          gap: 6,
          clip: true,
          flex: { shrink: true, grow: false },
          elements: [
            {
              type: "customAltCharacterImage",
              id: "altCharacterImage",
              includeMainCharacter: true,
              position: { x: 0, y: 0 },
              size: {
                maxWidth: CHARACTER_IMAGE_SIZE * 6 + 6 * 5,
                height: CHARACTER_IMAGE_SIZE,
              },
              imageType: "render",
              columns: 6,
              gap: 6,
              alignLastRow: "start",
              justify: "start",
              align: "start",
              flex: { shrink: true, grow: false },
              elementTemplate: {
                type: "group",
                position: { x: 0, y: 0 },
                size: {
                  width: CHARACTER_IMAGE_SIZE,
                  height: CHARACTER_IMAGE_SIZE,
                },
                clip: true,
                clipCornerRadius: CHARACTER_RADIUS,
                elements: [
                  {
                    type: "rect",
                    id: "altCharacterBackground",
                    fill: "characterBackground",
                    position: { x: 0, y: 0 },
                    cornerRadius: CHARACTER_RADIUS,
                  },
                  {
                    type: "characterImage",
                    id: "altCharacterImage",
                    shadowEnabled: false,
                    cropScaleMultiplier: 1.2,
                    position: { x: 0, y: 0 },
                  },
                  {
                    type: "rect",
                    id: "altCharacterBorder",
                    fill: "transparent",
                    stroke: "characterBorder",
                    strokeWidth: 2,
                    position: { x: 0, y: 0 },
                    cornerRadius: CHARACTER_RADIUS,
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ],
};

// Teams: a line of the row holds players of the team (flag, name,
// characters), a little smaller than a row's one player, under the team's
// name when it has one. Lines are added as the team needs them.
const TEAM_ICON_SIZE = 40;
const TEAM_TAG_FONT_SIZE = 24;
const TEAM_PREFIX_FONT_SIZE = 20;
const TEAM_NAME_FONT_SIZE = 28;
const TEAM_CONTENT_LEFT = PLACEMENT_WIDTH + 16;
const TEAM_CONTENT_WIDTH = PLAYER_WIDTH - TEAM_CONTENT_LEFT;
const TEAM_ITEM_GAP = 8;
// Between one player and the next on a line, on top of the gap.
const TEAM_PLAYER_SPACING = 14;

// One player of a team. A player with no character (a crew's, mostly: crew
// sets report none) is a name alone.
const teamPlayer: ElementConfig = {
  type: "flexGroup",
  id: "teamPlayer",
  position: { x: 0, y: 0 },
  size: { height: TEAM_ICON_SIZE, maxWidth: TEAM_CONTENT_WIDTH },
  direction: "row",
  align: "center",
  gap: TEAM_ITEM_GAP,
  elements: [
    {
      // Flag, sponsor, name and first character never part: only the
      // other characters break off.
      type: "flexGroup",
      id: "teamPlayerName",
      position: { x: 0, y: 0 },
      size: { height: TEAM_ICON_SIZE, maxWidth: TEAM_CONTENT_WIDTH },
      direction: "row",
      align: "center",
      gap: TEAM_ITEM_GAP,
      elements: [
        {
          type: "playerFlag",
          position: { x: 0, y: 0 },
          size: { width: 28, height: 22 },
          conditions: [DesignPlaceholder.PLAYER_COUNTRY],
          fillMode: "contain",
        },
        {
          type: "smartText",
          id: "prefixText",
          text: DesignPlaceholder.PLAYER_PREFIX,
          conditions: [DesignPlaceholder.PLAYER_PREFIX],
          fontSize: TEAM_PREFIX_FONT_SIZE,
          fontWeight: 500,
          fill: "mutedText",
          verticalAlign: "middle",
          position: {
            x: 0,
            y: baselineShift(TEAM_PREFIX_FONT_SIZE, TEAM_TAG_FONT_SIZE),
          },
          size: { height: TEAM_ICON_SIZE },
        },
        {
          type: "smartText",
          id: "tagText",
          text: DesignPlaceholder.PLAYER_TAG,
          fontSize: TEAM_TAG_FONT_SIZE,
          fontWeight: 700,
          fill: "text",
          verticalAlign: "middle",
          position: { x: 0, y: 0 },
          size: { height: TEAM_ICON_SIZE },
          flex: { shrink: true },
        },
        {
          type: "customAltCharacterImage",
          id: "mainCharacter",
          includeMainCharacter: true,
          imageType: "render",
          conditions: [RenderCondition.HAS_CHARACTER],
          position: { x: 0, y: 0 },
          // The first character stays with the name, so a name never ends
          // a line with its characters under it.
          characterIndex: 0,
          columns: 1,
          size: { width: TEAM_ICON_SIZE, height: TEAM_ICON_SIZE },
          gap: TEAM_ITEM_GAP,
          elementTemplate: {
            type: "group",
            position: { x: 0, y: 0 },
            size: { width: TEAM_ICON_SIZE, height: TEAM_ICON_SIZE },
            clip: true,
            clipCornerRadius: CHARACTER_RADIUS,
            elements: [
              {
                type: "rect",
                id: "characterBackground",
                fill: "characterBackground",
                position: { x: 0, y: 0 },
                cornerRadius: CHARACTER_RADIUS,
              },
              {
                type: "characterImage",
                id: "characterImage",
                shadowEnabled: false,
                cropScaleMultiplier: 1.2,
                position: { x: 0, y: 0 },
              },
              {
                type: "rect",
                id: "characterBorder",
                fill: "transparent",
                stroke: "characterBorder",
                strokeWidth: 2,
                position: { x: 0, y: 0 },
                cornerRadius: CHARACTER_RADIUS,
              },
            ],
          },
        },
      ],
    },
    {
      type: "customAltCharacterImage",
      id: "otherCharacters",
      includeMainCharacter: false,
      imageType: "render",
      conditions: [RenderCondition.HAS_ALT_CHARACTERS],
      position: { x: 0, y: 0 },
      // One item of the row per character, so a player's characters
      // break onto the next line like words.
      inline: true,
      size: { height: TEAM_ICON_SIZE },
      gap: TEAM_ITEM_GAP,
      elementTemplate: {
        type: "group",
        position: { x: 0, y: 0 },
        size: { width: TEAM_ICON_SIZE, height: TEAM_ICON_SIZE },
        clip: true,
        clipCornerRadius: CHARACTER_RADIUS,
        elements: [
          {
            type: "rect",
            id: "characterBackground",
            fill: "characterBackground",
            position: { x: 0, y: 0 },
            cornerRadius: CHARACTER_RADIUS,
          },
          {
            type: "characterImage",
            id: "characterImage",
            shadowEnabled: false,
            cropScaleMultiplier: 1.2,
            position: { x: 0, y: 0 },
          },
          {
            type: "rect",
            id: "characterBorder",
            fill: "transparent",
            stroke: "characterBorder",
            strokeWidth: 2,
            position: { x: 0, y: 0 },
            cornerRadius: CHARACTER_RADIUS,
          },
        ],
      },
    },
  ],
};

const teamBasePlayer: PlayerDesign = {
  ...basePlayer,
  elements: [
    {
      type: "rect",
      id: "divider",
      fill: "divider",
      position: { x: 0, y: -PLAYER_SPACING / 2 - 1 },
      size: { width: PLAYER_WIDTH, height: 2 },
    },
    {
      type: "smartText",
      id: "placement",
      text: DesignPlaceholder.PLAYER_PLACEMENT,
      fontSize: 32,
      fontWeight: 800,
      fill: "mutedText",
      align: "center",
      verticalAlign: "middle",
      position: { x: 0, y: PLAYER_PADDING_BLOCK },
      size: { width: PLACEMENT_WIDTH, height: CHARACTER_IMAGE_SIZE },
    },
    {
      // The team's name on a line of its own when it has one, then its
      // players, as many to a line as fit.
      type: "flexGroup",
      id: "content",
      // One line of players is centred in the row.
      position: {
        x: TEAM_CONTENT_LEFT,
        y: PLAYER_PADDING_BLOCK + (CHARACTER_IMAGE_SIZE - TEAM_ICON_SIZE) / 2,
      },
      size: { width: TEAM_CONTENT_WIDTH, height: TEAM_ICON_SIZE },
      direction: "row",
      align: "center",
      gap: TEAM_ITEM_GAP,
      wrap: true,
      elements: [
        {
          type: "smartText",
          id: "teamNameText",
          text: DesignPlaceholder.TEAM_NAME,
          conditions: [DesignPlaceholder.TEAM_NAME],
          fontSize: TEAM_NAME_FONT_SIZE,
          fontWeight: 800,
          fill: "text",
          verticalAlign: "middle",
          position: { x: 0, y: 0 },
          // The whole line, so the players start under it.
          size: { width: TEAM_CONTENT_WIDTH, height: TEAM_ICON_SIZE },
        },
        {
          type: "teamMembers",
          id: "teamPlayers",
          position: { x: 0, y: 0 },
          elementTemplate: teamPlayer,
          flow: true,
          // One player to a line unless the Design tab's Teams card says
          // side by side, where players then keep this much apart.
          memberPerLine: true,
          memberGap: TEAM_PLAYER_SPACING,
        },
      ],
    },
  ],
};

const DEFAULT_PLAYER_COUNT = 8;
const MAX_PLAYER_COUNT = 32;

// Built with the default number of rows. The count is changed afterwards in
// the Players tab (`dynamicPlayerCount`, `resizePlayerSlots`).
const createMinimalDesign = (theme: MinimalTheme, teams = false): Design => {
  const playerCount = DEFAULT_PLAYER_COUNT;
  const canvasHeight =
    PADDING_BLOCK * 2 +
    TOURNAMENT_ICON_SIZE +
    HEADER_GAP +
    PLAYER_HEIGHT * playerCount +
    PLAYER_SPACING * (playerCount - 1);

  const background: LayerDesign = {
    elements: [
      {
        type: "rect",
        fill: {
          type: "linear",
          angle: 180,
          colorStops: [
            { position: 0, color: "backgroundStart" },
            { position: 1, color: "backgroundEnd" },
          ],
        },
        position: { x: 0, y: 0 },
        size: { width: CANVAS_WIDTH, height: canvasHeight },
      },
    ],
  };

  const tournament: LayerDesign = {
    elements: [
      {
        type: "flexGroup",
        id: "tournamentHeader",
        name: "Tournament Header",
        position: { x: PADDING_INLINE, y: PADDING_BLOCK },
        size: {
          width: CANVAS_WIDTH - PADDING_INLINE * 2,
          height: TOURNAMENT_ICON_SIZE,
        },
        direction: "row",
        align: "center",
        gap: 20,
        elements: [
          {
            type: "tournamentIcon",
            id: "tournamentIcon",
            name: "Tournament Icon",
            position: { x: 0, y: 0 },
            size: {
              width: TOURNAMENT_ICON_SIZE,
              height: TOURNAMENT_ICON_SIZE,
            },
            conditions: [RenderCondition.TOURNAMENT_ICON],
            fillMode: "contain",
            align: "center",
            flex: { shrink: false, grow: true },
          },
          {
            type: "flexGroup",
            id: "tournamentInfoGroup",
            position: { x: 0, y: 0 },
            size: {
              width:
                CANVAS_WIDTH - PADDING_INLINE * 2 - TOURNAMENT_ICON_SIZE - 20,
              height: TOURNAMENT_ICON_SIZE,
            },
            direction: "column",
            justify: "center",
            gap: 10,
            elements: [
              {
                type: "smartText",
                id: "topLeftText",
                name: "Top Left Text",
                textId: "tournamentName",
                fontSize: 38,
                fontWeight: 800,
                fill: "text",
                align: "left",
                position: { x: 0, y: 0 },
                size: {
                  width:
                    CANVAS_WIDTH -
                    PADDING_INLINE * 2 -
                    TOURNAMENT_ICON_SIZE -
                    20,
                },
                selectable: true,
              },
              {
                type: "smartText",
                id: "topRightText",
                name: "Top Right Text",
                position: { x: 0, y: 0 },
                textId: "tournamentInfo",
                fontSize: 20,
                fontWeight: 500,
                fill: "mutedText",
                size: {
                  width:
                    CANVAS_WIDTH -
                    PADDING_INLINE * 2 -
                    TOURNAMENT_ICON_SIZE -
                    20,
                },
                align: "left",
                selectable: true,
              },
            ],
          },
        ],
      },
    ],
  };

  const players = Array.from({ length: playerCount }, (_, index) => ({
    id: `player-${index}`,
    name: `Player ${index + 1}`,
    position: {
      x: PADDING_INLINE,
      y:
        PADDING_BLOCK +
        TOURNAMENT_ICON_SIZE +
        HEADER_GAP +
        index * (PLAYER_HEIGHT + PLAYER_SPACING),
    },
    size: { width: PLAYER_WIDTH, height: PLAYER_HEIGHT },
  }));

  return {
    name: teams ? "Minimal Teams" : "Minimal",
    ...(teams && { doubles: true }),
    author: "@chikyunojin",
    canvasSize: {
      width: CANVAS_WIDTH,
      height: canvasHeight,
    },
    canvasDisplayScale: 0.25,
    colorPalette: palettes[theme],
    textPalette: {
      tournamentName: {
        text: `${DesignPlaceholder.TOURNAMENT_NAME}`,
        name: "Tournament Name",
      },
      tournamentInfo: {
        text: `${DesignPlaceholder.TOURNAMENT_DATE} - ${DesignPlaceholder.TOURNAMENT_LOCATION} - ${DesignPlaceholder.ENTRANTS} Entrants`,
        name: "Tournament Info",
      },
    },
    background,
    tournament,
    basePlayer: teams ? teamBasePlayer : basePlayer,
    players,
    dynamicPlayerHeight: teams
      ? { wrapGroupId: "content" }
      : {
          rowHeight: CHARACTER_IMAGE_SIZE,
          gap: 6,
          maxPerRow: 6,
        },
    dynamicPlayerCount: {
      slotPitch: PLAYER_HEIGHT + PLAYER_SPACING,
      min: 1,
      max: MAX_PLAYER_COUNT,
    },
  };
};

export const minimalDarkDesign = createMinimalDesign("dark");
export const minimalLightDesign = createMinimalDesign("light");
// Doubles and crews: a row is a team of any size.
export const minimalTeamsDarkDesign = createMinimalDesign("dark", true);
export const minimalTeamsLightDesign = createMinimalDesign("light", true);
