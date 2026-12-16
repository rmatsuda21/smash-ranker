import { useEffect, useState } from "react";

import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { collectCharacters } from "@/utils/fonts/graphicText";

const read = () =>
  collectCharacters(
    useCanvasStore.getState().design,
    usePlayerStore.getState().players,
    useTournamentStore.getState().info,
  );

/** The characters the ranker's graphic may draw, besides basic Latin. The
 *  component renders again only when there are different ones. */
export const useGraphicCharacters = (): string => {
  const [characters, setCharacters] = useState(read);

  useEffect(() => {
    const update = () => setCharacters(read());
    update();
    const unsubscribers = [
      useCanvasStore.subscribe((state, prev) => {
        if (state.design !== prev.design) update();
      }),
      usePlayerStore.subscribe((state, prev) => {
        if (state.players !== prev.players) update();
      }),
      useTournamentStore.subscribe((state, prev) => {
        if (state.info !== prev.info) update();
      }),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, []);

  return characters;
};
