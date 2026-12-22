import { useEffect, useRef, useState } from "react";
import cn from "classnames";
import { useLingui } from "@lingui/react/macro";

import { formatOrdinal } from "@/utils/user/ordinal";

import styles from "./RankedTitle.module.scss";

const LETTERS = [..."Ranker"];
const STEP_MS = 460;
const SETTLE_MS = 1100;

// Every letter out of its place, so the scramble always reads as one.
const scramble = (): number[] => {
  const order = LETTERS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    // Sattolo's shuffle: one cycle through every position.
    const j = Math.floor(Math.random() * i);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};

// The word "Ranker", which ranks itself: a click throws its letters out of
// order, each wearing its placement, and they are sorted back one swap at a
// time, first place first. At rest it is the plain word.
export const RankedTitle = ({ className }: { className?: string }) => {
  const { i18n } = useLingui();
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const widthsRef = useRef<number[]>([]);
  // `order[slot]` is the letter standing in that slot; null at rest.
  const [order, setOrder] = useState<number[] | null>(null);

  useEffect(() => {
    if (!order) return;
    const wrong = order.findIndex((letter, slot) => letter !== slot);
    const id = window.setTimeout(
      () => {
        if (wrong === -1) {
          setOrder(null);
          return;
        }
        const next = [...order];
        const from = next.indexOf(wrong);
        [next[wrong], next[from]] = [next[from], next[wrong]];
        setOrder(next);
      },
      wrong === -1 ? SETTLE_MS : STEP_MS,
    );
    return () => window.clearTimeout(id);
  }, [order]);

  const play = () => {
    if (order) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    widthsRef.current = letterRefs.current.map(
      (el) => el?.getBoundingClientRect().width ?? 0,
    );
    setOrder(scramble());
  };

  // How far a letter stands from its own place, in pixels.
  const offsetOf = (letter: number): number => {
    if (!order) return 0;
    const widths = widthsRef.current;
    const slot = order.indexOf(letter);
    let x = 0;
    for (let s = 0; s < slot; s++) x += widths[order[s]];
    let home = 0;
    for (let i = 0; i < letter; i++) home += widths[i];
    return x - home;
  };

  const sorted =
    order !== null && order.every((letter, slot) => letter === slot);

  return (
    <button
      type="button"
      className={cn(styles.word, order && styles.ranking, className)}
      onClick={play}
      aria-label="Ranker"
    >
      {LETTERS.map((char, i) => (
        <span
          key={i}
          ref={(el) => {
            letterRefs.current[i] = el;
          }}
          className={cn(
            styles.letter,
            order && order[i] === i && styles.placed,
            sorted && styles.done,
          )}
          style={
            {
              transform: order ? `translateX(${offsetOf(i)}px)` : undefined,
              "--i": i,
            } as React.CSSProperties
          }
          // The placement is drawn by CSS from this, so the heading's own
          // text is the plain word (what a search engine reads).
          data-rank={formatOrdinal(i + 1, i18n.locale)}
          aria-hidden="true"
        >
          {char}
        </span>
      ))}
    </button>
  );
};
