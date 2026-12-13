import { DesignPlaceholder } from "@/consts/top8/placeholders";
import type { ElementConfig } from "@/types/top8/Design";

const TOKENS = Object.values(DesignPlaceholder);

const DATA_TYPES: ElementConfig["type"][] = [
  "characterImage",
  "altCharacterImage",
  "customAltCharacterImage",
  "teamMembers",
  "playerFlag",
  "tournamentIcon",
];

export const isText = (
  element: ElementConfig,
): element is Extract<ElementConfig, { type: "text" | "smartText" }> =>
  element.type === "text" || element.type === "smartText";

/** Whether what the element shows comes from the tournament or its players,
 *  not from the template. */
export const isDataBound = (element: ElementConfig): boolean => {
  if (DATA_TYPES.includes(element.type)) return true;
  if (!isText(element)) return false;
  const text = element.text ?? "";
  return TOKENS.some((token) => text.includes(token));
};

export type Outlined = Extract<
  ElementConfig,
  { type: "text" | "smartText" | "rect" | "polygon" }
>;
export type Shadowed = Extract<
  ElementConfig,
  { type: "text" | "smartText" | "rect" }
>;

/** Whether the element can be drawn with a line around it. */
export const canOutline = (element: ElementConfig): element is Outlined =>
  isText(element) || element.type === "rect" || element.type === "polygon";

/** Whether the element can cast a shadow of its own. */
export const canShadow = (element: ElementConfig): element is Shadowed =>
  isText(element) || element.type === "rect";
