import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import { Stage } from "konva/lib/Stage";

import { ElementConfig, Design, PlayerDesign } from "@/types/top8/Design";
import type { GradientColorStop } from "@/types/top8/Gradient";
import { kagaribiDesign } from "@/designs/kagaribi";
import {
  useHistoryStore,
  HistoryActionType,
  HistoryEntry,
} from "@/store/historyStore";
import { useFontStore } from "@/store/fontStore";
import { loadFamily } from "@/utils/fonts/fontLoader";
import { collectDesignFontWeights } from "@/utils/fonts/designWeights";
import { resizePlayerSlots } from "@/utils/top8/playerCount";
import { safeLocalStorage } from "@/utils/safeStorage";
import { clampCharacterScale } from "@/consts/top8/characterScale";
import { withEditableGradients } from "@/utils/top8/editableGradients";
import {
  getTextColor,
  setTextColor,
  type TextColorTarget,
} from "@/utils/top8/textColor";

const DEFAULT_FONT = "Dela Gothic One";

interface CanvasState {
  design: Design;
  font: string;
  stageRef: Stage | null;
  editable: boolean;
}

export type CanvasAction =
  | { type: "SET_DESIGN"; payload: Design }
  | { type: "SET_STAGE_REF"; payload: Stage | null }
  | { type: "ADD_TOURNAMENT_ELEMENT"; payload: ElementConfig }
  | {
      type: "EDIT_TOURNAMENT_ELEMENT";
      payload: { index: number; element: ElementConfig };
    }
  | {
      type: "UPDATE_PLAYER_CONFIG";
      payload: { index: number; config: Partial<PlayerDesign> };
    }
  | { type: "UPDATE_BASE_PLAYER_CONFIG"; payload: Partial<PlayerDesign> }
  | {
      type: "UPDATE_BASE_ELEMENT_CONFIG";
      payload: { index: number; element: ElementConfig };
    }
  | { type: "SET_EDITABLE"; payload: boolean }
  | { type: "CLEAR_BACKGROUND_IMG" }
  | { type: "SET_BACKGROUND_IMG"; payload: string }
  | { type: "SET_BACKGROUND_IMAGE_DARKNESS"; payload: number }
  /** Every player's render size, as a multiple of the design's own. */
  | { type: "SET_CHARACTER_SCALE"; payload: number }
  /** Cut character art at its card's edges. */
  | { type: "SET_CONTAIN_CHARACTERS"; payload: boolean }
  | {
      type: "UPDATE_COLOR_PALETTE";
      payload: { id: string; value: { color: string; name: string } };
    }
  /** New stops for one of the design's editable gradients. `step` marks a
   *  change that is an undo step of its own (a stop added or removed) and
   *  not more of the drag before it. */
  | {
      type: "UPDATE_GRADIENT";
      payload: { id: string; colorStops: GradientColorStop[]; step?: boolean };
    }
  /** A text's own colour, or `null` to hand it back to the design's. */
  | {
      type: "SET_TEXT_COLOR";
      payload: { target: TextColorTarget; color: string | null };
    }
  | {
      type: "UPDATE_TEXT_CONTENT";
      payload: { id: string; value: { text: string; name: string } };
    }
  | { type: "SET_FONT"; payload: string }
  /** Only for designs with `dynamicPlayerCount`; clamped to its range. */
  | { type: "SET_PLAYER_COUNT"; payload: number };

const HISTORY_ACTION_TYPES: Set<string> = new Set([
  "SET_BACKGROUND_IMG",
  "CLEAR_BACKGROUND_IMG",
  "SET_BACKGROUND_IMAGE_DARKNESS",
  "SET_CHARACTER_SCALE",
  "SET_CONTAIN_CHARACTERS",
  "UPDATE_COLOR_PALETTE",
  "UPDATE_GRADIENT",
  "SET_TEXT_COLOR",
  "SET_FONT",
  "SET_PLAYER_COUNT",
]);

