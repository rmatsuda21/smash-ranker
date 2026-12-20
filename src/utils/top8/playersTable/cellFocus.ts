// Cells find each other through the DOM: every field carries the line it is
// on and its column, and the table's root marks where to look.
export const TABLE_ATTR = "data-players-table";

// What a team's name field carries as its `data-member`.
export const TEAM_NAME_MEMBER = "name";

/** The nearest field of a column at or past `row`, going down (1) or up
 *  (-1): not every line has every column (a team's name, its add line). */
const fieldFrom = (
  root: Element,
  row: number,
  direction: -1 | 1,
  col: string,
) => {
  let found: HTMLInputElement | null = null;
  let foundRow = 0;
  root
    .querySelectorAll<HTMLInputElement>(`[data-row][data-col="${col}"]`)
    .forEach((field) => {
      const at = Number(field.dataset.row);
      if ((at - row) * direction < 0) return;
      if (found && (at - foundRow) * direction >= 0) return;
      found = field;
      foundRow = at;
    });
  return found as HTMLInputElement | null;
};

const focusField = (field: HTMLInputElement | null): boolean => {
  if (!field) return false;
  field.focus();
  field.select();
  return true;
};

/** Moves the focus to the same column of the nearest line at or past `row`
 *  in `direction` that has it. False when there is none. */
export const focusCell = (
  from: Element,
  row: number,
  direction: -1 | 1,
  col: string,
): boolean => {
  const root = from.closest(`[${TABLE_ATTR}]`);
  return focusField(root && fieldFrom(root, row, direction, col));
};

/** Moves the focus to a column of one line of a slot (a player's, or the
 *  team's name), once the table has been drawn again (after a reorder). */
export const focusSlotSoon = (
  from: Element,
  slot: number,
  col: string,
  member: number | string = 0,
) => {
  const root = from.closest(`[${TABLE_ATTR}]`);
  if (!root) return;
  requestAnimationFrame(() => {
    root
      .querySelector<HTMLInputElement>(
        `[data-slot="${slot}"][data-member="${member}"][data-col="${col}"]`,
      )
      ?.focus();
  });
};
