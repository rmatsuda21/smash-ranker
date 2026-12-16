import { create } from "zustand";
import isEqual from "lodash/isEqual";
import { createJSONStorage, devtools, persist } from "zustand/middleware";

import { TournamentInfo } from "@/types/top8/Tournament";
import { GameId } from "@/types/Game";
import { DEFAULT_GAME } from "@/consts/games";
import { SAMPLE_TOURNAMENT } from "@/utils/top8/sampleTournament";
import { safeLocalStorage, mergePersisted } from "@/utils/safeStorage";
import { useHistoryStore, registerHistoryScope } from "@/store/historyStore";
import { editedFieldsKey } from "@/utils/top8/historyMerge";

interface TournamentState {
  info: TournamentInfo;
  // Which game's characters the pickers list.
  game: GameId;
  selectedElementIndex: number;
}

type TournamentAction =
  | { type: "SET_TOURNAMENT_INFO"; payload: TournamentInfo }
  | { type: "SET_SELECTED_ELEMENT_INDEX"; payload: number }
  | { type: "CLEAR_SELECTED_ELEMENT" }
  | { type: "SET_GAME"; payload: GameId }
  | { type: "RESET" };

const tournamentReducer = (
  state: TournamentState,
  action: TournamentAction,
): Partial<TournamentState> => {
  switch (action.type) {
    case "SET_TOURNAMENT_INFO":
      return {
        info: {
          ...state.info,
          ...action.payload,
          ...(action.payload.url !== undefined && {
            url: action.payload.url.replace(/^(https?:\/\/)?(www\.)/i, ""),
          }),
        },
      };
    case "SET_SELECTED_ELEMENT_INDEX":
      return { selectedElementIndex: action.payload };
    case "CLEAR_SELECTED_ELEMENT":
      return { selectedElementIndex: -1 };
    case "SET_GAME":
      return { game: action.payload };
    case "RESET":
      return initialState;
    default:
      return state;
  }
};

const initialState: TournamentState = {
  info: SAMPLE_TOURNAMENT,
  game: DEFAULT_GAME,
  selectedElementIndex: -1,
};

interface TournamentStore extends TournamentState {
  /** A change to the tournament's details is an undo step. `skipHistory`
   *  is for one that is not the user's edit (a tournament being loaded). */
  dispatch: (action: TournamentAction, skipHistory?: boolean) => void;
}

export const useTournamentStore = create<TournamentStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        dispatch: (action: TournamentAction, skipHistory = false) => {
          const state = get();
          const next = tournamentReducer(state, action);

          if (next.info && next.info !== state.info) {
            // Nothing changed: no step and no re-render.
            if (action.type !== "RESET" && isEqual(next.info, state.info)) {
              return;
            }
            if (!skipHistory && action.type !== "RESET") {
              const fields = editedFieldsKey(state.info, next.info);
              useHistoryStore.getState().record({
                scope: "tournament",
                type: action.type,
                mergeKey: fields && `tournament:${fields}`,
                undoData: { info: state.info },
                redoData: { info: next.info },
              });
            }
          }

          set(next, false, action);
        },
      }),
      {
        name: "tournament-store",
        storage: createJSONStorage(() => safeLocalStorage),
        merge: mergePersisted<TournamentState>({
          transient: ["selectedElementIndex"],
        }),
      },
    ),
  ),
);

// Undo and redo put the recorded tournament details back.
registerHistoryScope("tournament", (data) => {
  useTournamentStore.setState({
    info: (data as { info: TournamentInfo }).info,
  });
});
