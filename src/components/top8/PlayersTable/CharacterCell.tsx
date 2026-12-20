import { useMemo, useRef, useState } from "react";
import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { GameId } from "@/types/Game";
import { CharacerData } from "@/types/top8/Player";
import { getCharImgUrl, getCostumeImgUrl } from "@/utils/top8/getCharImgUrl";
import { getCharacterDisplayName } from "@/utils/top8/getCharacterName";
import {
  addCharacter,
  listCharacters,
  removeCharacterAt,
  searchCharacters,
} from "@/utils/top8/playersTable/characterSearch";
import { Popover } from "@/components/shared/Popover/Popover";
import { Button } from "@/components/shared/Button/Button";
import { CharacterAltPicker } from "@/components/top8/CharacterEditor/CharacterAltPicker/CharacterAltPicker";
import {
  ComboCell,
  ComboOption,
} from "@/components/top8/PlayersTable/ComboCell";

import styles from "./PlayersTable.module.scss";

type Props = {
  row: number;
  slot: number;
  member: number;
  characters: CharacerData[];
  game: GameId;
  onChange: (characters: CharacerData[]) => void;
  onFocus?: () => void;
  onMove?: (direction: -1 | 1, from: Element) => void;
};

/**
 * A player's characters as head icons, with a field that adds one by name:
 * Enter takes the best match, a comma takes it and stays for another, and
 * Backspace in the empty field removes the last. An icon opens the costume
 * picker.
 */
export const CharacterCell = ({
  row,
  slot,
  member,
  characters,
  game,
  onChange,
  onFocus,
  onMove,
}: Props) => {
  const { _, i18n } = useLingui();
  const locale = i18n.locale;
  const number = slot + 1;
  const [query, setQuery] = useState("");
  const [openChip, setOpenChip] = useState<number | null>(null);
  const chipRef = useRef<HTMLButtonElement | null>(null);

  const listed = useMemo(() => listCharacters(characters), [characters]);
  const options = useMemo<ComboOption[]>(
    () =>
      searchCharacters(game, query).map((id) => ({
        id,
        label: getCharacterDisplayName(id, locale),
        icon: getCharImgUrl({ characterId: id, alt: 0, type: "stock" }),
      })),
    [game, query, locale],
  );

  const edited = openChip === null ? undefined : listed[openChip];

  return (
    <ComboCell
      row={row}
      slot={slot}
      member={member}
      col="characters"
      value={query}
      onValueChange={setQuery}
      options={options}
      onPick={(option) => {
        onChange(addCharacter(characters, option.id));
        setQuery("");
      }}
      autoHighlight
      isSearch
      pickKeys={[",", "、"]}
      onBackspaceEmpty={
        listed.length > 0
          ? () => onChange(removeCharacterAt(characters, listed.length - 1))
          : undefined
      }
      onFocus={onFocus}
      onBlur={() => setQuery("")}
      onMove={onMove}
      placeholder={listed.length > 0 ? undefined : _(msg`Type a character`)}
      ariaLabel={_(msg`Characters, player ${number}`)}
      className={styles.characters}
      leading={
        <>
          {listed.map((character, index) => {
            const name = getCharacterDisplayName(character.id, locale);
            return (
              <button
                key={`${character.id}-${index}`}
                type="button"
                // Out of the Tab order: Tab goes from field to field.
                tabIndex={-1}
                className={styles.chip}
                aria-label={_(msg`${name}: change costume or remove`)}
                title={name}
                onClick={(e) => {
                  chipRef.current = e.currentTarget;
                  setOpenChip(openChip === index ? null : index);
                }}
              >
                <img
                  src={getCostumeImgUrl(character.id, character.alt)}
                  alt=""
                  draggable={false}
                />
              </button>
            );
          })}
          <Popover
            anchorRef={chipRef}
            open={edited !== undefined}
            onClose={() => setOpenChip(null)}
            minWidth={260}
          >
            {edited && openChip !== null && (
              <>
                <strong>{getCharacterDisplayName(edited.id, locale)}</strong>
                <CharacterAltPicker
                  name={`table-alt-${row}`}
                  selectedCharacter={edited}
                  onAltChange={(alt) =>
                    onChange(
                      listed.map((character, index) =>
                        index === openChip
                          ? { id: character.id, alt }
                          : character,
                      ),
                    )
                  }
                />
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => {
                    onChange(removeCharacterAt(characters, openChip));
                    setOpenChip(null);
                  }}
                >
                  <Trans>Remove character</Trans>
                </Button>
              </>
            )}
          </Popover>
        </>
      }
    />
  );
};
