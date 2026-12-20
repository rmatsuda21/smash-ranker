import { useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineUserRemove } from "react-icons/hi";
import { FaChevronDown, FaPlus, FaUser } from "react-icons/fa6";
import { LuTable } from "react-icons/lu";
import { logEvent } from "@/utils/observability/log";
import cn from "classnames";
import debounce from "lodash/debounce";
import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { usePlayerStore } from "@/store/playerStore";
import { useCanvasStore } from "@/store/canvasStore";
import { CharacerData, PlayerInfo, TeammateInfo } from "@/types/top8/Player";
import { TeamRoster } from "@/components/top8/PlayersEditor/TeamRoster";
import { CharacterEditor } from "@/components/top8/CharacterEditor/CharacterEditor";
import { Button } from "@/components/shared/Button/Button";
import { PlayerSelector } from "@/components/top8/PlayersEditor/PlayerSelector";
import { AssetSelector } from "@/components/top8/AssetSelector/AssetSelector";
import { CountryDropDown } from "@/components/top8/PlayersEditor/CountryDropDown";
import {
  EditorCard,
  EditorPanel,
  Field,
  FieldGroup,
  FieldRow,
  FieldStack,
} from "@/components/top8/EditorForm/EditorForm";
import { getCharacters } from "@/utils/top8/playerCharacters";
import {
  addMembers,
  getRoster,
  getTeamCapacity,
  moveMember,
  patchMember,
  removeMember,
} from "@/utils/top8/teamRoster";
import { isTeam } from "@/utils/top8/teamMember";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";
import { createBlankPlayer } from "@/utils/top8/samplePlayers";
import { useConfirmation } from "@/hooks/useConfirmation";
import { usePlayerCount } from "@/hooks/top8/usePlayerCount";
import { PlayerCountControl } from "@/components/top8/PlayersEditor/PlayerCountControl";
import { useEditorStore } from "@/store/editorStore";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";

import styles from "./PlayersEditor.module.scss";

type Props = {
  className?: string;
};

