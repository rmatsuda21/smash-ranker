import { useMemo } from "react";
import debounce from "lodash/debounce";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { Trans, useLingui as useLinguiMacro } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";
import type { MessageDescriptor } from "@lingui/core";

import { useCanvasStore } from "@/store/canvasStore";
import { TEXT_LABELS } from "@/consts/top8/textLabels";
import {
  EditorCard,
  EditorPanel,
  FieldGroup,
} from "@/components/top8/EditorForm/EditorForm";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import type { TextRole } from "@/types/top8/Design";
import { rgbStringToAlphaHex } from "@/utils/top8/rgbStringToHex";
import {
  getPlayerTextRoles,
  getTemplateTextColor,
  type TextColorTarget,
} from "@/utils/top8/textColor";
import { RichTextInput } from "./RichTextInput";

import styles from "./TextEditor.module.scss";

const DEBOUNCE_TIME = 150;

const ROLE_LABELS: Record<TextRole, MessageDescriptor> = {
  name: msg`Name`,
  prefix: msg`Prefix`,
  placement: msg`Placement`,
};

// What a text with no colour of its own and no fill is drawn in.
const DEFAULT_TEXT_COLOR = "#ffffff";

type TextColorProps = {
  target: TextColorTarget;
  /** The colour the user gave the text, if any. */
  color: string | undefined;
  /** The colour the design draws it in otherwise. */
  templateColor: string | undefined;
};

/** A text's colour swatch. Once the user has picked a colour of their own
 *  the swatch is marked, and its picker offers the way back to the design's
 *  colour: nothing appears beside the swatch, so the row never moves. */
const TextColor = ({ target, color, templateColor }: TextColorProps) => {
  const { t } = useLinguiMacro();
  const dispatch = useCanvasStore((state) => state.dispatch);
  const setColor = (next: string | null) =>
    dispatch({ type: "SET_TEXT_COLOR", payload: { target, color: next } });

  return (
    <div
      className={cn(styles.color, { [styles.custom]: color !== undefined })}
      title={color !== undefined ? t`Custom color` : undefined}
    >
      <ColorInput
        color={rgbStringToAlphaHex(
          color ?? templateColor ?? DEFAULT_TEXT_COLOR,
        )}
        onChange={setColor}
        // Offered only while the text has a colour of its own.
        onReset={color !== undefined ? () => setColor(null) : undefined}
        resetLabel={t`Use the template's color`}
      />
    </div>
  );
};

type Props = {
  className?: string;
};

export const TextEditor = ({ className }: Props) => {
  const { _ } = useLingui();
  const textPalette = useCanvasStore((state) => state.design.textPalette);
  const design = useCanvasStore((state) => state.design);
  const playerRoles = useMemo(() => getPlayerTextRoles(design), [design]);
  const hasTexts = !!textPalette && Object.keys(textPalette).length > 0;
  const dispatch = useCanvasStore((state) => state.dispatch);

  const debouncedDispatch = useMemo(
    () =>
      debounce((id: string, text: string, name: string) => {
        dispatch({
          type: "UPDATE_TEXT_CONTENT",
          payload: { id, value: { text, name } },
        });
      }, DEBOUNCE_TIME),
    [dispatch],
  );

  const handleTextChange = (id: string, text: string, name: string) => {
    debouncedDispatch(id, text, name);
  };

  if (!hasTexts && playerRoles.length === 0) {
    return (
      <EditorPanel className={className}>
        <EditorCard className={styles.empty}>
          <p className={styles.emptyTitle}>
            <Trans>No text content defined in this design.</Trans>
          </p>
          <p className={styles.hint}>
            <Trans>Text content is configured in the design layout.</Trans>
          </p>
        </EditorCard>
      </EditorPanel>
    );
  }

  return (
    <EditorPanel className={className}>
      {hasTexts && (
        <EditorCard>
          <div className={styles.intro}>
            <p>
              <Trans>Edit the text content displayed in your graphic.</Trans>
            </p>
            <p className={styles.hint}>
              <Trans>
                Select a field to insert live tournament details, such as its
                name or date.
              </Trans>
            </p>
          </div>

          {Object.entries(textPalette).map(([id, { text, name, color }]) => {
            const label = TEXT_LABELS[name];
            const translatedName = label ? _(label) : name;
            return (
              <FieldGroup key={id} label={translatedName}>
                <RichTextInput
                  aria-label={translatedName}
                  value={text}
                  onChange={(newText) => handleTextChange(id, newText, name)}
                  placeholder={_(msg`Enter ${translatedName.toLowerCase()}...`)}
                  trailing={
                    <TextColor
                      target={{ textId: id }}
                      color={color}
                      templateColor={getTemplateTextColor(design, id)}
                    />
                  }
                />
              </FieldGroup>
            );
          })}
        </EditorCard>
      )}

      {playerRoles.length > 0 && (
        <EditorCard title={<Trans>Player Text Colors</Trans>}>
          <p className={styles.hint}>
            <Trans>These apply to every player.</Trans>
          </p>
          {playerRoles.map(({ role, color: templateColor }) => (
            <div key={role} className={styles.roleRow}>
              <span className={styles.roleName}>{_(ROLE_LABELS[role])}</span>
              <TextColor
                target={{ role }}
                color={design.textColors?.[role]}
                templateColor={templateColor}
              />
            </div>
          ))}
        </EditorCard>
      )}
    </EditorPanel>
  );
};
