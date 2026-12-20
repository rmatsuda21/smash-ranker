import { memo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import cn from "classnames";
import { FaChevronDown, FaChevronUp, FaPlus } from "react-icons/fa6";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { PlayersTableRow } from "@/types/top8/PlayersTable";
import { useCellDraft } from "@/hooks/top8/useCellDraft";
import { parseMemberTags } from "@/utils/top8/teamRoster";
import {
  TABLE_ATTR,
  TEAM_NAME_MEMBER,
  focusCell,
} from "@/utils/top8/playersTable/cellFocus";

import styles from "./PlayersTable.module.scss";

// Both lines sit in the tag column for the arrow keys and Enter, so going
// down that column passes through a team's name, its players and its add
// line in turn.
const COL = "gamerTag";

type TeamNameProps = {
  line: PlayersTableRow;
  teamName: string;
  isActive: boolean;
  isLast: boolean;
  onChange: (slot: number, teamName: string) => void;
  onFocusSlot: (slot: number) => void;
  onMove: (slot: number, direction: -1 | 1, from: Element) => void;
};

/** A team's first line: its placement, its name and the buttons that move
 *  the whole team. */
const TeamNameRowComponent = ({
  line,
  teamName,
  isActive,
  isLast,
  onChange,
  onFocusSlot,
  onMove,
}: TeamNameProps) => {
  const { _ } = useLingui();
  const { row, slot } = line;
  const number = slot + 1;
  const { draft, change, flush } = useCellDraft(teamName, (name) =>
    onChange(slot, name),
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const up = e.key === "ArrowUp";
    const down = e.key === "ArrowDown";

    if (e.altKey && (up || down)) {
      e.preventDefault();
      flush();
      onMove(slot, up ? -1 : 1, e.currentTarget);
    } else if (down || e.key === "Enter") {
      e.preventDefault();
      focusCell(e.currentTarget, row + 1, 1, COL);
    } else if (up) {
      e.preventDefault();
      focusCell(e.currentTarget, row - 1, -1, COL);
    }
  };

  return (
    <div
      role="row"
      className={cn(styles.row, styles.rowTeam, {
        [styles.rowActive]: isActive,
      })}
    >
      <div
        role="cell"
        className={cn(styles.cell, styles.lead)}
        data-area="lead"
      >
        <span className={styles.placement} data-place={line.placement}>
          {line.placement || "–"}
        </span>
      </div>
      <div role="cell" className={cn(styles.cell, styles.wide)}>
        <input
          className={cn(styles.input, styles.teamName)}
          type="text"
          aria-label={_(msg`Team name, team ${number}`)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={_(msg`Team name (optional)`)}
          value={draft}
          data-row={row}
          data-slot={slot}
          data-member={TEAM_NAME_MEMBER}
          data-col={COL}
          onChange={(e) => change(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => onFocusSlot(slot)}
          onBlur={flush}
        />
      </div>
      <div role="cell" className={cn(styles.cell, styles.moves)}>
        <button
          type="button"
          tabIndex={-1}
          disabled={slot === 0}
          onClick={(e) => onMove(slot, -1, e.currentTarget)}
          aria-label={_(msg`Move team ${number} up`)}
        >
          <FaChevronUp aria-hidden="true" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          disabled={isLast}
          onClick={(e) => onMove(slot, 1, e.currentTarget)}
          aria-label={_(msg`Move team ${number} down`)}
        >
          <FaChevronDown aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export const TeamNameRow = memo(TeamNameRowComponent);

type AddProps = {
  line: PlayersTableRow;
  isActive: boolean;
  onAdd: (slot: number, tags: string[]) => void;
  onFocusSlot: (slot: number) => void;
};

/**
 * A team's last line while the design has room for another player: a name
 * typed here, then Enter, is a new player. Several names pasted at once, on
 * lines or as "A / B", become several players.
 */
const AddPlayerRowComponent = ({
  line,
  isActive,
  onAdd,
  onFocusSlot,
}: AddProps) => {
  const { _ } = useLingui();
  const { row, slot, room } = line;
  const number = slot + 1;
  const [draft, setDraft] = useState("");
  // What the field holds, read by the blur that can follow an Enter before
  // the cleared draft has rendered.
  const text = useRef("");

  const set = (next: string) => {
    text.current = next;
    setDraft(next);
  };

  /** How many players were added. */
  const add = (value: string): number => {
    const tags = parseMemberTags(value).slice(0, room);
    if (tags.length === 0) return 0;
    set("");
    onAdd(slot, tags);
    return tags.length;
  };

  // Adds from the keyboard, where the typing goes on. A team that is now
  // full has no add line any more, so the focus goes to the next team,
  // which is past the players just added. The table is drawn first, in
  // this same key press: a frame without a focused field would lose the
  // letters typed in it.
  const addAndGoOn = (input: HTMLInputElement, value: string): number => {
    const table = input.closest(`[${TABLE_ATTR}]`);
    let added = 0;
    flushSync(() => {
      added = add(value);
    });
    if (added >= room && table) focusCell(table, row + added, 1, COL);
    return added;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const input = e.currentTarget;

    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      const added = e.key === "Enter" ? addAndGoOn(input, text.current) : 0;
      if (added === 0) focusCell(input, row + 1, 1, COL);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusCell(input, row - 1, -1, COL);
    }
  };

  return (
    <div
      role="row"
      className={cn(styles.row, styles.rowMember, styles.rowAdd, {
        [styles.rowActive]: isActive,
      })}
    >
      <div
        role="cell"
        className={cn(styles.cell, styles.lead)}
        data-area="lead"
      />
      <div role="cell" className={cn(styles.cell, styles.wide)}>
        <label className={styles.add}>
          <FaPlus aria-hidden="true" />
          <input
            className={styles.input}
            type="text"
            aria-label={_(msg`Add a player to team ${number}`)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={
              line.teamSize === 1 ? _(msg`Add teammate`) : _(msg`Add player`)
            }
            value={draft}
            data-row={row}
            data-slot={slot}
            data-member="add"
            data-col={COL}
            // Text here is not an edit yet: undo is the field's own.
            data-search=""
            onChange={(e) => set(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => onFocusSlot(slot)}
            onBlur={() => add(text.current)}
            onPaste={(e) => {
              // Only a paste of several names is taken over: one name goes
              // into the field like anything typed.
              const pasted = e.clipboardData.getData("text");
              if (parseMemberTags(pasted).length < 2) return;
              e.preventDefault();
              addAndGoOn(e.currentTarget, `${text.current} / ${pasted}`);
            }}
          />
        </label>
      </div>
      <div role="cell" className={cn(styles.cell, styles.moves)} />
    </div>
  );
};

export const AddPlayerRow = memo(AddPlayerRowComponent);
