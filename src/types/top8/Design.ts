import { type ComponentProps } from "react";
import { Group, Image, Rect, Text } from "react-konva";

import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";
import {
  type EditableGradient,
  type GradientConfig,
} from "@/types/top8/Gradient";
import { type TeamMember } from "@/types/top8/Player";

export type ImageFillMode = "contain" | "cover";
type ImageAlign = "center" | "left" | "right" | "top" | "bottom";
type HorizontalAlign = "left" | "center" | "right";
type VerticalAlign = "top" | "middle" | "bottom";
type Anchor =
  | "topLeft"
  | "topRight"
  | "bottomLeft"
  | "bottomRight"
  | "bottomMiddle"
  | "topMiddle"
  | "leftMiddle"
  | "rightMiddle"
  | "center";

export type ElementType =
  | "text"
  | "smartText"
  | "image"
  | "group"
  | "flexGroup"
  | "flexGrid"
  | "rect"
  | "polygon"
  | "pattern"
  | "svg"
  | "customImage"
  | "characterImage"
  | "altCharacterImage"
  | "customAltCharacterImage"
  | "tournamentIcon"
  | "playerFlag";

export type Condition = DesignPlaceholder | RenderCondition;

export type ElementFilterConfig =
  | { type: "Grayscale" }
  | { type: "Sepia" }
  | { type: "RGB"; r: number; g: number; b: number }
  | { type: "Blur"; radius: number }
  | { type: "Brightness"; brightness: number };

export type FlexAlign = "start" | "center" | "end";
export type FlexJustify = "start" | "center" | "end" | "space-between";
export type FlexDirection = "row" | "column";

export interface FlexItemConfig {
  shrink?: boolean;
  grow?: boolean;
  basis?: number;
}

export type Point = { x: number; y: number };

/**
 * Color treatment baked into an image when it loads, so it costs nothing per
 * frame and has no size limit (unlike `filterEffects`, which the mobile
 * profile skips for large elements). `contrast` and `brightness` are
 * multipliers: 1 leaves the image unchanged.
 */
export interface ImageTone {
  grayscale?: boolean;
  contrast?: number;
  brightness?: number;
}

/**
 * How an element moves in an animated export. Every motion is a loop: it
 * ends where it began, once every `period` seconds (4 unless given; fitted
 * so a whole number of them fill the clip). The graphic itself, and every
 * still made of it, shows the element where the design puts it.
 * - `scroll`: slides by `x`, `y` and jumps back, so the distance has to be
 *   one repeat of what is drawn (a pattern's spacing, the pitch of a row of
 *   copies). With `steps` it moves in that many jumps, not smoothly.
 * - `rotate`: turns by `degrees` about `pivot` (in the coordinates the
 *   element is placed in), which has to be an angle the drawing repeats at.
 * - `pulse`: fades between full strength and `min` and back; `phase` (0–1)
 *   starts it part of the way through.
 * - `sway`: drifts `x`, `y` to one side of its place, back through it and as
 *   far to the other, like something on water. With `steps` it holds that many
 *   places a cycle and jumps between them, like a print out of register.
 * - `drift`: floats round its place on an oval `x` wide and `y` tall either
 *   way, never stopping to turn back, and rocks by `turn` degrees either way
 *   about `pivot`. Elements given different `phase`s float out of step.
 * - `breathe`: swells to `scale` times its size about `pivot`, back through
 *   its own size and as far under it.
 * - `ripple`: grows from `from` to `to` times its size about `pivot`, coming
 *   into sight as it starts and fading out as it widens, so several of one
 *   shape `phase` apart are rings spreading from a point.
 */
export type LoopMotion =
  | { type: "scroll"; x?: number; y?: number; period?: number; steps?: number }
  | { type: "rotate"; degrees: number; pivot: Point; period?: number }
  | { type: "pulse"; min: number; period?: number; phase?: number }
  | {
      type: "sway";
      x?: number;
      y?: number;
      period?: number;
      phase?: number;
      steps?: number;
    }
  | {
      type: "drift";
      x?: number;
      y?: number;
      turn?: number;
      pivot?: Point;
      period?: number;
      phase?: number;
    }
  | {
      type: "breathe";
      scale: number;
      pivot: Point;
      period?: number;
      phase?: number;
    }
  | {
      type: "ripple";
      from: number;
      to: number;
      pivot: Point;
      period?: number;
      phase?: number;
    };

