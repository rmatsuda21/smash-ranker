import type { Rect } from "@/utils/thumbnail/painter";

// A line something was pulled onto: `x` is a vertical line at that x.
export type SnapGuide = { axis: "x" | "y"; at: number };

export type SnapLines = { x: number[]; y: number[] };

// The lines a moved box can be pulled onto: the thumbnail's middle and
// edges, the grid's lines when it is shown, and the edges and middles of
// the other things on the thumbnail.
export const snapLines = (
  width: number,
  height: number,
  others: Rect[],
  grid: SnapLines | null,
): SnapLines => {
  const lines: SnapLines = {
    x: [0, width / 2, width, ...(grid?.x ?? [])],
    y: [0, height / 2, height, ...(grid?.y ?? [])],
  };
  for (const box of others) {
    lines.x.push(box.x, box.x + box.w / 2, box.x + box.w);
    lines.y.push(box.y, box.y + box.h / 2, box.y + box.h);
  }
  return lines;
};

// The nearest pull along one axis: the box's start, middle and end against
// every line, within `reach`.
const pull = (start: number, size: number, lines: number[], reach: number) => {
  let best: { shift: number; at: number } | null = null;
  for (const point of [start, start + size / 2, start + size]) {
    for (const at of lines) {
      const shift = at - point;
      if (
        Math.abs(shift) <= reach &&
        (!best || Math.abs(shift) < Math.abs(best.shift))
      ) {
        best = { shift, at };
      }
    }
  }
  return best;
};

// Moves a box onto the lines it is within `reach` of. Returns how far it
// was moved and the lines it now sits on.
export const snapBox = (
  box: Rect,
  lines: SnapLines,
  reach: number,
): { dx: number; dy: number; guides: SnapGuide[] } => {
  const x = pull(box.x, box.w, lines.x, reach);
  const y = pull(box.y, box.h, lines.y, reach);
  const guides: SnapGuide[] = [];
  if (x) guides.push({ axis: "x", at: x.at });
  if (y) guides.push({ axis: "y", at: y.at });
  return { dx: x?.shift ?? 0, dy: y?.shift ?? 0, guides };
};
