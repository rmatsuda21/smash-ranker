import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import cn from "classnames";

import { Spinner } from "@/components/shared/Spinner/Spinner";
import { usePortalContainer } from "@/hooks/usePortalContainer";

import {
  ToastContext,
  type ShowToastOptions,
  type ToastVariant,
} from "./ToastContext";

import styles from "./Toast.module.scss";

type Toast = {
  id: number;
  message: string;
  variant: ToastVariant;
};

const DEFAULT_DURATION_MS = 5000;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, opts?: ShowToastOptions) => {
      const id = ++idRef.current;
      const variant = opts?.variant ?? "info";
      // A loading toast stays until whoever showed it takes it down.
      const durationMs =
        opts?.durationMs ??
        (variant === "loading" ? undefined : DEFAULT_DURATION_MS);
      setToasts((prev) => [...prev, { id, message, variant }]);
      if (durationMs !== undefined) {
        const timer = setTimeout(() => dismiss(id), durationMs);
        timersRef.current.set(id, timer);
      }
      return () => dismiss(id);
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);
  // Inside the open modal when there is one, so toasts aren't hidden behind
  // its backdrop or made inert.
  const portalContainer = usePortalContainer();

  return (
    <ToastContext value={value}>
      {children}
      {toasts.length > 0 &&
        createPortal(
          <div
            className={styles.viewport}
            role="region"
            aria-label="Notifications"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                role={toast.variant === "error" ? "alert" : "status"}
                className={cn(styles.toast, styles[toast.variant])}
              >
                {toast.variant === "loading" ? (
                  <Spinner className={styles.spinner} size={16} />
                ) : (
                  <span className={styles.indicator} aria-hidden="true" />
                )}
                <div className={styles.message}>{toast.message}</div>
                <button
                  type="button"
                  className={styles.close}
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss"
                >
                  ×
                </button>
              </div>
            ))}
          </div>,
          portalContainer,
        )}
    </ToastContext>
  );
};