interface BaseElementConfig {
  id?: string;
  position: { x: number; y: number };
  size?: {
    width?: number;
    height?: number;
    maxWidth?: number;
    maxHeight?: number;
  };
  scale?: { x: number; y: number };
  /** Degrees, about the element's position (its top-left corner). */
  rotation?: number;
  /** Shear factors (Konva `skewX`/`skewY`): 0.2 leans the element by 20% of
   *  its height. */
  skew?: { x?: number; y?: number };
  offset?: { x: number; y: number };
  clip?: boolean;
  /** Clips the element to this polygon, given in the element's own
   *  coordinate space. Takes the place of `clip`. */
  clipPoints?: Point[];
  clipCornerRadius?: number;
  /** Extend clip bounds beyond the container in specific directions (pixels). */
  clipOffset?: { top?: number; right?: number; bottom?: number; left?: number };
  name?: string;
  hidden?: boolean;
  conditions?: Condition[];
  selectable?: boolean;
  filterEffects?: ElementFilterConfig[];
  flex?: FlexItemConfig;
  textTransform?: "uppercase" | "lowercase";
  /** Movement in an animated export; see `LoopMotion`. Not applied to an
   *  element under `filterEffects`, whose bitmap is drawn once. */
  motion?: LoopMotion;
  /**
   * A column of the design's `playerTable`. The element is as wide as the
   * column, its `position.x` counts from the column's left edge, and it is
   * hidden when the column is left out. Top-level player and tournament
   * elements only.
   */
  column?: string;
}

export interface TextElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Text>> {
  type: "text";
  text?: string;
  textId?: string;
  fontSize?: number;
  /** With a fixed width: the font shrinks until the wrapped lines are no
   *  taller than this. */
  maxHeight?: number;
  fontWeight?: number;
  fontStyle?: string;
  fill?: string;
  align?: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffset?: { x: number; y: number };
  shadowOpacity?: number;
}

export interface SmartTextElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Text>> {
  type: "smartText";
  text?: string;
  textId?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontStyle?: string;
  fill?: string;
  align?: HorizontalAlign;
  verticalAlign?: VerticalAlign;
  anchor?: Anchor;
  /** What text wider than its box does: get smaller (the default), or keep
   *  its size and end in an ellipsis. */
  overflow?: "shrink" | "ellipsis";
  /** Shrinking stops at this size; text still too wide is cut with an
   *  ellipsis. Without it text shrinks as far as it has to. */
  minFontSize?: number;
  /** A filled box behind the text that is as wide as the text itself (at
   *  the size it was fitted to) plus `padding`: a label or name tab. */
  background?: TextBackground;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffset?: { x: number; y: number };
  shadowOpacity?: number;
}

export interface TextBackground {
  /** Hex, rgba, or palette key. */
  fill: string;
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
}

export interface ImageElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "image";
  src: string;
}

export interface GroupElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Group>> {
  type: "group";
  elements: ElementConfig[];
}

export interface FlexGroupElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Group>> {
  type: "flexGroup";
  elements: ElementConfig[];
  direction?: FlexDirection;
  gap?: number;
  align?: FlexAlign;
  justify?: FlexJustify;
  wrap?: boolean;
  wrapDirection?: "start" | "end";
  /** Children take the container's cross size (a column's width, a row's
   *  height) in place of their own, so text in a column can shrink to fit. */
  stretch?: boolean;
}

export type FlexGridFlow = "row" | "column";

export interface FlexGridElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Group>> {
  type: "flexGrid";
  elements: ElementConfig[];
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  columns?: number;
  rows?: number;
  aspectRatio?: number;
  align?: FlexAlign;
  justify?: FlexAlign;
  alignLastRow?: FlexAlign;
  /** Item flow direction. "row" (default): fill left-to-right then top-to-bottom. "column": fill top-to-bottom then left-to-right. */
  flow?: FlexGridFlow;
}

export interface RectElementConfig
  extends
    BaseElementConfig,
    Omit<Partial<ComponentProps<typeof Rect>>, "fill"> {
  type: "rect";
  fill?: string | GradientConfig;
  cornerRadius?: number | number[];
  /** Hex, rgba, or palette key. With a blur and no offset, a glow. */
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffset?: { x: number; y: number };
  shadowOpacity?: number;
  opacity?: number;
}

