import { useCallback, useEffect, useRef } from "react";

/**
 * Runs at most one write per animation frame. A pointer can report many
 * moves within a frame, and each write to the store re-renders the stage:
 * `schedule` keeps only the latest and runs it with the next frame, `flush`
 * runs what is waiting now (the end of a drag).
 */
export const useFrameCommit = () => {
  const pending = useRef<(() => void) | null>(null);
  const frame = useRef(0);

  const flush = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    const run = pending.current;
    pending.current = null;
    run?.();
  }, []);

  const schedule = useCallback(
    (run: () => void) => {
      pending.current = run;
      if (!frame.current) frame.current = requestAnimationFrame(flush);
    },
    [flush],
  );

  useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    },
    [],
  );

  return { schedule, flush };
};
