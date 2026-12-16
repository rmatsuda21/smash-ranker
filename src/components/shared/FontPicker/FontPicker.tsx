import {
  type CSSProperties,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { LuChevronsUpDown } from "react-icons/lu";
import cn from "classnames";

import { Popover } from "@/components/shared/Popover/Popover";
import { Spinner } from "@/components/shared/Spinner/Spinner";
import { useFontPreview } from "@/hooks/useFontPreview";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useFontStore } from "@/store/fontStore";
import { useRecentFontsStore } from "@/store/recentFontsStore";
import { getFont } from "@/utils/fonts/fontLoader";

import { FontPickerPanel } from "./FontPickerPanel";
import styles from "./FontPicker.module.scss";

// What the popover holds besides its list, and its distance to the window.
const AROUND_LIST = 130;
const MAX_LIST = 360;
const MIN_LIST = 144;

// How much of a phone's screen the sheet takes.
const SHEET_SHARE = 0.58;

// As tall as there is room for on the side of the trigger with more of it,
// which is the side the popover opens on when it does not fit below.
const fitListHeight = (trigger: HTMLElement): number => {
  const { top, bottom } = trigger.getBoundingClientRect();
  const room = Math.max(top, window.innerHeight - bottom) - AROUND_LIST;
  return Math.max(MIN_LIST, Math.min(MAX_LIST, room));
};

type Props = {
  value: string;
  onChange: (fontFamily: string) => void;
  /** Shown when `value` is not one of the fonts on offer. */
  placeholder?: string;
  className?: string;
};

/**
 * The font picker of every tool. It stays open when a font is clicked, so
 * several can be tried on the graphic; Enter picks and closes.
 */
export const FontPicker = ({
  value,
  onChange,
  placeholder,
  className,
}: Props) => {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [listHeight, setListHeight] = useState(MAX_LIST);
  const [sheetHeight, setSheetHeight] = useState(0);
  const keyboard = useKeyboardInset(open);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const fetching = useFontStore((state) => state.fetching);
  const error = useFontStore((state) => state.error);
  const font = useFontStore(() => getFont(value));
  const remember = useRecentFontsStore((state) => state.remember);
  const { waiting, style } = useFontPreview(font);

  const close = useCallback(() => {
    // Closed with the focus still inside: back to the trigger, not <body>.
    if (panelRef.current?.contains(document.activeElement)) {
      triggerRef.current?.focus();
    }
    setOpen(false);
  }, []);

  const openPicker = () => {
    if (triggerRef.current) setListHeight(fitListHeight(triggerRef.current));
    // Set once: Android shrinks the page for its keyboard, and the sheet is
    // not to shrink with it.
    setSheetHeight(Math.round(window.innerHeight * SHEET_SHARE));
    setOpen(true);
  };

  const pick = useCallback(
    (family: string) => {
      remember(family);
      if (family !== value) onChange(family);
    },
    [remember, onChange, value],
  );

  return (
    <div
      className={cn(styles.picker, className)}
      style={
        {
          "--keyboard": `${keyboard}px`,
          "--sheet-height": `${sheetHeight}px`,
        } as CSSProperties
      }
    >
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={open ? close : openPicker}
        onKeyDown={(e) => {
          if (open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
          e.preventDefault();
          openPicker();
        }}
        disabled={fetching}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
      >
        {fetching ? (
          <Spinner className={styles.spinner} size={20} />
        ) : (
          <span
            className={cn(styles.triggerName, { [styles.waiting]: waiting })}
            style={style}
          >
            {font?.fontFamily ?? placeholder ?? value}
          </span>
        )}
        <LuChevronsUpDown className={styles.triggerIcon} aria-hidden />
      </button>

      <Popover
        anchorRef={triggerRef}
        open={open}
        onClose={close}
        offset={5}
        minWidth={320}
        className={styles.popover}
        role={null}
      >
        <FontPickerPanel
          ref={panelRef}
          listId={listId}
          listHeight={listHeight}
          value={value}
          onPick={pick}
          onClose={close}
        />
      </Popover>

      {error && <p className={styles.error}>{error.message}</p>}
    </div>
  );
};
