import { memo, useMemo, useState } from "react";
import cn from "classnames";
import { FaChevronDown, FaChevronUp, FaXmark } from "react-icons/fa6";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { GameId } from "@/types/Game";
import { TeammateInfo } from "@/types/top8/Player";
import { PlayersTableColumn, PlayersTableRow } from "@/types/top8/PlayersTable";
import { useCellDraft } from "@/hooks/top8/useCellDraft";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";
import { getCountryFlagSrc, searchCountries } from "@/utils/countries";
import { getCharacters } from "@/utils/top8/playerCharacters";
import {
  KnownPlayer,
  knownPlayerFields,
} from "@/utils/top8/playersTable/knownPlayers";
import { TextCell } from "@/components/top8/PlayersTable/TextCell";
import {
  ComboCell,
  ComboOption,
} from "@/components/top8/PlayersTable/ComboCell";
import { CharacterCell } from "@/components/top8/PlayersTable/CharacterCell";

import styles from "./PlayersTable.module.scss";

type Props = {
  line: PlayersTableRow;
  player: TeammateInfo;
  game: GameId;
  columns: PlayersTableColumn[];
  isActive: boolean;
  isLast: boolean;
  searchKnown: (query: string) => KnownPlayer[];
  onPrimeKnown: () => void;
  onPatch: (
    slot: number,
    member: number,
    fields: Partial<TeammateInfo>,
  ) => void;
  onFocusSlot: (slot: number) => void;
  onMove: (slot: number, direction: -1 | 1, from: Element) => void;
  onMoveMember: (
    slot: number,
    member: number,
    direction: -1 | 1,
    from: Element,
  ) => void;
  onRemoveMember: (slot: number, member: number) => void;
};

const PlayerRowComponent = ({
  line,
  player,
  game,
  columns,
  isActive,
  isLast,
  searchKnown,
  onPrimeKnown,
  onPatch,
  onFocusSlot,
  onMove,
  onMoveMember,
  onRemoveMember,
}: Props) => {
  const { _ } = useLingui();
  const { row, slot, member, inTeam, isHead } = line;
  const number = slot + 1;
  const memberNumber = member + 1;

  const patch = (fields: Partial<TeammateInfo>) =>
    onPatch(slot, member, fields);
  const focus = () => onFocusSlot(slot);
  // In a team the keys move the player among its players; the team itself
  // is moved from its name line.
  const move = (direction: -1 | 1, from: Element) =>
    inTeam
      ? onMoveMember(slot, member, direction, from)
      : onMove(slot, direction, from);
  const cell = { row, slot, member, onFocus: focus, onMove: move };

  const tag = useCellDraft(player.gamerTag ?? "", (gamerTag) =>
    patch({ gamerTag }),
  );
  const known = useMemo<(ComboOption & { player: KnownPlayer })[]>(
    () =>
      searchKnown(tag.draft).map((entry) => ({
        id: entry.id,
        label: entry.tag,
        lead: entry.prefix || undefined,
        detail: entry.country || undefined,
        icon: entry.characters[0]
          ? getCharImgUrl({
              characterId: entry.characters[0],
              alt: 0,
              type: "stock",
            })
          : undefined,
        player: entry,
      })),
    [searchKnown, tag.draft],
  );

  const [countryQuery, setCountryQuery] = useState("");
  const countries = useMemo<ComboOption[]>(
    () =>
      searchCountries(countryQuery).map((country) => ({
        id: country.code,
        label: country.name,
        detail: country.code,
        icon: getCountryFlagSrc(country.code),
      })),
    [countryQuery],
  );

  const cells: Record<PlayersTableColumn, React.ReactNode> = {
    prefix: (
      <TextCell
        {...cell}
        col="prefix"
        className={styles.prefix}
        value={player.prefix ?? ""}
        onCommit={(prefix) => patch({ prefix })}
        placeholder={_(msg`Prefix`)}
        ariaLabel={_(msg`Prefix, player ${number}`)}
      />
    ),
    gamerTag: (
      <ComboCell
        {...cell}
        col="gamerTag"
        inputClassName={styles.tag}
        value={tag.draft}
        onValueChange={tag.change}
        options={known}
        onPick={(option) => {
          const picked = known.find((entry) => entry.id === option.id);
          if (!picked) return;
          tag.cancel();
          patch(knownPlayerFields(picked.player));
        }}
        onFocus={() => {
          focus();
          onPrimeKnown();
        }}
        onBlur={tag.flush}
        placeholder={_(msg`Gamer Tag`)}
        ariaLabel={_(msg`Gamer Tag, player ${number}`)}
      />
    ),
    characters: (
      <CharacterCell
        {...cell}
        characters={getCharacters(player)}
        game={game}
        onChange={(characters) => patch({ characters })}
      />
    ),
    country: (
      <ComboCell
        {...cell}
        col="country"
        value={countryQuery}
        onValueChange={setCountryQuery}
        options={countries}
        onPick={(option) => {
          patch({ country: option.id });
          setCountryQuery("");
        }}
        autoHighlight
        isSearch
        onBackspaceEmpty={
          player.country ? () => patch({ country: "" }) : undefined
        }
        onBlur={() => setCountryQuery("")}
        placeholder={player.country ? undefined : _(msg`Country`)}
        ariaLabel={_(msg`Country, player ${number}`)}
        leading={
          player.country ? (
            <span className={styles.flag} title={player.country}>
              <img
                src={getCountryFlagSrc(player.country)}
                alt=""
                draggable={false}
              />
              {player.country}
            </span>
          ) : undefined
        }
      />
    ),
  };

  return (
    <div
      role="row"
      className={cn(styles.row, {
        [styles.rowActive]: isActive,
        [styles.rowMember]: !isHead,
      })}
    >
      <div
        role="cell"
        className={cn(styles.cell, styles.lead)}
        data-area="lead"
      >
        {isHead && (
          <span className={styles.placement} data-place={line.placement}>
            {line.placement || "–"}
          </span>
        )}
      </div>
      {columns.map((column) => (
        <div
          key={column}
          role="cell"
          className={styles.cell}
          data-area={column}
        >
          {cells[column]}
        </div>
      ))}
      <div
        role="cell"
        className={cn(styles.cell, styles.moves, {
          [styles.removes]: !isHead,
        })}
      >
        {!isHead && line.teamSize > 1 && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onRemoveMember(slot, member)}
            aria-label={_(
              msg`Remove player ${memberNumber} from team ${number}`,
            )}
            title={_(msg`Remove from team`)}
          >
            <FaXmark aria-hidden="true" />
          </button>
        )}
        {isHead && (
          <>
            <button
              type="button"
              tabIndex={-1}
              disabled={slot === 0}
              onClick={(e) => move(-1, e.currentTarget)}
              aria-label={_(msg`Move player ${number} up`)}
            >
              <FaChevronUp aria-hidden="true" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={isLast}
              onClick={(e) => move(1, e.currentTarget)}
              aria-label={_(msg`Move player ${number} down`)}
            >
              <FaChevronDown aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const PlayerRow = memo(PlayerRowComponent);
