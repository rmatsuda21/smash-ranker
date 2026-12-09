import { useEffect, useLayoutEffect, useRef } from "react";
import cn from "classnames";
import {
  FaCircleCheck,
  FaCircleExclamation,
  FaCircleInfo,
  FaXmark,
} from "react-icons/fa6";

import { Spinner } from "@/components/shared/Spinner/Spinner";

import { MAX_VISIBLE_TOASTS, type ToastVariant } from "./ToastContext";

import styles from "./Toast.module.scss";

export type ToastData = {
  id: number;
  message: string;
  description?: string;
  variant: ToastVariant;
  // Undefined: stays until dismissed.
  durationMs?: number;
  // Goes up when the toast is updated, which starts its time over.
  version: number;
  // Fading out; removed once the transition is over.
  leaving: boolean;
};

type Props = {
  toast: ToastData;
  // 0 is the newest, drawn in front.
  index: number;
  // How far from the stack's edge it sits, in pixels.
  offset: number;
  // Whether the stack is fanned out; collapsed, the ones behind are cut to
  // the front toast's height so they peek out evenly.
  expanded: boolean;
  frontHeight: number;
  paused: boolean;
  onHeight: (id: number, height: number) => void;
  onDismiss: (id: number) => void;
};

const ICONS = {
  error: FaCircleExclamation,
  success: FaCircleCheck,
  info: FaCircleInfo,
} as const;

export const ToastItem = ({
  toast,
  index,
  offset,
  expanded,
  frontHeight,
  paused,
  onHeight,
  onDismiss,
}: Props) => {
  const { id, variant, durationMs, version, leaving } = toast;
  const contentRef = useRef<HTMLDivElement>(null);

  // The stack is laid out from each toast's own height.
  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    const report = () => onHeight(id, element.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [id, onHeight]);

  // The time left runs only while nobody is reading the stack.
  const remainingRef = useRef(durationMs);
  const versionRef = useRef(version);
  useEffect(() => {
    // An updated toast starts its time over.
    if (versionRef.current !== version) {
      versionRef.current = version;
      remainingRef.current = durationMs;
    }
    if (durationMs === undefined || paused || leaving) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(
      () => onDismiss(id),
      remainingRef.current ?? durationMs,
    );
    return () => {
      window.clearTimeout(timer);
      remainingRef.current =
        (remainingRef.current ?? durationMs) - (Date.now() - startedAt);
    };
  }, [id, durationMs, version, paused, leaving, onDismiss]);

  const Icon = variant === "loading" ? null : ICONS[variant];
  const hidden = index >= MAX_VISIBLE_TOASTS;
  const behind = index > 0 && !expanded;

  return (
    <li
      className={cn(styles.toast, styles[variant], {
        [styles.leaving]: leaving,
        [styles.hidden]: hidden,
        [styles.behind]: behind,
      })}
      style={
        {
          "--toast-offset": `${offset}px`,
          "--toast-scale": expanded ? 1 : Math.max(0, 1 - index * 0.05),
          "--toast-z": 100 - index,
          height: behind && frontHeight ? `${frontHeight}px` : undefined,
        } as React.CSSProperties
      }
      // A toast behind the front one or on its way out is not there to use.
      inert={hidden || behind || leaving}
    >
      <div
        ref={contentRef}
        className={styles.content}
        role={variant === "error" ? "alert" : "status"}
      >
        {/* Keyed by variant, so the icon a loading toast resolves into
            plays its own entrance. */}
        <span key={variant} className={styles.icon} aria-hidden="true">
          {Icon ? <Icon /> : <Spinner size={16} />}
        </span>
        <div className={styles.text}>
          <div className={styles.message}>{toast.message}</div>
          {toast.description && (
            <div className={styles.description}>{toast.description}</div>
          )}
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={() => onDismiss(id)}
          aria-label="Dismiss"
        >
          <FaXmark aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};
