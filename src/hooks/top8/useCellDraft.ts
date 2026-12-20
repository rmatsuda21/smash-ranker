import { useCallback, useEffect, useRef, useState } from "react";

const COMMIT_DELAY_MS = 120;

const mounted = new Set<() => void>();

/** Writes what every cell is still holding back, so the store has all that
 *  was typed (before an undo, which must take back the latest edit). */
export const flushCellDrafts = () => mounted.forEach((flush) => flush());

/**
 * A text cell's own copy of its value: typing shows at once and is written
 * to the store a moment later, so the graphic is not redrawn per keystroke.
 * A value that changes from outside (undo, a load, a reorder) replaces the
 * draft; the store echoing back what this cell wrote does not, so letters
 * typed since are kept.
 */
export const useCellDraft = (
  value: string,
  commit: (value: string) => void,
) => {
  const [draft, setDraft] = useState(value);
  const sent = useRef(value);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const commitRef = useRef(commit);
  commitRef.current = commit;

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    pending.current = null;
  }, []);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const next = pending.current;
    pending.current = null;
    sent.current = next;
    commitRef.current(next);
  }, []);

  useEffect(() => {
    if (value === sent.current) return;
    cancel();
    sent.current = value;
    setDraft(value);
  }, [value, cancel]);

  // Whatever is still waiting is written when the cell goes away.
  useEffect(() => {
    mounted.add(flush);
    return () => {
      mounted.delete(flush);
      flush();
    };
  }, [flush]);

  const change = useCallback(
    (next: string) => {
      setDraft(next);
      pending.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, COMMIT_DELAY_MS);
    },
    [flush],
  );

  return { draft, change, flush, cancel };
};