/** A closed shape through `points`, relative to the element's position. */
export interface PolygonElementConfig extends BaseElementConfig {
  type: "polygon";
  points: Point[];
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  lineJoin?: "miter" | "round" | "bevel";
  opacity?: number;
  /** `false` draws the line through the points without joining the last to
   *  the first. */
  closed?: boolean;
  /** Over 0, the line curves through its points (Konva's `tension`). */
  tension?: number;
}

/**
 * A screentone filling the element's box.
 * - `dots`: a grid of dots `spacing` apart, each of radius `weight`.
 * - `lines`: parallel lines `spacing` apart, `weight` thick.
 * - `burst`: `rays` wedges radiating from `center`; `weight` (0–1) is the
 *   share of the circle they cover.
 * - `brick`: the mortar lines of a running-bond wall, courses `spacing`
 *   tall and `weight` thick.
 */
export interface PatternElementConfig extends BaseElementConfig {
  type: "pattern";
  pattern: "dots" | "lines" | "burst" | "brick";
  /** Hex, rgba, or palette key. */
  color?: string;
  opacity?: number;
  spacing?: number;
  weight?: number;
  /** Degrees. Rotates the dot grid or the lines. */
  angle?: number;
  /** Burst only: normalized centre (0–1), defaults to the middle. */
  center?: Point;
  /** Burst only. */
  rays?: number;
}

export interface CustomImageElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "customImage";
  src: string;
  fillMode?: ImageFillMode;
  align?: ImageAlign;
}

export interface CharacterImageElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "characterImage";
  /** Doubles: whose it is, the player's (the default) or their teammate's.
   *  A teammate element draws nothing for a player without one. */
  member?: TeamMember;
  usePlayerAvatar?: boolean;
  shadowEnabled?: boolean;
  fillMode?: ImageFillMode;
  cropScaleMultiplier?: number;
  /** `stock` draws the character's small head icon instead of the render,
   *  uncropped. Defaults to `render`. */
  imageType?: "stock" | "render";
  /** Show the whole render instead of the character's stored close-up
   *  crop. `cropScaleMultiplier` still applies. */
  uncropped?: boolean;
  /** Where art that does not fill its box sits in it. Defaults to the
   *  centre. */
  align?: ImageAlign;
  tone?: ImageTone;
}

export interface AltCharacterImageElementConfig extends BaseElementConfig {
  type: "altCharacterImage";
  /** Doubles: whose it is, the player's (the default) or their teammate's.
   *  A teammate element draws nothing for a player without one. */
  member?: TeamMember;
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  columns?: number;
  rows?: number;
  align?: FlexAlign;
  justify?: FlexAlign;
  alignLastRow?: FlexAlign;
  flow?: FlexGridFlow;
}

export type CharacterImageType = "stock" | "render";

export interface CustomAltCharacterImageElementConfig extends BaseElementConfig {
  type: "customAltCharacterImage";
  /** Doubles: whose it is, the player's (the default) or their teammate's.
   *  A teammate element draws nothing for a player without one. */
  member?: TeamMember;
  imageType?: CharacterImageType;
  /** When true, include the main character as the first grid item. */
  includeMainCharacter?: boolean;
  /**
   * Inside a wrapping row `flexGroup`: each character becomes a flex item of
   * its own (sized by `elementTemplate`), so the icons continue the line
   * after their siblings and wrap with it instead of forming a grid.
   */
  inline?: boolean;
  /** Draw only the character at this index (set by the inline expansion). */
  characterIndex?: number;
  elementTemplate?: ElementConfig;
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  columns?: number;
  rows?: number;
  align?: FlexAlign;
  justify?: FlexAlign;
  alignLastRow?: FlexAlign;
  /**
   * With an `elementTemplate` and `rows`: `column` stacks the characters
   * top to bottom, `rows` to a column, starting at the right edge of the box
   * and adding columns to the left. Cells keep the template's size unless
   * `rows` of them are taller than the box.
   */
  flow?: FlexGridFlow;
}

/**
 * Draws `elementTemplate` once for every player of the slot's team, as that
 * player: inside the template the ordinary player placeholders, conditions
 * and character elements are the member's own, so a team of any size needs
 * no numbered placeholders. A player on their own is a team of one.
 *
 * Inside a `flexGroup` each member is a flex item of its own, so members
 * take part in the group's line breaking; on its own it lays them out as a
 * row or column with `direction`, `gap` and `wrap`.
 *
 * With `flow`, in a wrapping row, a member is not one item but one per part
 * of its template (a row `flexGroup`), and one per character of an `inline`
 * character list in it: a team then reads like text, breaking onto the next
 * line between any two parts, in the middle of a player's characters too.
 */
