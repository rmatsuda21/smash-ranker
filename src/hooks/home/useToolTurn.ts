import { useCallback, useEffect, useState } from "react";

const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Which of the home page's tools is on show. Left alone it moves to the next
// one every `turnMs`; pointing at a tool holds it there until `release`.
export const useToolTurn = (
  count: number,
  turnMs: number,
  paused = false,
  initial = 0,
) => {
  const [active, setActive] = useState(initial);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || paused || prefersStill()) return;
    const id = window.setTimeout(
      () => setActive((current) => (current + 1) % count),
      turnMs,
    );
    return () => window.clearTimeout(id);
  }, [held, paused, active, count, turnMs]);

  const point = useCallback((index: number) => {
    setHeld(true);
    setActive(index);
  }, []);
  const hold = useCallback(() => setHeld(true), []);
  const release = useCallback(() => setHeld(false), []);

  return { active, turning: !held && !paused, point, hold, release };
};
