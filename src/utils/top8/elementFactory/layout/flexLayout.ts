/**
 * Flexbox-style layout for `flexGroup` elements. Pure functions: element
 * configs in, positioned element configs out.
 */
import { getCharacters } from "@/utils/top8/playerCharacters";
import { getMemberContext, getTeamSize } from "@/utils/top8/teamMember";
import type {
  ElementConfig,
  FlexAlign,
  FlexGroupElementConfig,
  FlexJustify,
  TeamMembersElementConfig,
} from "@/types/top8/Design";
import type { ElementFactoryContext } from "@/types/top8/ElementFactory";
import { evaluateElementCondition } from "@/utils/top8/evaluateElementCondition";

import { getElementCrossSize, getElementMainSize } from "./measureElement";

const FLEX_EPSILON = 0.01;

interface FlexChildInfo {
  element: ElementConfig;
  originalIndex: number;
  mainSize: number;
  crossSize: number;
  isFlexible: boolean;
  flexGrow: boolean;
  flexShrink: boolean;
}

/**
 * In a wrapping row, an `inline` character list is replaced by one item per
 * character so each icon takes part in line breaking on its own.
 */
const expandInlineCharacters = (
  elements: ElementConfig[],
  context: ElementFactoryContext,
): ElementConfig[] => {
  if (
    !elements.some((el) => el.type === "customAltCharacterImage" && el.inline)
  ) {
    return elements;
  }

  return elements.flatMap<ElementConfig>((el) => {
    if (el.type !== "customAltCharacterImage" || !el.inline) return [el];
    if (el.hidden || !evaluateElementCondition(el.conditions, context)) {
      return [];
    }

    const characters = context.player ? getCharacters(context.player) : [];
    const count = el.includeMainCharacter
      ? characters.length
      : characters.length - 1;
    const cellWidth = el.elementTemplate?.size?.width ?? 70;
    const cellHeight = el.elementTemplate?.size?.height ?? cellWidth;

    return Array.from({ length: Math.max(0, count) }, (_, characterIndex) => ({
      ...el,
      id: `${el.id ?? "inlineCharacter"}-${characterIndex}`,
      inline: false,
      characterIndex,
      columns: 1,
      size: { width: cellWidth, height: cellHeight },
    }));
  });
};

/**
 * One player of a flowing team as the items of the line: the visible parts
 * of the template, a character list one item per character. They are judged
 * as that player here, since the line knows only the team.
 */
const flowMember = (
  repeater: TeamMembersElementConfig,
  memberIndex: number,
  isLast: boolean,
  context: ElementFactoryContext,
): ElementConfig[] => {
  const template = repeater.elementTemplate;
  const memberContext = getMemberContext(context, memberIndex);
  if (!memberContext || template.type !== "flexGroup") return [];

  const parts = expandInlineCharacters(
    template.elements.filter(
      (part) =>
        !part.hidden &&
        evaluateElementCondition(part.conditions, memberContext),
    ),
    memberContext,
  );

  return parts.map((part, at) => ({
    ...repeater,
    id: `${repeater.id ?? "teamMember"}-${memberIndex}-${at}`,
    memberIndex,
    flow: false,
    elementTemplate: part,
    flex: part.flex,
    spaceAfter:
      !isLast && at === parts.length - 1 ? repeater.memberGap : undefined,
  }));
};

/**
 * A `teamMembers` element is replaced by one item per player of the team,
 * so each member is placed, and breaks onto a new line, on its own; one
 * that flows, by an item per part of each player.
 */
const expandTeamMembers = (
  elements: ElementConfig[],
  context: ElementFactoryContext,
): ElementConfig[] => {
  const isRepeater = (el: ElementConfig) =>
    el.type === "teamMembers" && el.memberIndex === undefined;
  if (!elements.some(isRepeater)) return elements;

  return elements.flatMap<ElementConfig>((el) => {
    if (el.type !== "teamMembers" || el.memberIndex !== undefined) return [el];

    const size = getTeamSize(context.player);
    if (el.flow && el.elementTemplate.type === "flexGroup") {
      return Array.from({ length: size }, (_, memberIndex) =>
        flowMember(el, memberIndex, memberIndex === size - 1, context),
      ).flat();
    }

    return Array.from({ length: size }, (_, memberIndex) => ({
      ...el,
      id: `${el.id ?? "teamMember"}-${memberIndex}`,
      memberIndex,
    }));
  });
};

