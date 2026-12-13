import type { Design, ElementConfig, PlayerDesign } from "@/types/top8/Design";

// How a design lays a team's players out: side by side, wrapping like text,
// or one to a line. It is `memberPerLine` on the design's flowing
// `teamMembers` elements; the Design tab's Teams card reads and writes it
// through these, for every slot at once. Nothing is mutated.

export type TeamLayout = "flow" | "lines";

const visit = (
  elements: ElementConfig[] | undefined,
  found: (perLine: boolean) => void,
): void => {
  for (const element of elements ?? []) {
    if (element.type === "teamMembers" && element.flow) {
      found(!!element.memberPerLine);
    }
    if ("elements" in element) visit(element.elements, found);
    if ("elementTemplate" in element && element.elementTemplate) {
      visit([element.elementTemplate], found);
    }
  }
};

/** The design's team layout, or `undefined` for a design with no team
 *  whose players flow (nothing to choose). Read off the first one found. */
export const getTeamLayout = (
  design: Pick<Design, "basePlayer" | "players">,
): TeamLayout | undefined => {
  let layout: TeamLayout | undefined;
  const found = (perLine: boolean) => {
    layout ??= perLine ? "lines" : "flow";
  };
  visit(design.basePlayer.elements, found);
  for (const slot of design.players) visit(slot.elements, found);
  return layout;
};

// The same list when nothing in it changed, so an unchanged slot keeps its
// identity.
const withLayout = (
  elements: ElementConfig[],
  perLine: boolean,
): ElementConfig[] => {
  let changed = false;
  const next = elements.map((element) => {
    let result = element;
    if (
      result.type === "teamMembers" &&
      result.flow &&
      !!result.memberPerLine !== perLine
    ) {
      result = { ...result, memberPerLine: perLine };
    }
    if ("elements" in result && result.elements) {
      const children = withLayout(result.elements, perLine);
      if (children !== result.elements) {
        result = { ...result, elements: children } as ElementConfig;
      }
    }
    if ("elementTemplate" in result && result.elementTemplate) {
      const [template] = withLayout([result.elementTemplate], perLine);
      if (template !== result.elementTemplate) {
        result = { ...result, elementTemplate: template } as ElementConfig;
      }
    }
    if (result !== element) changed = true;
    return result;
  });
  return changed ? next : elements;
};

const slotWithLayout = <T extends Partial<PlayerDesign>>(
  slot: T,
  perLine: boolean,
): T => {
  if (!slot.elements) return slot;
  const elements = withLayout(slot.elements, perLine);
  return elements === slot.elements ? slot : { ...slot, elements };
};

/** The design with every team laid out as `layout`: the shared card, each
 *  slot's own, and the cards slots get when the player count grows. */
export const setTeamLayout = (design: Design, layout: TeamLayout): Design => {
  const perLine = layout === "lines";
  const count = design.dynamicPlayerCount;

  return {
    ...design,
    basePlayer: slotWithLayout(design.basePlayer, perLine),
    players: design.players.map((slot) => slotWithLayout(slot, perLine)),
    ...(count?.slotOverrides && {
      dynamicPlayerCount: {
        ...count,
        slotOverrides: count.slotOverrides.map((slot) =>
          slotWithLayout(slot, perLine),
        ),
      },
    }),
  };
};
