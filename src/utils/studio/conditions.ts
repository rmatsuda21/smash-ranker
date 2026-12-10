import { DesignPlaceholder } from "@/consts/top8/placeholders";
import { RenderCondition } from "@/consts/top8/renderConditions";
import type { Condition } from "@/types/top8/Design";
import type { StudioLayer } from "@/types/studio/Studio";

// The "show only when" rules the studio offers, as the conditions a design
// stores. An element with any other conditions keeps them and reads as
// "custom".

export type ShowRule =
  | "always"
  | "sponsor"
  | "noSponsor"
  | "otherCharacters"
  | "twitter"
  | "country"
  | "teammate"
  | "logo"
  | "custom";

const RULES: Record<Exclude<ShowRule, "always" | "custom">, Condition[]> = {
  sponsor: [DesignPlaceholder.PLAYER_PREFIX],
  noSponsor: [RenderCondition.NOT, DesignPlaceholder.PLAYER_PREFIX],
  otherCharacters: [RenderCondition.HAS_ALT_CHARACTERS],
  twitter: [DesignPlaceholder.PLAYER_TWITTER],
  country: [DesignPlaceholder.PLAYER_COUNTRY],
  teammate: [DesignPlaceholder.TEAMMATE_TAG],
  logo: [RenderCondition.TOURNAMENT_ICON],
};

const PLAYER_RULES: ShowRule[] = [
  "always",
  "sponsor",
  "noSponsor",
  "otherCharacters",
  "twitter",
  "country",
  "teammate",
];
const CANVAS_RULES: ShowRule[] = ["always", "logo"];

export const rulesForLayer = (layer: StudioLayer): ShowRule[] =>
  layer === "card" ? PLAYER_RULES : CANVAS_RULES;

export const ruleOf = (conditions: Condition[] | undefined): ShowRule => {
  if (!conditions?.length) return "always";
  const match = Object.entries(RULES).find(
    ([, rule]) =>
      rule.length === conditions.length &&
      rule.every((condition, index) => condition === conditions[index]),
  );
  return (match?.[0] as ShowRule | undefined) ?? "custom";
};

export const conditionsOf = (rule: ShowRule): Condition[] | undefined =>
  rule === "always" || rule === "custom" ? undefined : RULES[rule];
