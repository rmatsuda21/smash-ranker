import {
  ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import cn from "classnames";

import { focusCell } from "@/utils/top8/playersTable/cellFocus";

import styles from "./PlayersTable.module.scss";

export type ComboOption = {
  id: string;
  label: string;
  icon?: string;
  // Shown before the label, in the accent color (a sponsor).
  lead?: string;
  // Shown after the label, quietly (a country code).
  detail?: string;
};

type Props = {
  row: number;
  slot: number;
  member: number;
  col: string;
  value: string;
  onValueChange: (value: string) => void;
  options: ComboOption[];
  onPick: (option: ComboOption) => void;
  // The first option is picked by Enter without reaching for the arrows.
  // Off for a field whose text is a value by itself (a tag): there Enter
  // moves on unless an option was chosen with the arrows.
  autoHighlight?: boolean;
  // The field's text is a search, not a value: nothing is written until an
  // option is picked. The table's undo leaves such text to the field.
  isSearch?: boolean;
  // Keys that pick the highlighted option besides Enter (a comma, to go on
  // to another character).
  pickKeys?: string[];
  onBackspaceEmpty?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  // Alt + arrow, handled by the row.
  onMove?: (direction: -1 | 1, from: Element) => void;
  leading?: ReactNode;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  inputClassName?: string;
  maxLength?: number;
};

type Place = { left: number; width: number; top?: number; bottom?: number };

const LIST_ROOM = 240;

/**
 * A table cell that suggests as it is typed in. The list opens only once
 * something was typed in this visit to the cell, so tabbing through filled
 * cells opens nothing. With the list closed, Enter and the arrows move to
 * the line below or above.
 */
export const ComboCell = ({
  row,
  slot,
  member,
  col,
  value,
  onValueChange,
  options,
  onPick,
  autoHighlight = false,
  isSearch = false,
  pickKeys,
  onBackspaceEmpty,
  onFocus,
  onBlur,
  onMove,
  leading,
  placeholder,
  ariaLabel,
  className,
  inputClassName,
  maxLength,
}: Props) => {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [place, setPlace] = useState<Place | null>(null);

  const open = typed && options.length > 0;
  const first = autoHighlight ? 0 : -1;
  const optionKey = options.map((option) => option.id).join("|");

  useEffect(() => {
    setHighlight(first);
  }, [optionKey, first]);

  // The list is fixed to the screen, so a table that scrolls does not cut
  // it; it opens upward when there is no room under the cell.
  useLayoutEffect(() => {
    if (!open) {
      setPlace(null);
      return;
    }
    const update = () => {
      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      const below = window.innerHeight - rect.bottom;
      setPlace(
        below < LIST_ROOM && rect.top > below
          ? {
              left: rect.left,
              width: rect.width,
              bottom: window.innerHeight - rect.top + 2,
            }
          : { left: rect.left, width: rect.width, top: rect.bottom + 2 },
      );
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  const pick = (option: ComboOption) => {
    setTyped(false);
    onPick(option);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // An IME composing text owns Enter and the arrows.
    if (e.nativeEvent.isComposing) return;
    const input = e.currentTarget;

    // An undo or redo (the table's) changes the text without typing: the
    // list has nothing to suggest for it.
    if ((e.metaKey || e.ctrlKey) && ["z", "y"].includes(e.key.toLowerCase())) {
      setTyped(false);
      return;
    }

    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      onMove?.(e.key === "ArrowUp" ? -1 : 1, input);
      return;
    }

    if (pickKeys?.includes(e.key)) {
      e.preventDefault();
      if (open) pick(options[Math.max(highlight, 0)]);
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (open && highlight < options.length - 1) setHighlight(highlight + 1);
        else if (!open) focusCell(input, row + 1, 1, col);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (open && highlight > first) setHighlight(highlight - 1);
        else {
          setTyped(false);
          focusCell(input, row - 1, -1, col);
        }
        break;
      case "Enter":
        e.preventDefault();
        if (open && highlight >= 0) pick(options[highlight]);
        else {
          setTyped(false);
          focusCell(input, row + 1, 1, col);
        }
        break;
      case "Escape":
        if (open) {
          // Closes the list, not the dialog the table may be in.
          e.preventDefault();
          e.stopPropagation();
          setTyped(false);
        }
        break;
      case "Backspace":
        if (!value && onBackspaceEmpty) {
          e.preventDefault();
          onBackspaceEmpty();
        }
        break;
    }
  };

  return (
    <div ref={wrapRef} className={cn(styles.combo, className)}>
      {leading}
      <input
        className={cn(styles.input, inputClassName)}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && highlight >= 0 ? `${listId}-${highlight}` : undefined
        }
        aria-label={ariaLabel}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        data-row={row}
        data-slot={slot}
        data-member={member}
        data-col={col}
        data-search={isSearch ? "" : undefined}
        onChange={(e) => {
          const next = e.target.value;
          // A pick key that came as text, not as a key press (phone
          // keyboards, an IME).
          if (
            next.length > value.length &&
            pickKeys?.includes(next.slice(-1))
          ) {
            if (open) pick(options[Math.max(highlight, 0)]);
            return;
          }
          setTyped(true);
          onValueChange(next);
        }}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        onBlur={() => {
          setTyped(false);
          onBlur?.();
        }}
      />
      {open && place && (
        <ul
          id={listId}
          role="listbox"
          className={styles.options}
          style={{
            left: place.left,
            top: place.top,
            bottom: place.bottom,
            minWidth: Math.max(place.width, 220),
          }}
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === highlight}
              className={cn(styles.option, {
                [styles.optionActive]: index === highlight,
              })}
              // The press must not take the focus from the field.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(option);
              }}
              onMouseEnter={() => setHighlight(index)}
            >
              {option.icon && (
                <img src={option.icon} alt="" draggable={false} />
              )}
              {option.lead && (
                <span className={styles.optionLead}>{option.lead}</span>
              )}
              <span className={styles.optionLabel}>{option.label}</span>
              {option.detail && (
                <span className={styles.optionDetail}>{option.detail}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
