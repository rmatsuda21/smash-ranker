import cn from "classnames";

import { useCellDraft } from "@/hooks/top8/useCellDraft";
import { focusCell } from "@/utils/top8/playersTable/cellFocus";

import styles from "./PlayersTable.module.scss";

type Props = {
  row: number;
  slot: number;
  member: number;
  col: string;
  value: string;
  onCommit: (value: string) => void;
  onFocus?: () => void;
  onMove?: (direction: -1 | 1, from: Element) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
};

/** A plain text cell: Enter and the arrows move to the line below or
 *  above. */
export const TextCell = ({
  row,
  slot,
  member,
  col,
  value,
  onCommit,
  onFocus,
  onMove,
  placeholder,
  ariaLabel,
  className,
}: Props) => {
  const { draft, change, flush } = useCellDraft(value, onCommit);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const up = e.key === "ArrowUp";
    const down = e.key === "ArrowDown";

    if (e.altKey && (up || down)) {
      e.preventDefault();
      flush();
      onMove?.(up ? -1 : 1, e.currentTarget);
    } else if (down || e.key === "Enter") {
      e.preventDefault();
      focusCell(e.currentTarget, row + 1, 1, col);
    } else if (up) {
      e.preventDefault();
      focusCell(e.currentTarget, row - 1, -1, col);
    }
  };

  return (
    <input
      className={cn(styles.input, className)}
      type="text"
      aria-label={ariaLabel}
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      placeholder={placeholder}
      value={draft}
      data-row={row}
      data-slot={slot}
      data-member={member}
      data-col={col}
      onChange={(e) => change(e.target.value)}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      onBlur={flush}
    />
  );
};
