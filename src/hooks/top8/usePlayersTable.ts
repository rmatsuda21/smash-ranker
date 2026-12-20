import { useCallback, useMemo } from "react";

import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { TeammateInfo } from "@/types/top8/Player";
import { getTableRows, movePlayer } from "@/utils/top8/playersTable/rows";
import { patchMember } from "@/utils/top8/teamRoster";

/**
 * The players table's data and edits: a row per player of the design's
 * slots, written straight to the player store. Edits read the store's
 * current players, so a cell never writes over another cell's change.
 */
export const usePlayersTable = () => {
  const players = usePlayerStore((state) => state.players);
  const selectedSlot = usePlayerStore((state) => state.selectedPlayerIndex);
  const dispatch = usePlayerStore((state) => state.dispatch);
  const count = useCanvasStore((state) => state.design.players.length);

  const rows = useMemo(() => getTableRows(players, count), [players, count]);

  const patch = useCallback(
    (slot: number, member: number, fields: Partial<TeammateInfo>) => {
      const player = usePlayerStore.getState().players[slot];
      if (!player) return;
      dispatch({
        type: "UPDATE_PLAYER",
        payload: { index: slot, player: patchMember(player, member, fields) },
      });
    },
    [dispatch],
  );

  const select = useCallback(
    (slot: number) => {
      if (usePlayerStore.getState().selectedPlayerIndex === slot) return;
      dispatch({ type: "SET_SELECTED_PLAYER_INDEX", payload: slot });
    },
    [dispatch],
  );

  const move = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= count) return;
      dispatch({
        type: "UPDATE_PLAYERS",
        payload: movePlayer(usePlayerStore.getState().players, from, to),
      });
      dispatch({ type: "SET_SELECTED_PLAYER_INDEX", payload: to });
    },
    [count, dispatch],
  );

  return {
    players,
    rows,
    count,
    selectedSlot,
    patch,
    select,
    move,
  };
};
