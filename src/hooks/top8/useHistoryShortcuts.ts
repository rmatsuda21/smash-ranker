import { useEffect } from "react";

import { useHistoryStore } from "@/store/historyStore";

// A text field keeps its own undo.
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

// Something is open over the editor (a dialog, the tour): the graphic
// behind it must not change.
const isCovered = () =>
  document.querySelector("dialog[open]") !== null ||
  document.body.classList.contains("driver-active");

/**
 * Undo and redo from the keyboard on the ranker: Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z
 * and Ctrl+Y.
 */
export const useHistoryShortcuts = () => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      if (isTyping(e.target) || isCovered()) return;

      const key = e.key.toLowerCase();
      const { undo, redo } = useHistoryStore.getState();
      if (key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (key === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
};
