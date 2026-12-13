import isEqual from "lodash/isEqual";

type Fields = Record<string, unknown>;

const isTyped = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  typeof value === "string" ||
  typeof value === "number";

const isRecord = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Two lists of records of the same length: one whose entries were edited,
// not added, removed or moved.
const isRecordList = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) &&
  Array.isArray(b) &&
  a.length === b.length &&
  a.every(isRecord) &&
  b.every(isRecord);

/**
 * Names the fields two versions of a record differ in, when all of them are
 * text or numbers: the key under which edits to a form are one undo step,
 * so a name typed letter by letter is undone as a whole, while typing into
 * another field starts a new step. Undefined when something else changed (a
 * list of characters, a record added or removed): that is a step of its
 * own. Looks one record deep (`location.city`), and into the records of a
 * list that kept its length (`teammates[1].gamerTag`).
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
    } else if (nested && isRecordList(a[key], b[key])) {
      const before = a[key] as Fields[];
      const after = b[key] as Fields[];
      for (let i = 0; i < before.length; i++) {
        if (isEqual(before[i], after[i])) continue;
        const inner = editedFieldsKey(before[i], after[i], false);
        if (inner === undefined) return undefined;
        keys.push(`${key}[${i}].(${inner})`);
      }
    } else {
      return undefined;
    }
  }

  return keys.length > 0 ? keys.sort().join(",") : undefined;
};
