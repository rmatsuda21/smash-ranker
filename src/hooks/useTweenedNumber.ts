import { useEffect, useRef, useState } from "react";

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A number that eases to `target` from wherever it is now, so a figure that
// grows while its data loads keeps climbing and never starts over. Returns
// `target` straight away when the user prefers reduced motion.
export const useTweenedNumber = (target: number, durationMs = 700): number => {
  const [value, setValue] = useState(() =>
    prefersReducedMotion() ? target : 0,
  );
  const shownRef = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const from = shownRef.current;
    if (from === target) return;

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / durationMs);
      const next = from + (target - from) * (1 - Math.pow(1 - progress, 3));
      shownRef.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return prefersReducedMotion() ? target : value;
};
