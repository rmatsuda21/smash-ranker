import { DesignPlaceholder } from "@/consts/top8/placeholders";
import type {
  Design,
  ElementConfig,
  SmartTextElementConfig,
  TextElementConfig,
  TextRole,
} from "@/types/top8/Design";
import { resolveColor } from "@/utils/top8/resolveColor";

// A text's color is its element's `fill` unless the user gave it one of its
// own in the Texts tab: per text for the editable texts (`textPalette[id]
// .color`), per role for what is written on a player's card
// (`Design.textColors`).

/** The roles, in the order the Texts tab lists them. */
export const TEXT_ROLES: TextRole[] = ["name", "prefix", "placement"];

const ROLE_PLACEHOLDERS: [DesignPlaceholder, TextRole][] = [
  [DesignPlaceholder.PLAYER_TAG, "name"],
  [DesignPlaceholder.PLAYER_NAME, "name"],
  [DesignPlaceholder.TEAMMATE_TAG, "name"],
  [DesignPlaceholder.TEAMMATE_NAME, "name"],
  [DesignPlaceholder.TEAM_NAME, "name"],
  [DesignPlaceholder.PLAYER_PREFIX, "prefix"],
  [DesignPlaceholder.TEAMMATE_PREFIX, "prefix"],
  [DesignPlaceholder.PLAYER_PLACEMENT, "placement"],
  [DesignPlaceholder.PLAYER_PLACEMENT_SUFFIX, "placement"],
];

/**
 * What a player text is, read from the placeholders in it, so no design has
 * to say: the role of the first one it holds ("<placement> PLACE" is a
 * placement), and none for text with no player in it.
 */
export const getTextRole = (text: string | undefined): TextRole | undefined => {
  if (!text || !text.includes("<")) return undefined;

  let role: TextRole | undefined;
  let first = Infinity;
  for (const [placeholder, placeholderRole] of ROLE_PLACEHOLDERS) {
    const at = text.indexOf(placeholder);
    if (at !== -1 && at < first) {
      first = at;
      role = placeholderRole;
    }
  }
  return role;
};

type TextElement = TextElementConfig | SmartTextElementConfig;
type ColorSources = Pick<Design, "colorPalette" | "textPalette" | "textColors">;

const getOverride = (
  element: TextElement,
  design: ColorSources | undefined,
): string | undefined => {
  if (element.textId) return design?.textPalette?.[element.textId]?.color;
  const role = design?.textColors && getTextRole(element.text);
  return role ? design?.textColors?.[role] : undefined;
};

/** The color a text element is drawn in. */
export const resolveTextFill = (
  element: TextElement,
  design: ColorSources | undefined,
): string | undefined =>
  getOverride(element, design) ??
  resolveColor(element.fill, design?.colorPalette);

const isText = (element: ElementConfig): element is TextElement =>
  element.type === "text" || element.type === "smartText";

/** Visits every text in `elements`, however deep, including those of the
 *  template a team's players are drawn with. */
export const walkTexts = (
  elements: ElementConfig[] | undefined,
  visit: (element: TextElement) => void,
) => {
  for (const element of elements ?? []) {
    if (isText(element)) visit(element);
    if ("elements" in element) walkTexts(element.elements, visit);
    if (element.type === "teamMembers") {
      walkTexts([element.elementTemplate], visit);
    }
  }
};

/** The design's own color for an editable text: the fill of the first
 *  element that shows it. */
export const getTemplateTextColor = (
  design: Design,
  textId: string,
): string | undefined => {
  let fill: string | undefined;
  let found = false;
  const visit = (element: TextElement) => {
    if (found || element.textId !== textId) return;
    found = true;
    fill = resolveColor(element.fill, design.colorPalette);
  };
  walkTexts(design.tournament?.elements, visit);
  walkTexts(design.background?.elements, visit);
  return fill;
};

/** The roles the design's player cards have text for, each with the
 *  design's own color for it (that of the first such text). */
export const getPlayerTextRoles = (
  design: Design,
): { role: TextRole; color: string | undefined }[] => {
  const colors = new Map<TextRole, string | undefined>();
  const visit = (element: TextElement) => {
    if (element.textId) return;
    const role = getTextRole(element.text);
    if (role && !colors.has(role)) {
      colors.set(role, resolveColor(element.fill, design.colorPalette));
    }
  };
  walkTexts(design.basePlayer?.elements, visit);
  for (const player of design.players ?? []) walkTexts(player.elements, visit);

  return TEXT_ROLES.filter((role) => colors.has(role)).map((role) => ({
    role,
    color: colors.get(role),
  }));
};

/** Which text a color or a weight is for: an editable text, or a player text role. */
export type TextTarget = { textId: string } | { role: TextRole };

/** The design with a text's own color set, or with `null` handed back to
 *  the design's color. An editable text the design does not have is left
 *  alone. */
export const setTextColor = (
  design: Design,
  target: TextTarget,
  color: string | null,
): Design => {
  if ("textId" in target) {
    const entry = design.textPalette?.[target.textId];
    if (!entry) return design;
    const next = { ...entry };
    if (color === null) delete next.color;
    else next.color = color;
    return {
      ...design,
      textPalette: { ...design.textPalette, [target.textId]: next },
    };
  }

  const textColors = { ...design.textColors };
  if (color === null) delete textColors[target.role];
  else textColors[target.role] = color;
  return { ...design, textColors };
};