// Dragged values: changes within this long of each other are one undo step.
const MERGED_HISTORY_ACTION_TYPES: Set<string> = new Set([
  "SET_CHARACTER_SCALE",
  "UPDATE_GRADIENT",
]);
const HISTORY_MERGE_MS = 1000;

const HISTORY_CLEARING_ACTIONS: Set<string> = new Set(["SET_DESIGN"]);

const initialState: CanvasState = {
  design: kagaribiDesign,
  font: DEFAULT_FONT,
  stageRef: null,
  editable: false,
};

/** The design with new stops for one of its editable gradients; a gradient
 *  the design does not have is left alone. */
const setGradientStops = (
  design: Design,
  id: string,
  colorStops: GradientColorStop[],
): Design => {
  const gradient = design.gradientPalette?.[id];
  if (!gradient) return design;
  return {
    ...design,
    gradientPalette: {
      ...design.gradientPalette,
      [id]: { ...gradient, colorStops },
    },
  };
};

function captureUndoData(state: CanvasState, action: CanvasAction): unknown {
  switch (action.type) {
    case "SET_BACKGROUND_IMG":
    case "CLEAR_BACKGROUND_IMG":
      return state.design.bgAssetId;
    case "SET_BACKGROUND_IMAGE_DARKNESS":
      return state.design.bgImageDarkness;
    case "SET_CHARACTER_SCALE":
      return state.design.characterScale ?? 1;
    case "SET_CONTAIN_CHARACTERS":
      return !!state.design.containCharacters;
    case "UPDATE_COLOR_PALETTE":
      return {
        id: action.payload.id,
        value: state.design.colorPalette?.[action.payload.id],
      };
    case "UPDATE_GRADIENT":
      return {
        id: action.payload.id,
        colorStops:
          state.design.gradientPalette?.[action.payload.id]?.colorStops,
      };
    case "SET_TEXT_COLOR":
      return {
        target: action.payload.target,
        color: getTextColor(state.design, action.payload.target) ?? null,
      };
    case "SET_FONT":
      return state.font;
    case "SET_PLAYER_COUNT":
      return state.design.players.length;
    default:
      return null;
  }
}

function captureRedoData(state: CanvasState, action: CanvasAction): unknown {
  switch (action.type) {
    case "CLEAR_BACKGROUND_IMG":
      return undefined;
    case "SET_BACKGROUND_IMG":
    case "SET_BACKGROUND_IMAGE_DARKNESS":
    case "SET_CHARACTER_SCALE":
    case "SET_CONTAIN_CHARACTERS":
    case "UPDATE_GRADIENT":
    case "SET_TEXT_COLOR":
      return action.payload;
    case "UPDATE_COLOR_PALETTE":
      return {
        id: action.payload.id,
        value: {
          ...state.design.colorPalette?.[action.payload.id],
          ...action.payload.value,
        },
      };
    case "SET_FONT":
    case "SET_PLAYER_COUNT":
      return action.payload;
    default:
      return null;
  }
}

