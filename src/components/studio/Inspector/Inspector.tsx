import { useId, useState, type Ref } from "react";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { LuMaximize2, LuX } from "react-icons/lu";

import { Button } from "@/components/shared/Button/Button";
import { Modal } from "@/components/shared/Modal/Modal";

import { GraphicPreview } from "@/components/studio/StudioStage/GraphicPreview";
import { EditorPanel } from "@/components/top8/EditorForm/EditorForm";
import { selectSelectedElement, useStudioStore } from "@/store/studioStore";

import { DocumentInspector } from "./DocumentInspector";
import { ElementInspector } from "./ElementInspector";
import styles from "./Inspector.module.scss";

type Props = {
  fontFamily: string;
  previewRef: Ref<KonvaStage>;
};

/** The right-hand column: the whole graphic, live, over the settings of
 *  whatever is selected. */
export const Inspector = ({ fontFamily, previewRef }: Props) => {
  const selection = useStudioStore((s) => s.selection);
  const step = useStudioStore((s) => s.step);
  const element = useStudioStore(selectSelectedElement);
  const { _ } = useLingui();
  const titleId = useId();
  const [enlarged, setEnlarged] = useState(false);

  return (
    <div className={styles.inspector}>
      <div className={styles.preview}>
        <h3 className={styles.previewTitle}>
          <Trans>Whole graphic</Trans>
          <span>
            <Trans>live</Trans>
          </span>
        </h3>
        <button
          type="button"
          className={styles.enlarge}
          aria-label={_(msg`Show the whole graphic larger`)}
          onClick={() => setEnlarged(true)}
        >
          <GraphicPreview fontFamily={fontFamily} stageRef={previewRef} />
          <span className={styles.enlargeHint} aria-hidden>
            <LuMaximize2 />
          </span>
        </button>
      </div>
      <Modal
        isOpen={enlarged}
        onClose={() => setEnlarged(false)}
        aria-labelledby={titleId}
      >
        <div className={styles.bigPreview}>
          <header className={styles.bigPreviewHeader}>
            <h2 id={titleId}>
              <Trans>Whole graphic</Trans>
            </h2>
            <Button
              variant="ghost"
              size="sm"
              aria-label={_(msg`Close`)}
              onClick={() => setEnlarged(false)}
            >
              <LuX />
            </Button>
          </header>
          {enlarged && <GraphicPreview fontFamily={fontFamily} />}
        </div>
      </Modal>
      <EditorPanel className={styles.body}>
        {step !== "layout" && selection && element ? (
          <ElementInspector
            key={`${selection.layer}:${selection.id}`}
            layer={selection.layer}
            element={element}
          />
        ) : (
          <DocumentInspector />
        )}
      </EditorPanel>
    </div>
  );
};
