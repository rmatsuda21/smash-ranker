import type { Design, ElementConfig } from "@/types/top8/Design";
import type { StudioLayer } from "@/types/studio/Studio";

// Pure edits to a design's element lists. Nothing here mutates: an edit
// returns new arrays and objects along the path it changed and shares the
// rest, which is what the undo history relies on.

type Container = Extract<ElementConfig, { elements: ElementConfig[] }>;

export const isContainer = (element: ElementConfig): element is Container =>
  element.type === "group" ||
  element.type === "flexGroup" ||
  element.type === "flexGrid";

// What sits inside an element: a container's elements, or the one element
// a repeating element draws per item: the frame round each of the "other
// characters", what "team players" draws for each player.
const childrenOf = (element: ElementConfig): ElementConfig[] | null => {
  if (isContainer(element)) return element.elements;
  if (
    (element.type === "customAltCharacterImage" ||
      element.type === "teamMembers") &&
    element.elementTemplate
  ) {
    return [element.elementTemplate];
  }
  return null;
};

const withChildren = (
  element: ElementConfig,
  children: ElementConfig[],
): ElementConfig =>
  (isContainer(element)
    ? { ...element, elements: children }
    : { ...element, elementTemplate: children[0] }) as ElementConfig;

/**
 * Which card the card step edits while `slot` is shown: the slot's index
 * when it has a card of its own (`elements` on the slot, which take the
 * place of the shared card's), `null` for the shared card.
 */
export const cardSlotOf = (design: Design, slot: number): number | null =>
  design.players[slot]?.elements ? slot : null;

/** A layer's elements. For the card layer, `cardSlot` picks a slot's own
 *  card; without it, the shared card every other slot draws. */
export const getLayerElements = (
  design: Design,
  layer: StudioLayer,
  cardSlot: number | null = null,
): ElementConfig[] => {
  if (layer === "card") {
    return (
      (cardSlot !== null && design.players[cardSlot]?.elements) ||
      design.basePlayer.elements
    );
  }
  if (layer === "tournament") return design.tournament.elements;
  return design.background.elements;
};

export const setLayerElements = (
  design: Design,
  layer: StudioLayer,
  elements: ElementConfig[],
  cardSlot: number | null = null,
): Design => {
  if (layer === "card") {
    if (cardSlot !== null && design.players[cardSlot]?.elements) {
      return {
        ...design,
        players: design.players.map((slot, index) =>
          index === cardSlot ? { ...slot, elements } : slot,
        ),
      };
    }
    return { ...design, basePlayer: { ...design.basePlayer, elements } };
  }
  if (layer === "tournament") {
    return { ...design, tournament: { ...design.tournament, elements } };
  }
  return { ...design, background: { ...design.background, elements } };
};

const newId = () => `el-${crypto.randomUUID().slice(0, 8)}`;

/** Gives every element of the list, at any depth, an id of its own. Returns
 *  the list itself when they all have one already. */
export const ensureIds = (
  elements: ElementConfig[],
  taken = new Set<string>(),
): ElementConfig[] => {
  let changed = false;
  const next = elements.map((element) => {
    let result = element;
    if (!element.id || taken.has(element.id)) {
      result = { ...result, id: newId() };
    }
    taken.add(result.id as string);
    const kids = childrenOf(result);
    if (kids) {
      const children = ensureIds(kids, taken);
      if (children !== kids) result = withChildren(result, children);
    }
    if (result !== element) changed = true;
    return result;
  });
  return changed ? next : elements;
};

/** A design whose every element can be selected by id. */
export const withElementIds = (design: Design): Design => {
  const card = ensureIds(design.basePlayer.elements);
  const tournament = ensureIds(design.tournament.elements);
  const background = ensureIds(design.background.elements);
  // A slot's own card is a list of its own, with its own ids.
  let slotsChanged = false;
  const players = design.players.map((slot) => {
    if (!slot.elements) return slot;
    const elements = ensureIds(slot.elements);
    if (elements === slot.elements) return slot;
    slotsChanged = true;
    return { ...slot, elements };
  });
  if (
    !slotsChanged &&
    card === design.basePlayer.elements &&
    tournament === design.tournament.elements &&
    background === design.background.elements
  ) {
    return design;
  }
  return {
    ...design,
    basePlayer: { ...design.basePlayer, elements: card },
    players: slotsChanged ? players : design.players,
    tournament: { ...design.tournament, elements: tournament },
    background: { ...design.background, elements: background },
  };
};

export const findElement = (
  elements: ElementConfig[],
  id: string,
): ElementConfig | undefined => {
  for (const element of elements) {
    if (element.id === id) return element;
    const kids = childrenOf(element);
    if (kids) {
      const found = findElement(kids, id);
      if (found) return found;
    }
  }
  return undefined;
};

/** Replaces the element with this id by what `change` returns; `null` takes
 *  it out. Returns the list itself when the id is not in it. */
export const mapElement = (
  elements: ElementConfig[],
  id: string,
  change: (element: ElementConfig) => ElementConfig | null,
): ElementConfig[] => {
  let changed = false;
  const next: ElementConfig[] = [];
  for (const element of elements) {
    if (element.id === id) {
      const result = change(element);
      if (result !== element) changed = true;
      if (result) next.push(result);
      continue;
    }
    const kids = childrenOf(element);
    if (kids) {
      const children = mapElement(kids, id, change);
      if (children !== kids) {
        changed = true;
        next.push(withChildren(element, children));
        continue;
      }
    }
    next.push(element);
  }
  return changed ? next : elements;
};