export interface TeamMembersElementConfig extends BaseElementConfig {
  type: "teamMembers";
  elementTemplate: ElementConfig;
  direction?: "row" | "column";
  gap?: number;
  wrap?: boolean;
  align?: FlexAlign;
  flow?: boolean;
  /** With `flow`: every player starts a line of their own. */
  memberPerLine?: boolean;
  /** With `flow`: room left after each player but the last, on top of the
   *  row's gap. */
  memberGap?: number;
  /** Draw only the member at this index (set by the flex expansion). */
  memberIndex?: number;
  /** Room kept after this item (set by the flex expansion). */
  spaceAfter?: number;
}

export interface SvgElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "svg";
  src: string;
  palette: Record<string, string>;
}

export interface TournamentIconElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "tournamentIcon";
  fillMode?: ImageFillMode;
  align?: ImageAlign;
}

export interface BackgroundImageElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "backgroundImage";
  fillMode?: ImageFillMode;
  align?: ImageAlign;
}

export interface PlayerFlagElementConfig
  extends BaseElementConfig, Partial<ComponentProps<typeof Image>> {
  type: "playerFlag";
  /** Doubles: whose it is, the player's (the default) or their teammate's.
   *  A teammate element draws nothing for a player without one. */
  member?: TeamMember;
  fillMode?: ImageFillMode;
  align?: ImageAlign;
}

export type ElementConfig =
  | TextElementConfig
  | SmartTextElementConfig
  | ImageElementConfig
  | GroupElementConfig
  | FlexGroupElementConfig
  | FlexGridElementConfig
  | CharacterImageElementConfig
  | AltCharacterImageElementConfig
  | CustomAltCharacterImageElementConfig
  | TeamMembersElementConfig
  | RectElementConfig
  | PolygonElementConfig
  | PatternElementConfig
  | CustomImageElementConfig
  | SvgElementConfig
  | TournamentIconElementConfig
  | BackgroundImageElementConfig
  | PlayerFlagElementConfig;

export interface LayerDesign {
  elements: ElementConfig[];
}

export interface PlayerDesign extends BaseElementConfig {
  frame?: ImageElementConfig | SvgElementConfig | CustomImageElementConfig;
  elements: ElementConfig[];
  size: { width: number; height: number };
  scale: { x: number; y: number };
  position: { x: number; y: number };
}

/** What a text on a player's card is, read from its placeholders
 *  (`getTextRole`). */
export type TextRole = "name" | "prefix" | "placement";

/**
 * What the user changed about how the graphic moves (the Design tab's
 * Animation card). Everything left out is at its default; see
 * `resolveAnimation` in `src/consts/top8/animation.ts`.
 */
/**
 * One way the character art moves in an animated export. They layer: the
 * art does every one that is chosen at once.
 * - `breathe`: swells a little from its feet and settles back.
 * - `drift`: floats round its place on a small oval, never stopping.
 * - `float`: rises and falls.
 * - `rock`: tilts a little either way about its feet.
 * - `sweep`: a band of light crosses it, one card after another.
 */
export type CharacterMotion = "breathe" | "drift" | "float" | "rock" | "sweep";

export interface AnimationSettings {
  /** Multiplies how fast everything moves. Motion still fills the loop a
   *  whole number of times, so the effect is in steps. */
  speed?: number;
  /** How strongly the character art moves, as a multiple of the usual; 0
   *  keeps it still. (Named for the one motion there was at first.) */
  float?: number;
  /** How the character art moves: every motion listed, at once. */
  art?: CharacterMotion[];
  /** Whether the design's own `motion` plays. */
  motion?: boolean;
  /** Seconds one loop lasts, when no animated image needs longer. */
  loop?: number;
}

