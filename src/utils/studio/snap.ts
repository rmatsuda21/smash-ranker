import type { ElementBox } from "@/types/studio/Studio";

/** A line the dragged box lined up with, in the layer's coordinates. */
export type SnapGuide = {
  /** `x`: a vertical line at this x. `y`: a horizontal line at this y. */
  axis: "x" | "y";
  at: number;
  /** A line of what the layer sits on (its edges, its middle), as opposed
   *  to another element's. */
  frame: boolean;
  /** The other element whose line it is, when it is one's. */
  box?: ElementBox;
  /** Which of that element's lines: its near edge (left or top), its
   *  middle, or its far edge. */
  side?: SnapSide;
};

export type SnapSide = "start" | "middle" | "end";

type Line = { at: number; frame: boolean; box?: ElementBox; side?: SnapSide };

const linesOf = (
  others: ElementBox[],
  size: number,
  start: (box: ElementBox) => number,
  length: (box: ElementBox) => number,
): Line[] => [
  { at: 0, frame: true },
  { at: size / 2, frame: true },
  { at: size, frame: true },
  ...others.flatMap((box) => [
    { at: start(box), frame: false, box, side: "start" as const },
    {
      at: start(box) + length(box) / 2,
      frame: false,
      box,
      side: "middle" as const,
    },
    { at: start(box) + length(box), frame: false, box, side: "end" as const },
  ]),
];

// Moves `start` so the box's near edge, middle or far edge meets the closest
// line within `threshold`, and says which lines it then sits on.
const snapAxis = (
  start: number,
  length: number,
  lines: Line[],
  threshold: number,
): { start: number; lines: Line[] } => {
  const points = [0, length / 2, length];
  let best: number | null = null;
  for (const line of lines) {
    for (const point of points) {
      const shift = line.at - (start + point);
      if (
        Math.abs(shift) <= threshold &&
        (best === null || Math.abs(shift) < Math.abs(best))
      ) {
        best = shift;
      }
    }
  }
  if (best === null) return { start, lines: [] };

  const snapped = start + best;
  const met = lines.filter((line) =>
    points.some((point) => Math.abs(line.at - (snapped + point)) < 0.5),
  );
  // A frame line and an element's line at the same place are one guide.
  const seen = new Map<number, Line>();
  for (const line of met) {
    const key = Math.round(line.at * 2) / 2;
    const known = seen.get(key);
    if (!known || (line.frame && !known.frame)) seen.set(key, line);
  }
  return { start: snapped, lines: [...seen.values()] };
};

/**
 * Where a dragged box comes to rest: pulled onto the edges and middles of
 * what it sits on and of the other boxes when it is within `threshold` of
 * one, each axis on its own.
 */
export const snapBox = (
  box: ElementBox,
  others: ElementBox[],
  bounds: { width: number; height: number },
  threshold: number,
): { x: number; y: number; guides: SnapGuide[] } => {
  const x = snapAxis(
    box.x,
    box.width,
    linesOf(
      others,
      bounds.width,
      (other) => other.x,
      (other) => other.width,
    ),
    threshold,
  );
  const y = snapAxis(
    box.y,
    box.height,
    linesOf(
      others,
      bounds.height,
      (other) => other.y,
      (other) => other.height,
    ),
    threshold,
  );
  return {
    x: x.start,
    y: y.start,
    guides: [
      ...x.lines.map((line) => ({ axis: "x" as const, ...line })),
      ...y.lines.map((line) => ({ axis: "y" as const, ...line })),
    ],
  };
};

// Pulls the edges of a span that moved onto the closest line within
// `threshold`, each edge on its own, leaving an edge that stayed put alone.
const snapEdgesAxis = (
  from: { start: number; length: number },
  to: { start: number; length: number },
  lines: Line[],
  threshold: number,
): { start: number; length: number; lines: Line[] } => {
  let start = to.start;
  let end = to.start + to.length;
  const met: Line[] = [];
  const pull = (edge: number): number => {
    let best: Line | null = null;
    for (const line of lines) {
      const distance = Math.abs(line.at - edge);
      if (
        distance <= threshold &&
        (best === null || distance < Math.abs(best.at - edge))
      ) {
        best = line;
      }
    }
    if (!best) return edge;
    // A frame line wins over an element's line at the same place.
    const same = lines.find((line) => line.at === best.at && line.frame);
    met.push(same ?? best);
    return best.at;
  };

  const startMoved = Math.abs(to.start - from.start) > 0.01;
  const endMoved =
    Math.abs(to.start + to.length - (from.start + from.length)) > 0.01;
  if (startMoved) start = pull(start);
  if (endMoved) end = pull(end);
  // Never snapped inside out or down to nothing.
  if (end - start < 1) return { ...to, lines: [] };
  return { start, length: end - start, lines: met };
};

/**
 * Where a box being resized comes to rest: each edge that the resize moved is
 * pulled onto the edges and middles of what the box sits on and of the other
 * boxes, as `snapBox` does for a box being moved. `from` is the box before
 * the resize, which says which edges are moving.
 */
export const snapResize = (
  from: ElementBox,
  to: ElementBox,
  others: ElementBox[],
  bounds: { width: number; height: number },
  threshold: number,
): { box: ElementBox; guides: SnapGuide[] } => {
  const x = snapEdgesAxis(
    { start: from.x, length: from.width },
    { start: to.x, length: to.width },
    linesOf(
      others,
      bounds.width,
      (other) => other.x,
      (other) => other.width,
    ),
    threshold,
  );
  const y = snapEdgesAxis(
    { start: from.y, length: from.height },
    { start: to.y, length: to.height },
    linesOf(
      others,
      bounds.height,
      (other) => other.y,
      (other) => other.height,
    ),
    threshold,
  );
  return {
    box: { x: x.start, y: y.start, width: x.length, height: y.length },
    guides: [
      ...x.lines.map((line) => ({ axis: "x" as const, ...line })),
      ...y.lines.map((line) => ({ axis: "y" as const, ...line })),
    ],
  };
};