const canvasReducer = (
  state: CanvasState,
  action: CanvasAction,
): Partial<CanvasState> => {
  switch (action.type) {
    case "SET_DESIGN":
      return { design: withEditableGradients(action.payload) };
    case "SET_STAGE_REF":
      return { stageRef: action.payload };
    case "ADD_TOURNAMENT_ELEMENT":
      return {
        design: {
          ...state.design,
          tournament: {
            ...state.design.tournament,
            elements: [
              ...(state.design.tournament?.elements ?? []),
              action.payload,
            ],
          },
        },
      };
    case "EDIT_TOURNAMENT_ELEMENT":
      return {
        design: {
          ...state.design,
          tournament: {
            ...state.design.tournament,
            elements:
              state.design.tournament?.elements?.map((element, index) =>
                index === action.payload.index
                  ? action.payload.element
                  : element,
              ) ?? [],
          },
        },
      };
    case "UPDATE_PLAYER_CONFIG":
      return {
        design: {
          ...state.design,
          players: state.design.players.map((player, index) =>
            index === action.payload.index ? action.payload.config : player,
          ),
        },
      };
    case "UPDATE_BASE_PLAYER_CONFIG":
      return {
        design: {
          ...state.design,
          basePlayer: { ...state.design.basePlayer, ...action.payload },
        },
      };
    case "UPDATE_BASE_ELEMENT_CONFIG":
      return {
        design: {
          ...state.design,
          basePlayer: {
            ...state.design.basePlayer,
            elements: state.design.basePlayer.elements.map((element, index) =>
              index === action.payload.index ? action.payload.element : element,
            ),
          },
        },
      };
    case "SET_EDITABLE":
      return { editable: action.payload };
    case "CLEAR_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: undefined,
        },
      };
    case "SET_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: action.payload,
        },
      };
    case "SET_BACKGROUND_IMAGE_DARKNESS":
      return {
        design: {
          ...state.design,
          bgImageDarkness: Math.max(0, Math.min(1, action.payload)),
        },
      };
    case "SET_CHARACTER_SCALE":
      return {
        design: {
          ...state.design,
          characterScale: clampCharacterScale(action.payload),
        },
      };
    case "SET_CONTAIN_CHARACTERS":
      return {
        design: { ...state.design, containCharacters: action.payload },
      };
    case "UPDATE_COLOR_PALETTE":
      return {
        design: {
          ...state.design,
          colorPalette: {
            ...state.design.colorPalette,
            [action.payload.id]: {
              ...state.design.colorPalette?.[action.payload.id],
              ...action.payload.value,
            },
          },
        },
      };
    case "UPDATE_GRADIENT":
      return {
        design: setGradientStops(
          state.design,
          action.payload.id,
          action.payload.colorStops,
        ),
      };
    case "SET_TEXT_COLOR":
      return {
        design: setTextColor(
          state.design,
          action.payload.target,
          action.payload.color,
        ),
      };
    case "UPDATE_TEXT_CONTENT":
      return {
        design: {
          ...state.design,
          textPalette: {
            ...state.design.textPalette,
            // Spread over the entry: it may hold the text's own colour.
            [action.payload.id]: {
              ...state.design.textPalette?.[action.payload.id],
              ...action.payload.value,
            },
          },
        },
      };
    case "SET_FONT":
      return { font: action.payload };
    case "SET_PLAYER_COUNT":
      return { design: resizePlayerSlots(state.design, action.payload) };
    default:
      return state;
  }
};

interface CanvasStore extends CanvasState {
  dispatch: (action: CanvasAction, skipHistory?: boolean) => void;
  undo: () => void;
  redo: () => void;
}

