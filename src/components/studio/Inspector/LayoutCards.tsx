import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";

import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import {
  DropDownSelect,
  type DropDownItem,
} from "@/components/shared/DropDownSelect/DropDownSelect";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { FieldRow } from "@/components/top8/EditorForm/EditorForm";
import { useElementTypeLabel } from "@/hooks/studio/useElementTypeLabel";
import type {
  ElementConfig,
  FlexAlign,
  FlexDirection,
  FlexJustify,
} from "@/types/top8/Design";
import type { TeamMember } from "@/types/top8/Player";
import { isContainer, listContainers } from "@/utils/studio/elements";

import { NumberField } from "./NumberField";
import { Section } from "./Section";
import styles from "./Inspector.module.scss";

type Edit = (patch: Partial<ElementConfig>, key: string) => void;

type Stack = Extract<ElementConfig, { type: "flexGroup" }>;
type Group = Extract<ElementConfig, { type: "group" }>;
type OtherCharacters = Extract<
  ElementConfig,
  { type: "altCharacterImage" | "customAltCharacterImage" }
>;
type Owned = Extract<
  ElementConfig,
  {
    type:
      | "characterImage"
      | "altCharacterImage"
      | "customAltCharacterImage"
      | "playerFlag";
  }
>;

const TOP = "";

/** Which group, row or column the element sits inside. */
export const InsideField = ({
  element,
  elements,
  parent,
  onMove,
}: {
  element: ElementConfig;
  /** The layer the element is in. */
  elements: ElementConfig[];
  parent: ElementConfig | undefined;
  onMove: (containerId: string | null) => void;
}) => {
  const { _ } = useLingui();
  const typeLabel = useElementTypeLabel();

  // Not itself, and nothing inside it.
  const own = isContainer(element)
    ? new Set(listContainers([element]).map((container) => container.id))
    : new Set<string | undefined>();
  const containers = listContainers(elements).filter(
    (container) => container.id && !own.has(container.id),
  );
  // The frame of an "other characters" element stays where it is.
  if (parent && !isContainer(parent)) return null;
  if (containers.length === 0) return null;

  const options: DropDownItem<string>[] = [
    { value: TOP, id: "top", display: _(msg`Nothing: on its own`) },
    ...containers.map((container) => ({
      value: container.id as string,
      id: container.id as string,
      display: container.name || typeLabel(container),
    })),
  ];

  return (
    <div className={styles.group}>
      <span className={styles.fieldLabel}>
        <Trans>Inside</Trans>
      </span>
      <DropDownSelect
        options={options}
        selectedValue={parent?.id ?? TOP}
        onChange={(value) => onMove(value === TOP ? null : value)}
      />
    </div>
  );
};

/** How a row or column places what is inside it. */
export const StackCard = ({
  element,
  edit,
}: {
  element: Stack;
  edit: Edit;
}) => {
  const { _ } = useLingui();
  const direction = element.direction ?? "row";
  const isRow = direction === "row";

  return (
    <Section id="layout" title={<Trans>Layout</Trans>}>
      <RadioGroup<FlexDirection>
        options={[
          { value: "row", label: _(msg`Row`) },
          { value: "column", label: _(msg`Column`) },
        ]}
        value={direction}
        onChange={(value) =>
          edit({ direction: value } as Partial<ElementConfig>, "")
        }
      />
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Space between parts</Trans>
        </span>
        <FieldRow>
          <NumberField
            prefix="↔"
            label={_(msg`Space between parts`)}
            value={element.gap ?? 0}
            onChange={(gap) => edit({ gap } as Partial<ElementConfig>, "gap")}
          />
          <div />
        </FieldRow>
      </div>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          {isRow ? <Trans>Left to right</Trans> : <Trans>Top to bottom</Trans>}
        </span>
        <RadioGroup<FlexJustify>
          options={[
            { value: "start", label: _(msg`Start`) },
            { value: "center", label: _(msg`Center`) },
            { value: "end", label: _(msg`End`) },
            { value: "space-between", label: _(msg`Spread`) },
          ]}
          value={element.justify ?? "start"}
          onChange={(justify) =>
            edit({ justify } as Partial<ElementConfig>, "")
          }
        />
      </div>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          {isRow ? <Trans>Top to bottom</Trans> : <Trans>Left to right</Trans>}
        </span>
        <RadioGroup<FlexAlign>
          options={[
            { value: "start", label: _(msg`Start`) },
            { value: "center", label: _(msg`Center`) },
            { value: "end", label: _(msg`End`) },
          ]}
          value={element.align ?? "start"}
          onChange={(align) => edit({ align } as Partial<ElementConfig>, "")}
        />
      </div>
      {isRow && (
        <Checkbox
          size="sm"
          checked={Boolean(element.wrap)}
          onChange={(wrap) => edit({ wrap } as Partial<ElementConfig>, "")}
          label={<Trans>Start a new line when it is full</Trans>}
        />
      )}
      <Checkbox
        size="sm"
        checked={Boolean(element.stretch)}
        onChange={(stretch) => edit({ stretch } as Partial<ElementConfig>, "")}
        label={
          isRow ? (
            <Trans>Make every part as tall as the row</Trans>
          ) : (
            <Trans>Make every part as wide as the column</Trans>
          )
        }
      />
      <p className={styles.hint}>
        <Trans>
          Put parts in it with "Inside" on the part. Their X and Y then nudge
          them from where the layout puts them.
        </Trans>
      </p>
    </Section>
  );
};