const collectVisibleChildren = (
  elements: ElementConfig[],
  direction: "row" | "column",
  context: ElementFactoryContext,
): FlexChildInfo[] =>
  elements.reduce<FlexChildInfo[]>((acc, child, i) => {
    if (child.hidden || !evaluateElementCondition(child.conditions, context)) {
      return acc;
    }
    acc.push({
      element: child,
      originalIndex: i,
      mainSize: getElementMainSize(child, direction, context),
      // A team member is as big as the template it is drawn with.
      crossSize: getElementCrossSize(
        child.type === "teamMembers" ? child.elementTemplate : child,
        direction,
      ),
      isFlexible: !!(child.flex?.grow || child.flex?.shrink),
      flexGrow: !!child.flex?.grow,
      flexShrink: !!child.flex?.shrink,
    });
    return acc;
  }, []);

// Which player of a flowing team an item belongs to.
const memberOf = (child: FlexChildInfo | undefined): number | undefined =>
  child?.element.type === "teamMembers" ? child.element.memberIndex : undefined;

/**
 * How wide the player starting at `start` is with all its items on one
 * line (the room kept after it left out), or 0 when no player starts there.
 */
const memberRunSize = (
  children: FlexChildInfo[],
  start: number,
  gap: number,
): number => {
  const member = memberOf(children[start]);
  if (member === undefined || memberOf(children[start - 1]) === member) {
    return 0;
  }

  let size = 0;
  let at = start;
  for (; memberOf(children[at]) === member; at++) {
    size += children[at].mainSize + (at > start ? gap : 0);
  }
  const last = children[at - 1].element;
  return size - (last.type === "teamMembers" ? (last.spaceAfter ?? 0) : 0);
};

const buildFlexLines = (
  children: FlexChildInfo[],
  containerMainSize: number,
  gap: number,
  wrap: boolean,
): FlexChildInfo[][] => {
  if (!wrap || containerMainSize <= 0) {
    return [children];
  }

  const lines: FlexChildInfo[][] = [];
  let currentLine: FlexChildInfo[] = [];
  let currentLineSize = 0;

  children.forEach((child, index) => {
    const sizeWithGap =
      currentLine.length > 0 ? gap + child.mainSize : child.mainSize;
    // A player of a flowing team starts a new line when the rest of this
    // one cannot hold all of them, or always (`memberPerLine`); only a
    // player wider than a whole line is broken up.
    const run = memberRunSize(children, index, gap);
    const keepTogether =
      run > 0 &&
      ((child.element.type === "teamMembers" && child.element.memberPerLine) ||
        (run <= containerMainSize &&
          currentLineSize + gap + run > containerMainSize));

    if (
      currentLine.length > 0 &&
      (keepTogether || currentLineSize + sizeWithGap > containerMainSize)
    ) {
      lines.push(currentLine);
      currentLine = [child];
      currentLineSize = child.mainSize;
    } else {
      currentLine.push(child);
      currentLineSize += sizeWithGap;
    }
  });

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
};

const applyFlexSizing = (
  line: FlexChildInfo[],
  containerMainSize: number,
  gap: number,
): number[] => {
  const sizes = line.map((child) => child.mainSize);
  const totalGaps = gap * (line.length - 1);
  const totalSize = sizes.reduce((sum, s) => sum + s, 0);
  const remainingSpace = containerMainSize - totalSize - totalGaps;

  // Sizes that add up to the container can miss it by a rounding error.
  // Shrinking a text by that sliver would make it refit at a smaller size.
  if (Math.abs(remainingSpace) < FLEX_EPSILON) return sizes;

  if (remainingSpace > 0) {
    // Grow
    const growCount = line.filter((c) => c.flexGrow).length;
    if (growCount > 0) {
      const extra = remainingSpace / growCount;
      line.forEach((child, i) => {
        if (child.flexGrow) sizes[i] += extra;
      });
    }
  } else {
    // Shrink
    const shrinkable = line.reduce(
      (acc, child, i) => (child.flexShrink ? acc + sizes[i] : acc),
      0,
    );
    if (shrinkable > 0) {
      const shrinkAmount = Math.min(-remainingSpace, shrinkable);
      line.forEach((child, i) => {
        if (child.flexShrink) {
          sizes[i] = Math.max(
            0,
            sizes[i] - shrinkAmount * (sizes[i] / shrinkable),
          );
        }
      });
    }
  }

  return sizes;
};

const calculateJustifyOffset = (
  justify: FlexJustify,
  containerSize: number,
  contentSize: number,
  totalGaps: number,
  itemCount: number,
): { offset: number; spaceBetween: number } => {
  const freeSpace = containerSize - contentSize - totalGaps;

  switch (justify) {
    case "center":
      return { offset: freeSpace / 2, spaceBetween: 0 };
    case "end":
      return { offset: freeSpace, spaceBetween: 0 };
    case "space-between":
      return {
        offset: 0,
        spaceBetween:
          itemCount > 1 ? (containerSize - contentSize) / (itemCount - 1) : 0,
      };
    default:
      return { offset: 0, spaceBetween: 0 };
  }
};

