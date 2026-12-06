import { CSSProperties, useMemo } from "react";

import { EMPTY_CHARACTER_ID } from "@/consts/top8/characters";
import { getCostumeImgUrl } from "@/utils/top8/getCharImgUrl";
import { getCharacter, getRenderAlts } from "@/utils/top8/characterCatalog";
import { RenderStyleId } from "@/types/Game";
import { CharacerData } from "@/types/top8/Player";
import { useTooltip } from "@/hooks/useTooltip";

import styles from "./CharacterAltPicker.module.scss";

// Costumes to a row; a character with more gets more rows.
const MAX_COLUMNS = 8;

type Props = {
  selectedCharacter?: CharacerData;
  onAltChange: (alt: CharacerData["alt"]) => void;
  disabled?: boolean;
  // Name of the radio group. Two pickers on one page need different names,
  // or the browser treats their costumes as one group.
  name?: string;
};

type AltOptionProps = {
  name: string;
  alt: CharacerData["alt"];
  icon: string | null;
  altName: string | null;
  isSelected: boolean;
  disabled: boolean;
  onAltChange: (alt: CharacerData["alt"]) => void;
};

const AltOption = ({
  name,
  alt,
  icon,
  altName,
  isSelected,
  disabled,
  onAltChange,
}: AltOptionProps) => {
  const { triggerProps, tooltip } = useTooltip({ content: altName });
  // Hover lives on the label; the description belongs on the radio itself.
  const { "aria-describedby": describedBy, ...hoverProps } = triggerProps;

  return (
    <label className={styles.label} {...hoverProps}>
      <input
        type="radio"
        aria-describedby={describedBy}
        name={name}
        value={alt}
        checked={isSelected}
        onChange={() => !disabled && onAltChange(alt)}
        disabled={disabled}
      />

      {icon && <img src={icon} alt={`Alt ${alt}`} loading="lazy" />}
      {tooltip}
    </label>
  );
};

const getAltsAndIcons = (characterId?: string, style?: RenderStyleId) => {
  if (characterId === EMPTY_CHARACTER_ID) return [];

  const character = characterId ? getCharacter(characterId) : undefined;

  if (!character || !characterId) {
    return Array.from({ length: 8 }, (_, i) => ({
      alt: 0 as CharacerData["alt"],
      id: `alt-icon-${i}`,
      icon: null,
      altName: null,
    }));
  }

  // Only the costumes the render style has art for; the icons are the same
  // in every style.
  return getRenderAlts(characterId, style).map((i) => ({
    id: `${character?.id}-${i}`,
    alt: i,
    icon: getCostumeImgUrl(characterId, i),
    altName: character?.altNames?.[i]
      ? `${i}: ${character?.altNames?.[i]}`
      : null,
  }));
};

export const CharacterAltPicker = ({
  selectedCharacter,
  onAltChange,
  disabled = false,
  name = "character-alt",
}: Props) => {
  const altsAndIcons = useMemo(
    () => getAltsAndIcons(selectedCharacter?.id, selectedCharacter?.style),
    [selectedCharacter?.id, selectedCharacter?.style],
  );
  // The highlight moves by position in the list, which is not the costume
  // number once a style leaves some costumes out.
  const selectedPosition = Math.max(
    0,
    altsAndIcons.findIndex(({ alt }) => alt === selectedCharacter?.alt),
  );

  if (altsAndIcons.length === 0) return null;

  const columns = Math.min(altsAndIcons.length, MAX_COLUMNS);

  return (
    <div
      className={styles.container}
      // Characters differ in how many alts they have (Melee: 4 to 6, Rivals 2:
      // up to 20, which wrap), so the highlight's size and position come from
      // the current list.
      style={
        {
          "--cols": columns,
          "--rows": Math.ceil(altsAndIcons.length / columns),
          "--selected-col": selectedPosition % columns,
          "--selected-row": Math.floor(selectedPosition / columns),
        } as CSSProperties
      }
      role="radiogroup"
      aria-label="Character alternate costume"
    >
      {altsAndIcons.map(({ alt, icon, id, altName }) => (
        <AltOption
          key={id}
          name={name}
          alt={alt}
          icon={icon}
          altName={altName}
          isSelected={alt === selectedCharacter?.alt && !!selectedCharacter}
          disabled={disabled}
          onAltChange={onAltChange}
        />
      ))}
    </div>
  );
};