export interface Design {
  canvasSize: { width: number; height: number };
  canvasDisplayScale: number;
  colorPalette?: Record<
    string,
    { color: string; name: string; group?: string }
  >;
  /** The texts the user can edit in the Texts tab. `color` is one the user
   *  gave that text, in place of its element's `fill`. */
  textPalette?: Record<string, { text: string; name: string; color?: string }>;
  /** Colors the user gave the text on a player's card, by what the text
   *  is, in place of each element's `fill`. */
  textColors?: Partial<Record<TextRole, string>>;
  /** Gradients the user can edit in the Design tab. A gradient fill draws
   *  one of them by naming its key as `paletteId`. */
  gradientPalette?: Record<string, EditableGradient>;
  bgAssetId?: string;
  bgImageDarkness?: number;
  /** The user's size for every player's character render, as a multiple of
   *  the size the design draws it at (the Design tab's slider). Unset is 1. */
  characterScale?: number;
  /** The user's choice to cut character art at its card's edges where the
   *  design lets it reach past them (the Design tab's checkbox). */
  containCharacters?: boolean;
  animation?: AnimationSettings;
  /** What this design's animation is before the user changes anything, where
   *  it differs from the usual: what "Reset animation" goes back to. Read
   *  both through `getAnimationSettings`. */
  animationDefaults?: AnimationSettings;
  background: LayerDesign;
  tournament: LayerDesign;
  basePlayer: PlayerDesign;
  players: Partial<PlayerDesign>[];
  name: string;
  author?: string;
  /** Render 1st-place player on top (last in draw order). */
  reversePlayerZOrder?: boolean;
  /** When set, player cards grow taller to accommodate extra character icon rows. */
  dynamicPlayerHeight?: DynamicPlayerHeight;
  /**
   * Height the layout sets aside for the tournament icon, above the players.
   * A tournament without an icon gets that space back: players move up and
   * the canvas gets shorter by this much.
   */
  tournamentIconSpace?: number;
  /**
   * A horizontal band the layout sets aside for something the winner may not
   * have (a sponsor line over their name). When the winner (the first
   * player) does not meet `conditions`, the band is taken out: player slots
   * and top-level tournament elements positioned at or below `y` move up by
   * `height`, and the canvas gets shorter by it.
   */
  collapsibleBand?: CollapsibleBand;
  /**
   * When set, the number of player slots can be changed in the Players tab.
   * Slots are a vertical stack: one is added under the last, and the canvas
   * and full-height background rects change height with them.
   */
  dynamicPlayerCount?: DynamicPlayerCount;
  /**
   * When set, the players are the rows of a table whose column widths depend
   * on what the players have in them. Elements join a column with `column`.
   */
  playerTable?: PlayerTable;
  /**
   * The design's slots are teams: two players each (`member: "teammate"`
   * elements, teammate placeholders) or, with a `teamMembers` element, as
   * many as the team has. The Players tab then always offers the team's
   * roster, even on a slot that has one player so far.
   */
  doubles?: boolean;
}

export interface CollapsibleBand {
  y: number;
  height: number;
  conditions: Condition[];
}

export interface TableColumn {
  id: string;
  /**
   * A fixed width, or the range for a column that is as wide as its widest
   * cell. Both include the gap that follows the column.
   */
  width: number | { min: number; max: number };
  /** Takes the room the other columns leave, past its own maximum if there
   *  is any. One per table. */
  grow?: boolean;
  /** Left out, with its header, when no player has anything in it. */
  optional?: boolean;
  /** `center`: in a column wider than its widest cell, the cells move in
   *  together so that the widest one is centred. The header stays put. */
  align?: "start" | "center";
}

export interface PlayerTable {
  width: number;
  /** Space kept clear at the right of every column. */
  gap: number;
  /** Left to right. When they don't all fit, the columns other than the
   *  `grow` one narrow to their minimum, the last one first. */
  columns: TableColumn[];
}

export interface DynamicPlayerCount {
  /** Distance from the top of one slot to the top of the next. */
  slotPitch: number;
  min: number;
  max: number;
  /**
   * What the slot at each index adds to `basePlayer` (e.g. podium styling),
   * so a removed slot gets it back when it is added again.
   */
  slotOverrides?: Partial<PlayerDesign>[];
}

export type DynamicPlayerHeight =
  /** A character grid with a fixed number of icons per row. */
  | { rowHeight: number; gap: number; maxPerRow: number }
  /**
   * A wrapping row `flexGroup` (found by id in the player's elements) whose
   * line count depends on the player's content. The player grows by however
   * much taller than its configured height the group lays out, and so do the
   * player's top-level elements that span its full height.
   */
  | { wrapGroupId: string };
