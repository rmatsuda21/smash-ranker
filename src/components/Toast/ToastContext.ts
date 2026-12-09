import { createContext } from "react";

// "loading" is for something still going on: it shows a spinner and stays
// until it is updated or dismissed.
export type ToastVariant = "error" | "info" | "success" | "loading";

// Past this many, older toasts wait out of sight.
export const MAX_VISIBLE_TOASTS = 3;

export type ShowToastOptions = {
  variant?: ToastVariant;
  // A second, quieter line under the message.
  description?: string;
  // How long it stays. A loading toast has none unless one is given.
  durationMs?: number;
};

// What `showToast` returns: call it to take the toast down (harmless once it
// is gone), or `update` it to turn the same toast into something else, the
// way a loading toast becomes "done" without a second toast appearing.
export type ToastHandle = (() => void) & {
  update: (message: string, opts?: ShowToastOptions) => void;
};

export type ToastContextValue = {
  showToast: (message: string, opts?: ShowToastOptions) => ToastHandle;
};

export const ToastContext = createContext<ToastContextValue | null>(null);
