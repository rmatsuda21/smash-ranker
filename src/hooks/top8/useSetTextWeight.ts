import { useCallback, useRef } from "react";

import { useCanvasStore } from "@/store/canvasStore";
import { useFontStore } from "@/store/fontStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { loadFamily } from "@/utils/fonts/fontLoader";
import { collectCharacters } from "@/utils/fonts/graphicText";
import type { TextTarget } from "@/utils/top8/textColor";

/**
 * Gives a text a weight of its own, or with `null` the design's back, once
 * the font has loaded in that weight: drawn before, the text would show in a
 * fallback font for a moment. Of several picks in a row the last one counts.
 */
export const useSetTextWeight = (target: TextTarget) => {
  const lastPick = useRef(0);
  const targetRef = useRef(target);
  targetRef.current = target;

  return useCallback((weight: number | null) => {
    const pick = ++lastPick.current;
    const payload = { target: targetRef.current, weight };
    const apply = () => {
      if (pick !== lastPick.current) return;
      useCanvasStore.getState().dispatch({ type: "SET_TEXT_WEIGHT", payload });
    };

    // The design's own weights are always loaded.
    if (weight === null) {
      apply();
      return;
    }
    const characters = collectCharacters(
      useCanvasStore.getState().design,
      usePlayerStore.getState().players,
      useTournamentStore.getState().info,
    );
    // Applied after a failed load too: the canvas falls back by itself.
    loadFamily(useFontStore.getState().selectedFont, [weight], characters).then(
      apply,
      apply,
    );
  }, []);
};
