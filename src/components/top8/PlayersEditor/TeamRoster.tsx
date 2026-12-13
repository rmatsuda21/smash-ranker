import { useState } from "react";
import cn from "classnames";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MdClose, MdDragIndicator } from "react-icons/md";
import { FaPlus } from "react-icons/fa6";
import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { MAX_TEAM_SIZE } from "@/consts/top8/team";
import type { TeammateInfo } from "@/types/top8/Player";
import { getCharacters } from "@/utils/top8/playerCharacters";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";
import { parseMemberTags } from "@/utils/top8/teamRoster";

import styles from "./TeamRoster.module.scss";

type Props = {
  teamName: string;
  members: TeammateInfo[];
  selected: number;
  /** How many players of a team the design draws. */
  capacity: number;
  disabled?: boolean;
  onTeamNameChange: (name: string) => void;
  onSelect: (index: number) => void;
  onRename: (index: number, gamerTag: string) => void;
  onAdd: (gamerTags: string[]) => void;
  onRemove: (index: number) => void;
  onMove: (from: number, to: number) => void;
};

type RowProps = {
  id: string;
  index: number;
  member: TeammateInfo;
  isSelected: boolean;
  canRemove: boolean;
  disabled?: boolean;
  onSelect: (index: number) => void;
  onRename: (index: number, gamerTag: string) => void;
  onRemove: (index: number) => void;
};

const MemberRow = ({
  id,
  index,
  member,
  isSelected,
  canRemove,
  disabled,
  onSelect,
  onRename,
  onRemove,
}: RowProps) => {
  const { _ } = useLingui();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  const main = getCharacters(member)[0];
  const number = index + 1;
  const label = member.gamerTag || _(msg`Player ${number}`);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(styles.row, {
        [styles.selected]: isSelected,
        [styles.dragging]: isDragging,
      })}
    >
      <button
        type="button"
        className={styles.handle}
        aria-label={_(msg`Reorder ${label}`)}
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <MdDragIndicator size={16} />
      </button>
      <button
        type="button"
        className={styles.icon}
        onClick={() => onSelect(index)}
        aria-label={_(msg`Edit ${label}`)}
        aria-pressed={isSelected}
        disabled={disabled}
      >
        <img
          src={getCharImgUrl({
            characterId: main.id,
            alt: main.alt,
            type: "stock",
          })}
          alt=""
          draggable={false}
        />
      </button>
      <input
        className={styles.tag}
        type="text"
        autoComplete="off"
        aria-label={_(msg`Player ${number} tag`)}
        placeholder={_(msg`Player ${number}`)}
        value={member.gamerTag}
        onFocus={() => onSelect(index)}
        onChange={(e) => onRename(index, e.target.value)}
        disabled={disabled}
      />
      {canRemove && (
        <button
          type="button"
          className={styles.remove}
          onClick={() => onRemove(index)}
          aria-label={_(msg`Remove ${label}`)}
          title={_(msg`Remove from team`)}
          disabled={disabled}
        >
          <MdClose size={14} />
        </button>
      )}
    </li>
  );
};

let nextRowId = 0;
const newRowIds = (count: number) =>
  Array.from({ length: count }, () => `member-${nextRowId++}`);

/**
 * A slot's team: its name, then one row per player (drag to reorder, type
 * to rename, pick one to edit below) and a field that adds more. Several
 * names pasted at once, on lines or as "A / B", become several players.
 */
export const TeamRoster = ({
  teamName,
  members,
  selected,
  capacity,
  disabled,
  onTeamNameChange,
  onSelect,
  onRename,
  onAdd,
  onRemove,
  onMove,
}: Props) => {
  const { _ } = useLingui();
  const [draft, setDraft] = useState("");

  // Members have no ids of their own, so rows get one each here, kept in
  // step with every edit made through this component. A list that changed
  // size some other way (an undo, another slot) gets fresh ones.
  const [rowIds, setRowIds] = useState(() => newRowIds(members.length));
  if (rowIds.length !== members.length) {
    setRowIds(newRowIds(members.length));
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const room = MAX_TEAM_SIZE - members.length;

  const add = (text: string): boolean => {
    const tags = parseMemberTags(text).slice(0, room);
    if (tags.length === 0) return false;
    setRowIds((ids) => [...ids, ...newRowIds(tags.length)]);
    onAdd(tags);
    setDraft("");
    return true;
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = rowIds.indexOf(String(active.id));
    const to = rowIds.indexOf(String(over.id));
    if (from === -1 || to === -1) return;

    setRowIds((ids) => {
      const next = [...ids];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    onMove(from, to);
  };

  const handleRemove = (index: number) => {
    setRowIds((ids) => ids.filter((_, at) => at !== index));
    onRemove(index);
  };

  const hidden = members.length - capacity;

  return (
    <div className={styles.root}>
      <input
        className={styles.teamName}
        type="text"
        autoComplete="off"
        aria-label={_(msg`Team name`)}
        placeholder={_(msg`Team name (optional)`)}
        value={teamName}
        onChange={(e) => onTeamNameChange(e.target.value)}
        disabled={disabled}
      />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
          <ol className={styles.rows} aria-label={_(msg`Players on this team`)}>
            {members.map((member, index) => (
              <MemberRow
                key={rowIds[index] ?? index}
                id={rowIds[index] ?? String(index)}
                index={index}
                member={member}
                isSelected={index === selected}
                canRemove={members.length > 1}
                disabled={disabled}
                onSelect={onSelect}
                onRename={onRename}
                onRemove={handleRemove}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {room > 0 && (
        <label className={styles.add}>
          <FaPlus size={10} aria-hidden="true" />
          <input
            className={styles.tag}
            type="text"
            autoComplete="off"
            aria-label={_(msg`Add a player to this team`)}
            placeholder={
              members.length === 1 ? _(msg`Add teammate`) : _(msg`Add player`)
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              add(draft);
            }}
            onBlur={() => add(draft)}
            onPaste={(e) => {
              // Only a paste of several names is taken over: one name goes
              // into the field like anything typed.
              const text = e.clipboardData.getData("text");
              if (parseMemberTags(text).length < 2) return;
              e.preventDefault();
              add(`${draft} / ${text}`);
            }}
            disabled={disabled}
          />
        </label>
      )}
      {hidden > 0 && (
        <p className={styles.note}>
          {capacity === 1 ? (
            <Trans>This template shows only the first player of a team.</Trans>
          ) : (
            <Trans>
              This template shows only the first {capacity} players of a team.
            </Trans>
          )}
        </p>
      )}
    </div>
  );
};
