// Cells find each other through the DOM: every field carries the line it is
// on and its column, and the table's root marks where to look.
export const TABLE_ATTR = "data-players-table";

const field = (root: Element, row: number, col: string) =>
  root.querySelector<HTMLInputElement>(
    `[data-row="${row}"][data-col="${col}"]`,
  );

/** Moves the focus to the same column of another line. False when there is
 *  no such line. */
export const focusCell = (from: Element, row: number, col: string): boolean => {
  const root = from.closest(`[${TABLE_ATTR}]`);
  const target = root && field(root, row, col);
  if (!target) return false;
  target.focus();
  target.select();
  return true;
};

/** Moves the focus to a column of the line showing a slot's first player,
 *  once the table has been drawn again (after a reorder). */
export const focusSlotSoon = (from: Element, slot: number, col: string) => {
  const root = from.closest(`[${TABLE_ATTR}]`);
  if (!root) return;
  requestAnimationFrame(() => {
    root
      .querySelector<HTMLInputElement>(
        `[data-slot="${slot}"][data-member="0"][data-col="${col}"]`,
      )
      ?.focus();
  });
};
