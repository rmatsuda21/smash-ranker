import { create } from "zustand";
import isEqual from "lodash/isEqual";
import { createJSONStorage, devtools, persist } from "zustand/middleware";

import { CharacerData, PlayerInfo } from "@/types/top8/Player";
import { hasNoCharacter } from "@/utils/top8/playerCharacters";
import { createSamplePlayers } from "@/utils/top8/samplePlayers";
import { applyRenderStyle } from "@/utils/top8/renderStyle";
import { withTeammateLists } from "@/utils/top8/teamMember";
import { DEFAULT_RENDER_STYLE } from "@/consts/games";
import { RenderStyleId } from "@/types/Game";
import { useHistoryStore, registerHistoryScope } from "@/store/historyStore";
import { editedFieldsKey } from "@/utils/top8/historyMerge";
import {
  safeLocalStorage,
  mergePersisted,
  isRecord,
} from "@/utils/safeStorage";

interface PlayerState {
  players: PlayerInfo[];
  // The art the graphic's full renders use. Every action that changes
  // `players` passes them through `applyRenderStyle`, so characters always
  // carry the style and a costume that exists in it.
  renderStyle: RenderStyleId;
  selectedPlayerIndex: number;
  fetching: boolean;
  error: string;
}

type PlayerAction =
  | { type: "SET_PLAYERS"; payload: PlayerInfo[] }
  | { type: "UPDATE_PLAYER"; payload: { index: number; player: PlayerInfo } }
  // The user's edit to several players at once (the table's reorder and
  // bulk actions): one undo step. `SET_PLAYERS` is for changes that are not
  // the user's.
  | { type: "UPDATE_PLAYERS"; payload: PlayerInfo[] }
  | { type: "SET_RENDER_STYLE"; payload: RenderStyleId }
  | { type: "SET_SELECTED_PLAYER_INDEX"; payload: number }
  | { type: "CLEAR_SELECTED_PLAYER" }
  | { type: "FETCH_PLAYERS" }
  | { type: "FETCH_PLAYERS_SUCCESS"; payload: PlayerInfo[] }
  | { type: "FETCH_PLAYERS_FAIL"; payload: string }
  // Characters that arrived after the players did, by entrant id.
  | {
      type: "FILL_PLAYER_CHARACTERS";
      payload: Record<
        string,
        { player: CharacerData[]; teammates?: CharacerData[][] }
      >;
    }
  | { type: "RESET" };

type CharacterFill = Extract<
  PlayerAction,
  { type: "FILL_PLAYER_CHARACTERS" }
>["payload"];

const fillPlayer = (player: PlayerInfo, fill: CharacterFill): PlayerInfo => {
  const found = fill[player.entrantId];
  if (!found) return player;
  // Only a player still waiting for characters: one the user has given a
  // character in the meantime keeps it.
  const fillMain = hasNoCharacter(player);
  const teammates = player.teammates?.map((teammate, index) => {
    const characters = found.teammates?.[index];
    return characters && hasNoCharacter(teammate)
      ? { ...teammate, characters }
      : teammate;
  });
  const fillTeammates = teammates?.some(
    (teammate, index) => teammate !== player.teammates?.[index],
  );
  if (!fillMain && !fillTeammates) return player;

  return {
    ...player,
    ...(fillMain && { characters: found.player }),
    ...(fillTeammates && { teammates }),
  };
};

const fillCharacters = (
  players: PlayerInfo[],
  fill: CharacterFill,
): PlayerInfo[] => players.map((player) => fillPlayer(player, fill));

// What this store's undo steps keep, before and after, by reference: one
// slot's player for an edit, or every player with the style for a change of
// render style (which can move any character to another costume).
type PlayerStep =
  | { index: number; player: PlayerInfo }
  | { players: PlayerInfo[]; renderStyle: RenderStyleId };

const playerReducer = (
  state: PlayerState,
  action: PlayerAction,
): Partial<PlayerState> => {
  switch (action.type) {
    case "SET_PLAYERS":
      return { players: applyRenderStyle(action.payload, state.renderStyle) };
    case "UPDATE_PLAYERS":
      return { players: applyRenderStyle(action.payload, state.renderStyle) };
    case "UPDATE_PLAYER":
      return {
        players: applyRenderStyle(
          state.players.map((p, i) =>
            i === action.payload.index ? action.payload.player : p,
          ),
          state.renderStyle,
        ),
      };
    case "SET_RENDER_STYLE":
      return {
        renderStyle: action.payload,
        players: applyRenderStyle(state.players, action.payload),
      };
    case "SET_SELECTED_PLAYER_INDEX":
      return { selectedPlayerIndex: action.payload };
    case "CLEAR_SELECTED_PLAYER":
      return { selectedPlayerIndex: -1 };
    case "FETCH_PLAYERS":
      return { fetching: true, error: "" };
    case "FETCH_PLAYERS_SUCCESS":
      return {
        fetching: false,
        players: applyRenderStyle(action.payload, state.renderStyle),
        error: "",
      };
    case "FILL_PLAYER_CHARACTERS":
      return {
        players: applyRenderStyle(
          fillCharacters(state.players, action.payload),
          state.renderStyle,
        ),
      };
    case "FETCH_PLAYERS_FAIL":
      return { fetching: false, error: action.payload };
    case "RESET":
      return initialState;
    default:
      return state;
  }
};

