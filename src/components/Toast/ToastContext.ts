import { createContext } from "react";

// "loading" is for something still going on: it shows a spinner and stays
// until it is dismissed.
export type ToastVariant = "error" | "info" | "success" | "loading";

export type ShowToastOptions = {
  variant?: ToastVariant;
  // How long it stays. A loading toast has none unless one is given: take it
  // down with the function `showToast` returns.
  durationMs?: number;
};

export type ToastContextValue = {
  // Returns a function that takes the toast down (harmless once it is gone).
  showToast: (message: string, opts?: ShowToastOptions) => () => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);
