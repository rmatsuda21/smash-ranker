import isEqual from "lodash/isEqual";

type Fields = Record<string, unknown>;

const isTyped = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  typeof value === "string" ||
  typeof value === "number";

const isRecord = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Names the fields two versions of a record differ in, when all of them are
 * text or numbers: the key under which edits to a form are one undo step,
 * so a name typed letter by letter is undone as a whole, while typing into
 * another field starts a new step. Undefined when something else changed (a
 * list of characters, a record added or removed): that is a step of its
 * own. Looks one record deep (`location.city`, `teammate.gamerTag`).
 */
export const editedFieldsKey = (
  before: object,
  after: object,
  nested = true,
): string | undefined => {
  const a = before as Fields;
  const b = after as Fields;
  const keys: string[] = [];

  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (isEqual(a[key], b[key])) continue;

    if (isTyped(a[key]) && isTyped(b[key])) {
      keys.push(key);
    } else if (nested && isRecord(a[key]) && isRecord(b[key])) {
      const inner = editedFieldsKey(a[key], b[key], false);
      if (inner === undefined) return undefined;
      keys.push(`${key}.(${inner})`);
    } else {
      return undefined;
    }
  }

  return keys.length > 0 ? keys.sort().join(",") : undefined;
};
