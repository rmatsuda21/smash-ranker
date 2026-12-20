import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import cn from "classnames";

import { usePortalContainer } from "@/hooks/usePortalContainer";

import {
  MAX_VISIBLE_TOASTS,
  ToastContext,
  type ShowToastOptions,
  type ToastHandle,
} from "./ToastContext";
import { ToastItem, type ToastData } from "./ToastItem";

import styles from "./Toast.module.scss";

const DEFAULT_DURATION_MS = 5000;
// The exit transition's length; keep equal to `$exit` in the stylesheet.
const EXIT_MS = 200;
// Between toasts when the stack is fanned out, and how much of each toast
// behind the front one shows when it is not.
const GAP = 8;
const PEEK = 10;

const durationFor = (opts: ShowToastOptions | undefined) =>
  opts?.durationMs ??
  (opts?.variant === "loading" ? undefined : DEFAULT_DURATION_MS);

// A stack cannot be hovered open on a touch screen, so it is always open
// there.
const HOVER_QUERY = "(hover: hover)";
const subscribeHover = (listener: () => void) => {
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const canHover = () => window.matchMedia(HOVER_QUERY).matches;

const subscribeHidden = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};
const isDocumentHidden = () => document.hidden;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  // Oldest first.
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const idRef = useRef(0);
  const removalTimersRef = useRef(new Set<number>());

  // The third argument is the answer with no browser (a page rendered at
  // build time), which is also what the app starts from on such a page.
  const hasHover = useSyncExternalStore(subscribeHover, canHover, () => true);
  const documentHidden = useSyncExternalStore(
    subscribeHidden,
    isDocumentHidden,
    () => false,
  );

  // Fades the toast out, then takes it away.
  const dismiss = useCallback((id: number) => {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id && !toast.leaving ? { ...toast, leaving: true } : toast,
      ),
    );
    const timer = window.setTimeout(() => {
      removalTimersRef.current.delete(timer);
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
      setHeights((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, EXIT_MS);
    removalTimersRef.current.add(timer);
  }, []);

  const showToast = useCallback(
    (message: string, opts?: ShowToastOptions): ToastHandle => {
      const id = ++idRef.current;
      setToasts((prev) => [
        ...prev,
        {
          id,
          message,
          description: opts?.description,
          variant: opts?.variant ?? "info",
          durationMs: durationFor(opts),
          version: 0,
          leaving: false,
        },
      ]);

      const handle = (() => dismiss(id)) as ToastHandle;
      // Unnamed options go back to their defaults: an updated toast is a new
      // message in the same place, not a patch of the old one.
      handle.update = (nextMessage, nextOpts) =>
        setToasts((prev) =>
          prev.map((toast) =>
            toast.id === id && !toast.leaving
              ? {
                  ...toast,
                  message: nextMessage,
                  description: nextOpts?.description,
                  variant: nextOpts?.variant ?? "info",
                  durationMs: durationFor(nextOpts),
                  version: toast.version + 1,
                }
              : toast,
          ),
        );
      return handle;
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = removalTimersRef.current;
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const onHeight = useCallback((id: number, height: number) => {
    setHeights((prev) =>
      prev[id] === height ? prev : { ...prev, [id]: height },
    );
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);
  // Inside the open modal when there is one, so toasts aren't hidden behind
  // its backdrop or made inert.
  const portalContainer = usePortalContainer();

  const expanded = hovered || focused || !hasHover;
  // Someone reading the stack, or not looking at the page at all, should
  // not have a toast leave meanwhile.
  const paused = hovered || focused || documentHidden;

  // Newest first, which is front to back. A toast on its way out keeps the
  // place it had, and the others close up around it.
  const ordered = [...toasts].reverse();
  let liveIndex = 0;
  let expandedOffset = 0;
  const placed = ordered.map((toast) => {
    const index = liveIndex;
    const offset = expanded ? expandedOffset : index * PEEK;
    if (!toast.leaving) {
      liveIndex += 1;
      expandedOffset += (heights[toast.id] ?? 0) + GAP;
    }
    return { toast, index, offset };
  });
  const front = ordered.find((toast) => !toast.leaving);
  const frontHeight = front ? (heights[front.id] ?? 0) : 0;
  const shown = Math.min(liveIndex, MAX_VISIBLE_TOASTS);
  // The viewport is as tall as what it shows, so the pointer stays over it
  // while moving from one toast to the next.
  const stackHeight = expanded
    ? placed
        .filter(({ toast, index }) => !toast.leaving && index < shown)
        .reduce(
          (total, { toast }) => total + (heights[toast.id] ?? 0) + GAP,
          -GAP,
        )
    : frontHeight + Math.max(0, shown - 1) * PEEK;

  return (
    <ToastContext value={value}>
      {children}
      {toasts.length > 0 &&
        createPortal(
          <section
            className={cn(styles.viewport, { [styles.expanded]: expanded })}
            aria-label="Notifications"
            style={{ height: Math.max(0, stackHeight) }}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setFocused(false);
              }
            }}
          >
            <ol className={styles.stack}>
              {placed.map(({ toast, index, offset }) => (
                <ToastItem
                  key={toast.id}
                  toast={toast}
                  index={index}
                  offset={offset}
                  expanded={expanded}
                  frontHeight={frontHeight}
                  paused={paused}
                  onHeight={onHeight}
                  onDismiss={dismiss}
                />
              ))}
            </ol>
          </section>,
          portalContainer,
        )}
    </ToastContext>
  );
};
