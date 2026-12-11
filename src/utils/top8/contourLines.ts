// Contour lines of a height field, as a map draws them: for each level, the
// lines along which the field has that height. Marching squares over a grid,
// with the pieces joined end to end into as few lines as possible. Pure.

import type { Point } from "@/types/top8/Design";

export type ContourLine = {
  points: Point[];
  /** Whether the line comes back to its start (a ring round a summit) or
   *  runs off the edge of the field. */
  closed: boolean;
};

type Segment = { a: string; b: string };

/**
 * The lines of `height` at `level` over a field `width` by `height` in size,
 * sampled every `cell`. Coordinates are rounded to whole units.
 */
export const contourLines = (
  field: (x: number, y: number) => number,
  level: number,
  size: { width: number; height: number },
  cell: number,
): ContourLine[] => {
  const columns = Math.ceil(size.width / cell);
  const rows = Math.ceil(size.height / cell);
  const at: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    at.push([]);
    for (let i = 0; i <= columns; i++) at[j].push(field(i * cell, j * cell));
  }

  // A line crosses a cell from one of its edges to another. Each crossing
  // point belongs to the edge, so neighbouring cells share it by name.
  const where = new Map<string, Point>();
  const cross = (i: number, j: number, across: boolean): string => {
    const key = `${i},${j},${across ? "h" : "v"}`;
    if (!where.has(key)) {
      const from = at[j][i];
      const to = across ? at[j][i + 1] : at[j + 1][i];
      const share = (level - from) / (to - from);
      where.set(key, {
        x: Math.round((i + (across ? share : 0)) * cell),
        y: Math.round((j + (across ? 0 : share)) * cell),
      });
    }
    return key;
  };

  const segments: Segment[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const corners =
        (at[j][i] > level ? 8 : 0) |
        (at[j][i + 1] > level ? 4 : 0) |
        (at[j + 1][i + 1] > level ? 2 : 0) |
        (at[j + 1][i] > level ? 1 : 0);
      if (corners === 0 || corners === 15) continue;
      const top = () => cross(i, j, true);
      const bottom = () => cross(i, j + 1, true);
      const left = () => cross(i, j, false);
      const right = () => cross(i + 1, j, false);
      const add = (a: string, b: string) => segments.push({ a, b });
      switch (corners) {
        case 1:
        case 14:
          add(left(), bottom());
          break;
        case 2:
        case 13:
          add(bottom(), right());
          break;
        case 3:
        case 12:
          add(left(), right());
          break;
        case 4:
        case 11:
          add(top(), right());
          break;
        case 6:
        case 9:
          add(top(), bottom());
          break;
        case 7:
        case 8:
          add(top(), left());
          break;
        case 5:
          add(top(), left());
          add(bottom(), right());
          break;
        case 10:
          add(top(), right());
          add(left(), bottom());
          break;
      }
    }
  }

  // Join the pieces: each crossing point is the end of one piece (where a
  // line leaves the field) or of two.
  const ends = new Map<string, number[]>();
  segments.forEach((segment, index) => {
    for (const key of [segment.a, segment.b]) {
      ends.set(key, [...(ends.get(key) ?? []), index]);
    }
  });
  const used = new Set<number>();
  const walk = (start: number, from: string): string[] => {
    const keys = [from];
    let index: number | undefined = start;
    let key = from;
    while (index !== undefined && !used.has(index)) {
      used.add(index);
      const segment: Segment = segments[index];
      key = segment.a === key ? segment.b : segment.a;
      keys.push(key);
      index = (ends.get(key) ?? []).find((next) => !used.has(next));
    }
    return keys;
  };

  const lines: ContourLine[] = [];
  const toLine = (keys: string[], closed: boolean): ContourLine => ({
    points: (closed ? keys.slice(0, -1) : keys).map(
      (key) => where.get(key) as Point,
    ),
    closed,
  });
  // Lines that run off the field first, from their loose ends; what is left
  // after that is rings.
  for (const [key, indexes] of ends) {
    if (indexes.length === 1 && !used.has(indexes[0])) {
      lines.push(toLine(walk(indexes[0], key), false));
    }
  }
  segments.forEach((segment, index) => {
    if (!used.has(index)) lines.push(toLine(walk(index, segment.a), true));
  });

  return lines.filter((line) => line.points.length >= 3);
};