const calculateAlignOffset = (
  align: FlexAlign,
  alignmentSize: number,
  childSize: number,
): number => {
  switch (align) {
    case "center":
      return (alignmentSize - childSize) / 2;
    case "end":
      return alignmentSize - childSize;
    default:
      return 0;
  }
};

/**
 * Lays out a `flexGroup`'s visible children: each comes back as a copy with
 * its position resolved and its main-axis size set. A child's own `position`
 * is kept as an offset from where flex puts it.
 */
export const layoutFlexChildren = (
  element: FlexGroupElementConfig,
  context: ElementFactoryContext,
): ElementConfig[] => {
  const {
    direction = "row",
    gap = 0,
    align = "start",
    justify = "start",
    wrap = false,
    wrapDirection = "start",
    stretch = false,
  } = element;

  const isRow = direction === "row";
  const containerMainSize = isRow
    ? (element.size?.width ?? 0)
    : (element.size?.height ?? 0);
  const containerCrossSize = isRow
    ? (element.size?.height ?? 0)
    : (element.size?.width ?? 0);

  const members = expandTeamMembers(element.elements, context);
  const visibleChildren = collectVisibleChildren(
    isRow && wrap ? expandInlineCharacters(members, context) : members,
    direction,
    context,
  );

  if (visibleChildren.length === 0) return [];

  const lines = buildFlexLines(visibleChildren, containerMainSize, gap, wrap);
  const orderedLines = wrapDirection === "end" ? [...lines].reverse() : lines;

  const positionedChildren: ElementConfig[] = [];
  let crossPosition = 0;

  for (const line of orderedLines) {
    const rawSizes = applyFlexSizing(line, containerMainSize, gap);

    // Apply maxWidth/maxHeight constraints to sizes before calculating justify
    const sizes = rawSizes.map((size, i) => {
      const child = line[i];
      if (isRow && child.element.size?.maxWidth !== undefined) {
        return Math.min(size, child.element.size.maxWidth);
      } else if (!isRow && child.element.size?.maxHeight !== undefined) {
        return Math.min(size, child.element.size.maxHeight);
      }
      return size;
    });

    const maxCrossSize = Math.max(...line.map((c) => c.crossSize), 0);
    const alignmentCrossSize =
      !wrap && containerCrossSize > 0 ? containerCrossSize : maxCrossSize;

    const totalGaps = gap * (line.length - 1);
    const totalContentSize = sizes.reduce((sum, s) => sum + s, 0);
    const { offset, spaceBetween } = calculateJustifyOffset(
      justify,
      containerMainSize,
      totalContentSize,
      totalGaps,
      line.length,
    );

    let mainPosition = Math.max(0, offset);

    for (let i = 0; i < line.length; i++) {
      const child = line[i];
      const childMainSize = sizes[i];

      const stretched = stretch && containerCrossSize > 0;
      const alignOffset = stretched
        ? 0
        : calculateAlignOffset(align, alignmentCrossSize, child.crossSize);

      const childOffsetX = child.element.position?.x ?? 0;
      const childOffsetY = child.element.position?.y ?? 0;

      positionedChildren.push({
        ...child.element,
        position: {
          x:
            (isRow ? mainPosition : crossPosition + alignOffset) + childOffsetX,
          y:
            (isRow ? crossPosition + alignOffset : mainPosition) + childOffsetY,
        },
        size: {
          ...child.element.size,
          ...(isRow ? { width: childMainSize } : { height: childMainSize }),
          ...(stretched &&
            (isRow
              ? { height: containerCrossSize }
              : { width: containerCrossSize })),
        },
      });

      mainPosition += childMainSize + (spaceBetween || gap);
    }

    crossPosition += maxCrossSize + gap;
  }

  return positionedChildren;
};

/**
 * Height a wrapping row `flexGroup` takes up once its children are broken
 * into lines: the tallest child of each line, plus the gap between lines.
 * Matches what `layoutFlexChildren` draws.
 */
export const measureWrappedFlexHeight = (
  element: FlexGroupElementConfig,
  context: ElementFactoryContext,
): number => {
  const { gap = 0 } = element;
  const children = collectVisibleChildren(
    expandInlineCharacters(
      expandTeamMembers(element.elements, context),
      context,
    ),
    "row",
    context,
  );
  if (children.length === 0) return 0;

  const lines = buildFlexLines(children, element.size?.width ?? 0, gap, true);
  return lines.reduce(
    (height, line, i) =>
      height + Math.max(...line.map((c) => c.crossSize), 0) + (i > 0 ? gap : 0),
    0,
  );
};