export const patchElement = (
  elements: ElementConfig[],
  id: string,
  patch: Partial<ElementConfig>,
): ElementConfig[] =>
  mapElement(
    elements,
    id,
    (element) => ({ ...element, ...patch }) as ElementConfig,
  );

/** Moves an element among its siblings: `1` is one step to the front (later
 *  in the list, drawn over more), `-1` one step back. */
export const shiftElement = (
  elements: ElementConfig[],
  id: string,
  direction: 1 | -1,
): ElementConfig[] => {
  const index = elements.findIndex((element) => element.id === id);
  if (index >= 0) {
    const target = index + direction;
    if (target < 0 || target >= elements.length) return elements;
    const next = [...elements];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }
  let changed = false;
  const next = elements.map((element) => {
    if (!isContainer(element)) return element;
    const children = shiftElement(element.elements, id, direction);
    if (children === element.elements) return element;
    changed = true;
    return { ...element, elements: children } as ElementConfig;
  });
  return changed ? next : elements;
};

/** A copy of an element with fresh ids, to add beside the original. */
export const cloneElement = (element: ElementConfig): ElementConfig => {
  const copy = { ...element, id: newId() } as ElementConfig;
  const kids = childrenOf(copy);
  return kids ? withChildren(copy, kids.map(cloneElement)) : copy;
};

export type ElementRow = {
  element: ElementConfig;
  depth: number;
  /** Whether it can move one step to the front or to the back. */
  canRaise: boolean;
  canLower: boolean;
};

/** The elements as a list reads them: front first, children under their
 *  container. */
export const listElements = (
  elements: ElementConfig[],
  depth = 0,
): ElementRow[] => {
  const rows: ElementRow[] = [];
  for (let index = elements.length - 1; index >= 0; index--) {
    const element = elements[index];
    rows.push({
      element,
      depth,
      canRaise: index < elements.length - 1,
      canLower: index > 0,
    });
    const kids = childrenOf(element);
    if (kids) rows.push(...listElements(kids, depth + 1));
  }
  return rows;
};

/** The elements an element sits inside, outermost first; empty for one at
 *  the top of the list, `null` when the id is not in it. */
export const ancestorsOf = (
  elements: ElementConfig[],
  id: string,
): ElementConfig[] | null => {
  for (const element of elements) {
    if (element.id === id) return [];
    const kids = childrenOf(element);
    if (!kids) continue;
    const inside = ancestorsOf(kids, id);
    if (inside) return [element, ...inside];
  }
  return null;
};

/** Every group, row and column of the list, at any depth. */
export const listContainers = (elements: ElementConfig[]): Container[] =>
  elements.flatMap((element) =>
    isContainer(element) ? [element, ...listContainers(element.elements)] : [],
  );

const originOf = (ancestors: ElementConfig[]) =>
  ancestors.reduce(
    (sum, element) => ({
      x: sum.x + element.position.x,
      y: sum.y + element.position.y,
    }),
    { x: 0, y: 0 },
  );

/**
 * Moves an element into a group, row or column, or (`null`) out to the top
 * of the list, where it is drawn in front. It keeps its place on the canvas
 * as far as that can be known: a row or column places its parts itself, so
 * one moved into it starts with no offset. Returns the list itself when the
 * move makes no sense (into itself, into something inside it).
 */
export const moveElement = (
  elements: ElementConfig[],
  id: string,
  containerId: string | null,
): ElementConfig[] => {
  const moving = findElement(elements, id);
  const from = ancestorsOf(elements, id);
  if (!moving || !from) return elements;
  if ((from.at(-1)?.id ?? null) === containerId) return elements;
  // The frame of an "other characters" element belongs to it.
  if (from.some((element) => !isContainer(element))) return elements;

  let position = originOf([...from, moving]);
  if (containerId !== null) {
    const target = findElement(elements, containerId);
    const path = ancestorsOf(elements, containerId);
    if (!target || !path || !isContainer(target)) return elements;
    if (target === moving || path.includes(moving)) return elements;
    const origin = originOf([...path, target]);
    position =
      target.type === "group"
        ? { x: position.x - origin.x, y: position.y - origin.y }
        : { x: 0, y: 0 };
  }

  const placed = { ...moving, position } as ElementConfig;
  const without = mapElement(elements, id, () => null);
  return containerId === null
    ? [...without, placed]
    : mapElement(
        without,
        containerId,
        (target) =>
          ({
            ...target,
            elements: [...(target as Container).elements, placed],
          }) as ElementConfig,
      );
};

/**
 * Moves an element among its siblings, to just in front of `targetId` (drawn
 * over it) or just behind it. Returns the list itself when the two are not
 * siblings or nothing would change.
 */
export const reorderElement = (
  elements: ElementConfig[],
  id: string,
  targetId: string,
  place: "front" | "behind",
): ElementConfig[] => {
  if (id === targetId) return elements;
  const from = elements.findIndex((element) => element.id === id);
  if (from >= 0) {
    if (!elements.some((element) => element.id === targetId)) return elements;
    const moving = elements[from];
    const rest = elements.filter((element) => element.id !== id);
    const target = rest.findIndex((element) => element.id === targetId);
    const to = place === "front" ? target + 1 : target;
    if (to === from) return elements;
    return [...rest.slice(0, to), moving, ...rest.slice(to)];
  }
  let changed = false;
  const next = elements.map((element) => {
    if (!isContainer(element)) return element;
    const children = reorderElement(element.elements, id, targetId, place);
    if (children === element.elements) return element;
    changed = true;
    return { ...element, elements: children } as ElementConfig;
  });
  return changed ? next : elements;
};
