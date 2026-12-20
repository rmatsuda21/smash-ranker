import { useCallback } from "react";
import { flushSync } from "react-dom";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { useHistoryStore } from "@/store/historyStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { flushCellDrafts } from "@/hooks/top8/useCellDraft";
import { usePlayersTable } from "@/hooks/top8/usePlayersTable";
import { useKnownPlayers } from "@/hooks/top8/useKnownPlayers";
import { PlayersTableColumn } from "@/types/top8/PlayersTable";
import { getRoster } from "@/utils/top8/teamRoster";
import { TABLE_ATTR, focusSlotSoon } from "@/utils/top8/playersTable/cellFocus";
import { PlayerRow } from "@/components/top8/PlayersTable/PlayerRow";

import styles from "./PlayersTable.module.scss";

const COLUMNS: PlayersTableColumn[] = [
  "prefix",
  "gamerTag",
  "characters",
  "country",
];

const IS_APPLE = /Mac|iPhone|iPad/.test(navigator.platform);

type Props = {
  className?: string;
};

/**
 * Every player of the graphic as a table that is typed through: Tab goes
 * across, Enter and the arrows go down and up a column, Alt with an arrow
 * moves the player. In a narrow box (a phone) a player is a card of two
 * lines; that is CSS alone, by the table's own width.
 */
export const PlayersTable = ({ className }: Props) => {
  const { _ } = useLingui();
  const game = useTournamentStore((state) => state.game);
  const { players, rows, count, selectedSlot, patch, select, move } =
    usePlayersTable();
  const { prime, search } = useKnownPlayers(game);

  const handleMove = useCallback(
    (slot: number, direction: -1 | 1, from: Element) => {
      const to = slot + direction;
      if (to < 0 || to >= count) return;
      move(slot, to);
      focusSlotSoon(from, to, from.getAttribute("data-col") ?? "gamerTag");
    },
    [count, move],
  );

  // Undo and redo are the ranker's own here, in every cell: the page's
  // shortcuts are off inside a field and under a dialog, and a field's
  // native undo knows nothing of a character removed or a player moved.
  // Text still being typed in a character or country field is not an edit
  // yet, so there the keys are left to the field.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    const isRedo = key === "y" || (key === "z" && e.shiftKey);
    if (key !== "z" && !isRedo) return;

    const target = e.target;
    if (
      target instanceof HTMLInputElement &&
      target.dataset.search !== undefined &&
      target.value !== ""
    ) {
      return;
    }

    e.preventDefault();
    // What was typed a moment ago becomes its step first, so it is what
    // the undo takes back. The cells have to see that write before the
    // undo: batched together, the two leave the store as it was, no cell
    // renders, and the field keeps the text that was just undone.
    flushSync(flushCellDrafts);
    const { undo, redo } = useHistoryStore.getState();
    if (isRedo) redo();
    else undo();
  };

  const headers: Record<PlayersTableColumn, React.ReactNode> = {
    prefix: <Trans>Prefix</Trans>,
    gamerTag: <Trans>Tag</Trans>,
    characters: <Trans>Characters</Trans>,
    country: <Trans>Country</Trans>,
  };

  return (
    <div
      className={cn(styles.table, className)}
      onKeyDown={handleKeyDown}
      {...{ [TABLE_ATTR]: "" }}
    >
      <div className={styles.scroll}>
        <div role="table" className={styles.grid} aria-label={_(msg`Players`)}>
          <div role="row" className={cn(styles.row, styles.head)}>
            <div role="columnheader" className={styles.cell}>
              <Trans>Place</Trans>
            </div>
            {COLUMNS.map((key) => (
              <div key={key} role="columnheader" className={styles.cell}>
                {headers[key]}
              </div>
            ))}
            <div role="columnheader" className={styles.cell} />
          </div>
          {rows.map((line) => (
            <PlayerRow
              key={line.key}
              line={line}
              player={getRoster(players[line.slot])[line.member]}
              game={game}
              columns={COLUMNS}
              isActive={selectedSlot === line.slot}
              isLast={line.slot === count - 1}
              searchKnown={search}
              onPrimeKnown={prime}
              onPatch={patch}
              onFocusSlot={select}
              onMove={handleMove}
            />
          ))}
        </div>
      </div>

      <div className={styles.hints}>
        <span>
          <kbd>Tab</kbd> <Trans>next cell</Trans>
        </span>
        <span>
          <kbd>Enter</kbd> <Trans>next player</Trans>
        </span>
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> <Trans>same column</Trans>
        </span>
        <span>
          <kbd>,</kbd> <Trans>another character</Trans>
        </span>
        <span>
          <kbd>Alt</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <Trans>move player</Trans>
        </span>
        <span>
          <kbd>{IS_APPLE ? "⌘" : "Ctrl"}</kbd> <kbd>Z</kbd> <Trans>undo</Trans>
        </span>
      </div>
    </div>
  );
};
