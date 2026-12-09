import { create } from "zustand";

// The ranker's one undo history. The graphic is drawn from three stores
// (design, players, tournament), and each records its own steps here, so
// Undo takes back whatever was changed last, whichever store holds it.
//
// A step keeps the values from before and after the change, by reference:
// the stores never mutate what they hold, so a step shares everything it did
// not change with the steps around it and costs only what it changed.

export type HistoryScope = "canvas" | "player" | "tournament";

export interface HistoryEntry {
  scope: HistoryScope;
  /** The action that made the step, for debugging. */
  type: string;
  /** Steps with the same key made soon after one another are one step. */
  mergeKey?: string;
  undoData: unknown;
  redoData: unknown;
}

type Applier = (data: unknown, entry: HistoryEntry) => void;

interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
  /** When the newest step was recorded; 0 once it must not be added to. */
  lastRecordAt: number;
}

interface HistoryActions {
  record: (entry: HistoryEntry) => void;
  undo: () => void;
  redo: () => void;
  /** Forgets the steps of some scopes, when what they changed is replaced
   *  by something that is not a step (a tournament load). */
  drop: (scopes: HistoryScope[]) => void;
  /** Rewrites the stored values of a scope, for data that arrives on its
   *  own and has to survive an undo (characters looked up in the
   *  background). */
  rebase: (scope: HistoryScope, update: (data: unknown) => unknown) => void;
  clearHistory: () => void;
}

type HistoryStore = HistoryState & HistoryActions;

const MAX_HISTORY_SIZE = 50;
// Dragged and typed values: changes this close together are one step.
const MERGE_WINDOW_MS = 1000;

const appliers: Partial<Record<HistoryScope, Applier>> = {};

/** How a store puts back a value it recorded. Registered by the store
 *  itself, so this module imports none of them. */
export const registerHistoryScope = (scope: HistoryScope, apply: Applier) => {
  appliers[scope] = apply;
};

export const useHistoryStore = create<HistoryStore>()((set, get) => ({
  past: [],
  future: [],
  lastRecordAt: 0,

  record: (entry) => {
    const { past, lastRecordAt } = get();
    const last = past[past.length - 1];
    const now = Date.now();

    if (
      last &&
      entry.mergeKey !== undefined &&
      last.mergeKey === entry.mergeKey &&
      last.scope === entry.scope &&
      now - lastRecordAt < MERGE_WINDOW_MS
    ) {
      // Still the same drag or word: keep where it started, move its end.
      set({
        past: [...past.slice(0, -1), { ...last, redoData: entry.redoData }],
        future: [],
        lastRecordAt: now,
      });
      return;
    }

    set({
      past: [...past, entry].slice(-MAX_HISTORY_SIZE),
      future: [],
      lastRecordAt: now,
    });
  },

  undo: () => {
    const { past, future } = get();
    const entry = past[past.length - 1];
    if (!entry) return;

    set({
      past: past.slice(0, -1),
      future: [...future, entry],
      lastRecordAt: 0,
    });
    appliers[entry.scope]?.(entry.undoData, entry);
  },

  redo: () => {
    const { past, future } = get();
    const entry = future[future.length - 1];
    if (!entry) return;

    set({
      past: [...past, entry],
      future: future.slice(0, -1),
      lastRecordAt: 0,
    });
    appliers[entry.scope]?.(entry.redoData, entry);
  },

  drop: (scopes) => {
    const { past, future } = get();
    const keep = (entry: HistoryEntry) => !scopes.includes(entry.scope);
    if (past.every(keep) && future.every(keep)) return;
    set({
      past: past.filter(keep),
      future: future.filter(keep),
      lastRecordAt: 0,
    });
  },

  rebase: (scope, update) => {
    const { past, future } = get();
    if (![...past, ...future].some((entry) => entry.scope === scope)) return;
    const apply = (entry: HistoryEntry): HistoryEntry =>
      entry.scope === scope
        ? {
            ...entry,
            undoData: update(entry.undoData),
            redoData: update(entry.redoData),
          }
        : entry;
    set({ past: past.map(apply), future: future.map(apply) });
  },

  clearHistory: () => set({ past: [], future: [], lastRecordAt: 0 }),
}));

/** Every value the history holds, each once: neighbouring steps share most
 *  of what they keep. For looking up what the history still refers to. */
export const getHistoryValues = (): unknown[] => {
  const { past, future } = useHistoryStore.getState();
  const values = new Set<unknown>();
  for (const entry of [...past, ...future]) {
    for (const data of [entry.undoData, entry.redoData]) {
      if (data && typeof data === "object") {
        Object.values(data).forEach((value) => values.add(value));
      } else {
        values.add(data);
      }
    }
  }
  return [...values];
};
