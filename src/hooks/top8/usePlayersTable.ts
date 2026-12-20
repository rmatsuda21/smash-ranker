import { useCallback, useMemo } from "react";

import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { PlayerInfo, TeammateInfo } from "@/types/top8/Player";
import { getTableRows, movePlayer } from "@/utils/top8/playersTable/rows";
import {
  addMembers,
  getTeamCapacity,
  moveMember,
  patchMember,
  removeMember,
} from "@/utils/top8/teamRoster";

/**
 * The players table's data and edits: a row per player of the design's
 * slots, with a team's name and its add line round its players, written
 * straight to the player store. Edits read the store's
 * current players, so a cell never writes over another cell's change.
 */
export const usePlayersTable = () => {
  const players = usePlayerStore((state) => state.players);
  const selectedSlot = usePlayerStore((state) => state.selectedPlayerIndex);
  const dispatch = usePlayerStore((state) => state.dispatch);
  const count = useCanvasStore((state) => state.design.players.length);

  const basePlayer = useCanvasStore((state) => state.design.basePlayer);
  const slots = useCanvasStore((state) => state.design.players);
  const doubles = useCanvasStore((state) => Boolean(state.design.doubles));

  const rows = useMemo(
    () =>
      getTableRows(players, count, {
        everySlot: doubles,
        capacity: getTeamCapacity({ basePlayer, players: slots, doubles }),
      }),
    [players, count, basePlayer, slots, doubles],
  );

  // One slot rewritten from the store's current copy of it.
  const edit = useCallback(
    (slot: number, change: (player: PlayerInfo) => PlayerInfo) => {
      const player = usePlayerStore.getState().players[slot];
      if (!player) return;
      dispatch({
        type: "UPDATE_PLAYER",
        payload: { index: slot, player: change(player) },
      });
    },
    [dispatch],
  );

  const setTeamName = useCallback(
    (slot: number, teamName: string) =>
      edit(slot, (player) => ({ ...player, teamName: teamName || undefined })),
    [edit],
  );

  const addTeamMembers = useCallback(
    (slot: number, tags: string[]) =>
      edit(slot, (player) => addMembers(player, tags)),
    [edit],
  );

  const removeTeamMember = useCallback(
    (slot: number, member: number) =>
      edit(slot, (player) => removeMember(player, member)),
    [edit],
  );

  const moveTeamMember = useCallback(
    (slot: number, from: number, to: number) =>
      edit(slot, (player) => moveMember(player, from, to)),
    [edit],
  );

  const patch = useCallback(
    (slot: number, member: number, fields: Partial<TeammateInfo>) => {
      edit(slot, (player) => patchMember(player, member, fields));
    },
    [edit],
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
    setTeamName,
    addTeamMembers,
    removeTeamMember,
    moveTeamMember,
  };
};