const defaultPlayers = createSamplePlayers(32);

const initialState: PlayerState = {
  players: defaultPlayers,
  renderStyle: DEFAULT_RENDER_STYLE,
  selectedPlayerIndex: -1,
  fetching: false,
  error: "",
};

const hasCharacters = (value: unknown): boolean =>
  isRecord(value) && Array.isArray(value.characters);

// A saved player the canvas can draw: it reads `characters` of every player
// and teammate without checking. `teammate` is how a team's second player
// was saved before teams could be any size.
const isPlayerList = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.every(
    (player) =>
      hasCharacters(player) &&
      (player.teammate === undefined || hasCharacters(player.teammate)) &&
      (player.teammates === undefined ||
        (Array.isArray(player.teammates) &&
          player.teammates.every(hasCharacters))),
  );

const mergeSaved = mergePersisted<PlayerState>({
  guards: { players: isPlayerList },
  transient: ["fetching", "error"],
});

interface PlayerStore extends PlayerState {
  dispatch: (action: PlayerAction) => void;
}

export const usePlayerStore = create<PlayerStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        dispatch: (action: PlayerAction) => {
          const state = get();
          const next = playerReducer(state, action);
          const history = useHistoryStore.getState();

          if (action.type === "UPDATE_PLAYER") {
            const { index } = action.payload;
            const before = state.players[index];
            const after = next.players?.[index];
            if (before && after) {
              // Nothing changed: no step and no re-render.
              if (isEqual(before, after)) return;
              const undoData: PlayerStep = { index, player: before };
              const redoData: PlayerStep = { index, player: after };
              const fields = editedFieldsKey(before, after);
              history.record({
                scope: "player",
                type: action.type,
                mergeKey: fields && `player:${index}:${fields}`,
                undoData,
                redoData,
              });
            }
          } else if (action.type === "UPDATE_PLAYERS") {
            const players = next.players ?? state.players;
            if (isEqual(players, state.players)) return;
            const undoData: PlayerStep = {
              players: state.players,
              renderStyle: state.renderStyle,
            };
            const redoData: PlayerStep = {
              players,
              renderStyle: state.renderStyle,
            };
            history.record({
              scope: "player",
              type: action.type,
              undoData,
              redoData,
            });
          } else if (action.type === "SET_RENDER_STYLE") {
            if (action.payload === state.renderStyle) return;
            const undoData: PlayerStep = {
              players: state.players,
              renderStyle: state.renderStyle,
            };
            const redoData: PlayerStep = {
              players: next.players ?? state.players,
              renderStyle: action.payload,
            };
            history.record({
              scope: "player",
              type: action.type,
              undoData,
              redoData,
            });
          } else if (action.type === "FILL_PLAYER_CHARACTERS") {
            // Characters that arrive on their own are not a step, and must
            // not be lost to one: the players the history keeps get them
            // too, so undoing an edit made while they were on their way
            // does not take them away again.
            history.rebase("player", (data) => {
              const step = data as PlayerStep;
              return "index" in step
                ? { ...step, player: fillPlayer(step.player, action.payload) }
                : {
                    ...step,
                    players: fillCharacters(step.players, action.payload),
                  };
            });
          } else if (
            action.type === "FETCH_PLAYERS_SUCCESS" ||
            action.type === "RESET"
          ) {
            // Other players now: steps that edited the ones before would
            // write them over these.
            history.drop(["player", "tournament"]);
          }

          set(next, false, action);
        },
      }),
      {
        name: "player-store",
        storage: createJSONStorage(() => safeLocalStorage),
        merge: (persisted, current) => {
          const merged = mergeSaved(persisted, current);
          return { ...merged, players: withTeammateLists(merged.players) };
        },
      },
    ),
  ),
);

// Undo and redo put a recorded player, or all of them, back.
registerHistoryScope("player", (data) => {
  const step = data as PlayerStep;
  const state = usePlayerStore.getState();

  if ("index" in step) {
    // The slot may have been filled since by a list that is shorter.
    if (step.index >= state.players.length) return;
    usePlayerStore.setState({
      players: applyRenderStyle(
        state.players.map((player, index) =>
          index === step.index ? step.player : player,
        ),
        state.renderStyle,
      ),
    });
    return;
  }

  usePlayerStore.setState({
    renderStyle: step.renderStyle,
    players: applyRenderStyle(step.players, step.renderStyle),
  });
});