export const PlayersEditor = ({ className }: Props) => {
  const { _ } = useLingui();
  const players = usePlayerStore((state) => state.players);
  const selectedPlayerIndex = usePlayerStore(
    (state) => state.selectedPlayerIndex,
  );
  const dispatch = usePlayerStore((state) => state.dispatch);
  const playerCount = usePlayerCount();
  const hasTable = useFeatureFlag("players-table-enabled");
  const editorDispatch = useEditorStore((state) => state.dispatch);
  const isTeamDesign = useCanvasStore((state) => state.design.doubles);
  const basePlayer = useCanvasStore((state) => state.design.basePlayer);
  const slots = useCanvasStore((state) => state.design.players);
  const teamCapacity = useMemo(
    () =>
      getTeamCapacity({ basePlayer, players: slots, doubles: isTeamDesign }),
    [basePlayer, slots, isTeamDesign],
  );

  const [tempPlayer, setTempPlayer] = useState<PlayerInfo | undefined>(
    players[selectedPlayerIndex],
  );

  const selectedPlayer = useMemo(
    () => players[selectedPlayerIndex],
    [players, selectedPlayerIndex],
  );

  // Which player of the slot's team the fields edit, from 0. It is kept from
  // slot to slot, so every team's second player can be filled in one after
  // another.
  const [member, setMember] = useState(0);

  // null = follow the player: open only when a custom image is already set.
  const [isCustomOpen, setIsCustomOpen] = useState<boolean | null>(null);

  const editingPlayerIndexRef = useRef<number>(selectedPlayerIndex);
  const isLoadingPlayerRef = useRef<boolean>(false);

  const debouncedUpdatePlayer = useRef(
    debounce((player: PlayerInfo, index: number) => {
      dispatch({
        type: "UPDATE_PLAYER",
        payload: { index, player },
      });
    }, 100),
  ).current;

  useEffect(() => {
    debouncedUpdatePlayer.cancel();

    editingPlayerIndexRef.current = selectedPlayerIndex;
    isLoadingPlayerRef.current = true;

    if (selectedPlayer) {
      setTempPlayer(selectedPlayer);
    } else {
      setTempPlayer(undefined);
    }

    setTimeout(() => {
      isLoadingPlayerRef.current = false;
    }, 0);

    return () => {
      debouncedUpdatePlayer.cancel();
    };
  }, [selectedPlayer, selectedPlayerIndex, dispatch, debouncedUpdatePlayer]);

  // The team is offered on a design made for teams, and on any design for a
  // slot that already is one (a team loaded from start.gg).
  const showTeam = Boolean(isTeamDesign || isTeam(tempPlayer));
  const roster = tempPlayer ? getRoster(tempPlayer) : [];
  const activeMember = showTeam ? Math.min(member, roster.length - 1) : 0;
  const edited: TeammateInfo | undefined = roster[activeMember];

  const update = (newPlayer: PlayerInfo) => {
    setTempPlayer(newPlayer);
    debouncedUpdatePlayer(newPlayer, selectedPlayerIndex);
  };

  // A change that is not typing (a player added, removed or moved) is its
  // own undo step, written at once.
  const commit = (newPlayer: PlayerInfo) => {
    debouncedUpdatePlayer.cancel();
    setTempPlayer(newPlayer);
    dispatch({
      type: "UPDATE_PLAYER",
      payload: { index: selectedPlayerIndex, player: newPlayer },
    });
  };

  // Writes to whichever player of the team is being edited.
  const patch = (fields: Partial<TeammateInfo>) => {
    if (!tempPlayer) return;
    update(patchMember(tempPlayer, activeMember, fields));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    patch({ [e.target.name]: e.target.value } as Partial<TeammateInfo>);

  const handleAssetSelect = (src: string) => patch({ avatarImgSrc: src });
  const handleClear = () => patch({ avatarImgSrc: undefined });
  const handleCharactersChange = (characters: CharacerData[]) =>
    patch({ characters });
  const handleCountryChange = (country: string) => patch({ country });
  const handleCustomFlagSelect = (src: string) => patch({ customFlagSrc: src });
  const handleCustomFlagClear = () => patch({ customFlagSrc: undefined });

  // The placement is the team's, whichever player is being edited.
  const handlePlacementChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!tempPlayer) return;
    update({ ...tempPlayer, placement: parseInt(e.target.value, 10) || 0 });
  };

  const handleTeamNameChange = (teamName: string) => {
    if (!tempPlayer) return;
    update({ ...tempPlayer, teamName: teamName || undefined });
  };

  const handleRenameMember = (index: number, gamerTag: string) => {
    if (!tempPlayer) return;
    update(patchMember(tempPlayer, index, { gamerTag }));
  };

  const handleAddMembers = (gamerTags: string[]) => {
    if (!tempPlayer) return;
    commit(addMembers(tempPlayer, gamerTags));
    // The first one added is the one to fill in next.
    setMember(roster.length);
  };

  const handleRemoveMember = (index: number) => {
    if (!tempPlayer) return;
    commit(removeMember(tempPlayer, index));
    if (index < activeMember || activeMember === roster.length - 1) {
      setMember(Math.max(0, activeMember - 1));
    }
  };

  const handleMoveMember = (from: number, to: number) => {
    if (!tempPlayer) return;
    commit(moveMember(tempPlayer, from, to));
    // The selection follows the player it was on.
    if (activeMember === from) setMember(to);
    else if (from < activeMember && to >= activeMember)
      setMember(activeMember - 1);
    else if (from > activeMember && to <= activeMember)
      setMember(activeMember + 1);
  };

  const handleClearPlayer = () => {
    if (!tempPlayer) return;
    const blankPlayer = createBlankPlayer(tempPlayer.placement);
    setTempPlayer(blankPlayer);
    dispatch({
      type: "UPDATE_PLAYER",
      payload: { index: selectedPlayerIndex, player: blankPlayer },
    });
  };

  const {
    confirm: confirmClearPlayer,
    confirmationDialog: clearPlayerConfirmation,
  } = useConfirmation(handleClearPlayer, {
    title: _(msg`Clear Player?`),
    description: _(msg`This will reset all player data for this slot.`),
  });

  const disabled = !selectedPlayer;
  const mainCharacter = edited && getCharacters(edited)[0];
  const hasCustomImages = Boolean(
    edited?.avatarImgSrc || edited?.customFlagSrc,
  );
  // Rarely used, so tucked away unless this player already has one set.
  const showCustomImages = isCustomOpen ?? hasCustomImages;

  return (
    <EditorPanel className={className}>
      {hasTable && (
        <Button
          variant="outline"
          fullWidth
          onClick={() => {
            editorDispatch({ type: "SET_PLAYERS_TABLE_OPEN", payload: true });
            logEvent("players_table_open", { surface: "ranker" });
          }}
        >
          <LuTable aria-hidden="true" /> <Trans>Edit all players</Trans>
        </Button>
      )}
      {playerCount.adjustable && (
        <PlayerCountControl
          count={playerCount.count}
          min={playerCount.min}
          max={playerCount.max}
          onChange={playerCount.setCount}
        />
      )}
      <div className={styles.playerSelector} role="group">
        <PlayerSelector />
        {playerCount.adjustable && playerCount.count < playerCount.max && (
          <button
            type="button"
            className={cn(styles.slot, styles.addSlot)}
            onClick={() => playerCount.setCount(playerCount.count + 1)}
            aria-label={_(msg`Add player`)}
            title={_(msg`Add player`)}
          >
            <FaPlus size={12} />
          </button>
        )}
      </div>

      <EditorCard disabled={disabled}>
        {showTeam && (
          <TeamRoster
            // A slot's rows are its own: another slot starts afresh.
            key={`team-${selectedPlayerIndex}`}
            teamName={tempPlayer?.teamName ?? ""}
            members={roster}
            selected={activeMember}
            capacity={teamCapacity}
            disabled={disabled}
            onTeamNameChange={handleTeamNameChange}
            onSelect={setMember}
            onRename={handleRenameMember}
            onAdd={handleAddMembers}
            onRemove={handleRemoveMember}
            onMove={handleMoveMember}
          />
        )}
        <div className={styles.nameplate}>
          <div className={styles.portrait} aria-hidden="true">
            {mainCharacter ? (
              <img
                className={styles.portraitImg}
                src={getCharImgUrl({
                  characterId: mainCharacter.id,
                  alt: mainCharacter.alt,
                  type: "main",
                  style: mainCharacter.style,
                })}
                alt=""
                draggable={false}
              />
            ) : (
              <FaUser size={24} />
            )}
            {edited?.country && (
              <img
                className={styles.portraitFlag}
                src={`/assets/flags/${edited.country.toLowerCase()}.svg`}
                alt=""
              />
            )}
          </div>
          <FieldStack>
            <Field
              strong
              id="gamerTag"
              name="gamerTag"
              type="text"
              autoComplete="off"
              aria-label={_(msg`Gamer Tag`)}
              placeholder={_(msg`Gamer Tag`)}
              value={edited?.gamerTag ?? ""}
              onChange={handleChange}
              disabled={disabled}
            />
            <FieldRow className={styles.prefixRow}>
              <Field
                id="prefix"
                name="prefix"
                type="text"
                autoComplete="off"
                aria-label={_(msg`Prefix`)}
                placeholder={_(msg`Prefix`)}
                value={edited?.prefix ?? ""}
                onChange={handleChange}
                disabled={disabled}
              />
              <Field
                wrapperClassName={styles.placementField}
                id="placement"
                name="placement"
                type="number"
                min={0}
                inputMode="numeric"
                aria-label={_(msg`Placement`)}
                title={_(msg`Placement`)}
                prefix="#"
                value={tempPlayer?.placement ?? ""}
                onChange={handlePlacementChange}
                disabled={disabled}
              />
            </FieldRow>
          </FieldStack>
        </div>
        <CharacterEditor
          key={`characters-${activeMember}`}
          characters={edited ? getCharacters(edited) : []}
          onCharactersChange={handleCharactersChange}
          disabled={disabled}
        />
      </EditorCard>

      <EditorCard disabled={disabled}>
        <Field
          id="twitter"
          name="twitter"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          label={_(msg`X Handle`)}
          prefix="@"
          value={edited?.twitter ?? ""}
          onChange={handleChange}
          disabled={disabled}
        />
        <FieldGroup label={<Trans>Country</Trans>}>
          <CountryDropDown
            selectedCountry={edited?.country ?? ""}
            onCountryChange={handleCountryChange}
            disabled={disabled}
          />
        </FieldGroup>

        <div className={styles.custom}>
          <button
            type="button"
            className={styles.customToggle}
            onClick={() => setIsCustomOpen(!showCustomImages)}
            aria-expanded={showCustomImages}
            aria-controls="player-custom-images"
          >
            <Trans>Custom images</Trans>
            <FaChevronDown
              className={cn(styles.chevron, {
                [styles.open]: showCustomImages,
              })}
              size={10}
            />
          </button>
          {showCustomImages && (
            <FieldRow id="player-custom-images">
              <FieldGroup label={<Trans>Avatar</Trans>}>
                <AssetSelector
                  selectedSrc={edited?.avatarImgSrc}
                  onSelect={handleAssetSelect}
                  onClear={handleClear}
                  disabled={disabled}
                />
              </FieldGroup>
              <FieldGroup label={<Trans>Custom Flag</Trans>}>
                <AssetSelector
                  selectedSrc={edited?.customFlagSrc}
                  onSelect={handleCustomFlagSelect}
                  onClear={handleCustomFlagClear}
                  disabled={disabled}
                />
              </FieldGroup>
            </FieldRow>
          )}
        </div>
      </EditorCard>

      {activeMember > 0 ? (
        <Button
          variant="subtle"
          className={styles.clearPlayer}
          onClick={() => handleRemoveMember(activeMember)}
          disabled={disabled}
        >
          <HiOutlineUserRemove /> <Trans>Remove from Team</Trans>
        </Button>
      ) : (
        <Button
          variant="subtle"
          className={styles.clearPlayer}
          onClick={confirmClearPlayer}
          disabled={disabled}
        >
          <HiOutlineUserRemove /> <Trans>Clear Player</Trans>
        </Button>
      )}
      {clearPlayerConfirmation}
    </EditorPanel>
  );
};