function applyHistoryEntry(
  state: CanvasState,
  entry: HistoryEntry,
  isUndo: boolean,
): Partial<CanvasState> {
  const data = isUndo ? entry.undoData : entry.redoData;

  switch (entry.type) {
    case "SET_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: data as string | undefined,
        },
      };

    case "CLEAR_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: data as string | undefined,
        },
      };

    case "SET_BACKGROUND_IMAGE_DARKNESS":
      return {
        design: {
          ...state.design,
          bgImageDarkness: Math.max(0, Math.min(1, data as number)),
        },
      };

    case "SET_CHARACTER_SCALE":
      return {
        design: {
          ...state.design,
          characterScale: clampCharacterScale(data as number),
        },
      };

    case "SET_CONTAIN_CHARACTERS":
      return {
        design: { ...state.design, containCharacters: data as boolean },
      };

    case "UPDATE_COLOR_PALETTE": {
      const colorData = data as {
        id: string;
        value?: { color: string; name: string };
      };
      const newPalette = { ...state.design.colorPalette };
      if (colorData.value) {
        newPalette[colorData.id] = colorData.value;
      } else {
        delete newPalette[colorData.id];
      }
      return {
        design: {
          ...state.design,
          colorPalette: newPalette,
        },
      };
    }

    case "UPDATE_GRADIENT": {
      const { id, colorStops } = data as {
        id: string;
        colorStops?: GradientColorStop[];
      };
      return {
        design: colorStops
          ? setGradientStops(state.design, id, colorStops)
          : state.design,
      };
    }

    case "SET_TEXT_COLOR": {
      const { target, color } = data as {
        target: TextColorTarget;
        color: string | null;
      };
      return { design: setTextColor(state.design, target, color) };
    }

    case "SET_FONT": {
      const fontFamily = data as string;
      const fontStore = useFontStore.getState();
      fontStore.dispatch({ type: "SET_SELECTED_FONT", payload: fontFamily });
      loadFamily(fontFamily, collectDesignFontWeights(state.design)).catch(
        () => {
          /* failure handled by the Canvas's own load gate */
        },
      );
      return { font: fontFamily };
    }

    case "SET_PLAYER_COUNT":
      return { design: resizePlayerSlots(state.design, data as number) };

    default:
      return state;
  }
}

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        dispatch: (action: CanvasAction, skipHistory = false) => {
          const state = get();

          if (HISTORY_CLEARING_ACTIONS.has(action.type)) {
            useHistoryStore.getState().clearHistory();
          } else if (!skipHistory && HISTORY_ACTION_TYPES.has(action.type)) {
            const undoData = captureUndoData(state, action);
            const redoData = captureRedoData(state, action);
            const { past } = useHistoryStore.getState();
            const last = past[past.length - 1];

            if (
              MERGED_HISTORY_ACTION_TYPES.has(action.type) &&
              !(action.type === "UPDATE_GRADIENT" && action.payload.step) &&
              last?.type === action.type &&
              Date.now() - last.timestamp < HISTORY_MERGE_MS
            ) {
              // Still the same drag: keep where it started, move its end.
              useHistoryStore.setState({
                past: [
                  ...past.slice(0, -1),
                  { ...last, redoData, timestamp: Date.now() },
                ],
                future: [],
              });
            } else {
              useHistoryStore.getState().pushAction({
                type: action.type as HistoryActionType,
                undoData,
                redoData,
              });
            }
          }

          set((state) => canvasReducer(state, action), false, action);
        },

        undo: () => {
          const entry = useHistoryStore.getState().undo();
          if (entry) {
            set(
              (state) => applyHistoryEntry(state, entry, true),
              false,
              "UNDO",
            );
          }
        },

        redo: () => {
          const entry = useHistoryStore.getState().redo();
          if (entry) {
            set(
              (state) => applyHistoryEntry(state, entry, false),
              false,
              "REDO",
            );
          }
        },
      }),
      {
        name: "canvas-store",
        version: 4,
        storage: createJSONStorage(() => safeLocalStorage),
        partialize: (state) => ({
          design: state.design,
          font: state.font,
        }),
        migrate: (persisted, version) => {
          if (version < 2) {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          if (!persisted || typeof persisted !== "object") {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          const persistedAny = persisted as {
            design?: unknown;
            font?: unknown;
          };
          const design: any = persistedAny.design ?? {};

          if (
            !design?.canvasSize?.width ||
            !design?.canvasSize?.height ||
            typeof design?.canvasDisplayScale !== "number"
          ) {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          // v2 → v3: force every returning user to the Kagaribi default font.
          // Existing font preferences lived in a cookie; this overwrite is
          // intentional so users currently seeing the default Kagaribi canvas
          // (rendered with the wrong font due to the original bug) get its
          // intended font on next load.
          const font =
            version < 3 || typeof persistedAny.font !== "string"
              ? DEFAULT_FONT
              : (persistedAny.font as string);

          // v3 → v4: the card fade of a design kept from before it could be
          // edited becomes an editable gradient.
          return { design: withEditableGradients(design as Design), font };
        },
        onRehydrateStorage: () => (state) => {
          if (state?.font) {
            useFontStore.setState({ selectedFont: state.font });
          }
        },
      },
    ),
  ),
);