/** A group can cut what it holds to a rounded box. */
export const GroupCard = ({
  element,
  edit,
}: {
  element: Group;
  edit: Edit;
}) => {
  const { _ } = useLingui();

  return (
    <Section id="group" title={<Trans>Group</Trans>}>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Cut to a rounded box</Trans>
        </span>
        <FieldRow>
          <NumberField
            prefix="R"
            label={_(msg`Corner radius`)}
            value={element.clip ? (element.clipCornerRadius ?? 0) : 0}
            min={0}
            onChange={(radius) =>
              edit(
                radius > 0
                  ? { clip: true, clipCornerRadius: radius }
                  : { clip: undefined, clipCornerRadius: undefined },
                "clip-radius",
              )
            }
          />
          <div />
        </FieldRow>
        <span className={styles.hint}>
          <Trans>0 leaves its parts uncut.</Trans>
        </span>
      </div>
    </Section>
  );
};

/** What a part of a row or column does when there is too little or too
 *  much room. */
export const StackItemCard = ({
  element,
  edit,
}: {
  element: ElementConfig;
  edit: Edit;
}) => (
  <Section
    id="in-its-row-or-column"
    title={<Trans>In its row or column</Trans>}
  >
    <Checkbox
      size="sm"
      checked={Boolean(element.flex?.shrink)}
      onChange={(shrink) => edit({ flex: { ...element.flex, shrink } }, "")}
      label={<Trans>Gets smaller when there is no room</Trans>}
    />
    <Checkbox
      size="sm"
      checked={Boolean(element.flex?.grow)}
      onChange={(grow) => edit({ flex: { ...element.flex, grow } }, "")}
      label={<Trans>Takes the room left over</Trans>}
    />
  </Section>
);

/** How a player's other characters are laid out. */
export const OtherCharactersCard = ({
  element,
  edit,
}: {
  element: OtherCharacters;
  edit: Edit;
}) => {
  const { _ } = useLingui();
  const flow = element.flow ?? "row";
  const perLine = flow === "row" ? "columns" : "rows";
  const aligns: { value: FlexAlign; label: string }[] = [
    { value: "start", label: _(msg`Start`) },
    { value: "center", label: _(msg`Center`) },
    { value: "end", label: _(msg`End`) },
  ];

  return (
    <Section id="other-characters" title={<Trans>Other characters</Trans>}>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Filled</Trans>
        </span>
        <RadioGroup
          options={[
            { value: "row", label: _(msg`Across, then down`) },
            { value: "column", label: _(msg`Down, then across`) },
          ]}
          value={flow}
          onChange={(value) =>
            // The count per line belongs to the direction it was set for.
            edit(
              {
                flow: value,
                columns: undefined,
                rows: undefined,
              } as Partial<ElementConfig>,
              "",
            )
          }
        />
      </div>
      <FieldRow>
        <NumberField
          prefix="#"
          label={
            flow === "row"
              ? _(msg`Characters per row`)
              : _(msg`Characters per column`)
          }
          value={element[perLine] ?? 0}
          min={0}
          onChange={(count) =>
            edit(
              {
                [perLine]: count > 0 ? count : undefined,
              } as Partial<ElementConfig>,
              "per-line",
            )
          }
        />
        <NumberField
          prefix="↔"
          label={_(msg`Space between characters`)}
          value={element.gap ?? 0}
          onChange={(gap) => edit({ gap } as Partial<ElementConfig>, "gap")}
        />
      </FieldRow>
      <span className={styles.hint}>
        {flow === "row" ? (
          <Trans>
            Characters to a row, then the space between them. 0 fits as many as
            there is room for.
          </Trans>
        ) : (
          <Trans>
            Characters to a column, then the space between them. 0 fits as many
            as there is room for.
          </Trans>
        )}
      </span>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Left to right</Trans>
        </span>
        <RadioGroup<FlexAlign>
          options={aligns}
          value={element.justify ?? "start"}
          onChange={(justify) =>
            edit({ justify } as Partial<ElementConfig>, "")
          }
        />
      </div>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Top to bottom</Trans>
        </span>
        <RadioGroup<FlexAlign>
          options={aligns}
          value={element.align ?? "start"}
          onChange={(align) => edit({ align } as Partial<ElementConfig>, "")}
        />
      </div>
      {element.type === "customAltCharacterImage" && (
        <>
          <div className={styles.group}>
            <span className={styles.fieldLabel}>
              <Trans>Drawn as</Trans>
            </span>
            <RadioGroup
              options={[
                { value: "stock", label: _(msg`Head icons`) },
                { value: "render", label: _(msg`Renders`) },
              ]}
              value={element.imageType ?? "stock"}
              onChange={(imageType) =>
                edit({ imageType } as Partial<ElementConfig>, "")
              }
            />
          </div>
          <Checkbox
            size="sm"
            checked={Boolean(element.includeMainCharacter)}
            onChange={(includeMainCharacter) =>
              edit({ includeMainCharacter } as Partial<ElementConfig>, "")
            }
            label={<Trans>Start with the main character</Trans>}
          />
        </>
      )}
    </Section>
  );
};

/** In a doubles template: which of the slot's two players it shows. */
export const MemberField = ({
  element,
  edit,
}: {
  element: Owned;
  edit: Edit;
}) => {
  const { _ } = useLingui();

  return (
    <Section id="whose-it-is" title={<Trans>Whose it is</Trans>}>
      <RadioGroup<TeamMember>
        options={[
          { value: "player", label: _(msg`The player's`) },
          { value: "teammate", label: _(msg`The teammate's`) },
        ]}
        value={element.member ?? "player"}
        onChange={(member) =>
          edit(
            {
              member: member === "teammate" ? member : undefined,
            } as Partial<ElementConfig>,
            "",
          )
        }
      />
    </Section>
  );
};
