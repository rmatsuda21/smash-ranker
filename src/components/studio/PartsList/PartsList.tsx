import { useState } from "react";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import {
  LuCopy,
  LuEye,
  LuEyeOff,
  LuFlag,
  LuImage,
  LuLayoutGrid,
  LuRows3,
  LuShapes,
  LuSquare,
  LuTrash2,
  LuType,
  LuUser,
} from "react-icons/lu";
import type { IconType } from "react-icons";

import { useElementTypeLabel } from "@/hooks/studio/useElementTypeLabel";
import { useStudioStore } from "@/store/studioStore";
import type { StudioLayer } from "@/types/studio/Studio";
import type { ElementConfig } from "@/types/top8/Design";
import { isDataBound } from "@/utils/studio/describe";
import {
  ancestorsOf,
  cardSlotOf,
  getLayerElements,
  listElements,
} from "@/utils/studio/elements";

import { AddMenu } from "./AddMenu";
import styles from "./PartsList.module.scss";

const ICONS: Partial<Record<ElementConfig["type"], IconType>> = {
  text: LuType,
  smartText: LuType,
  rect: LuSquare,
  polygon: LuShapes,
  pattern: LuLayoutGrid,
  characterImage: LuUser,
  altCharacterImage: LuLayoutGrid,
  customAltCharacterImage: LuLayoutGrid,
  playerFlag: LuFlag,
  group: LuRows3,
  flexGroup: LuRows3,
  flexGrid: LuLayoutGrid,
};

const TITLES: Record<StudioLayer, MessageDescriptor> = {
  card: msg`Card parts`,
  tournament: msg`Titles and logo`,
  background: msg`Background`,
};

type Props = {
  /** The layers this step edits, front one first. */
  layers: StudioLayer[];
};

/** Everything in the layers being edited, front to back, as a list to pick
 *  from. */
export const PartsList = ({ layers }: Props) => {
  const { _ } = useLingui();
  const typeLabel = useElementTypeLabel();
  const design = useStudioStore((s) => s.design);
  const slot = useStudioStore((s) => s.slot);
  const selection = useStudioStore((s) => s.selection);
  const select = useStudioStore((s) => s.select);
  const editElement = useStudioStore((s) => s.editElement);
  const duplicateElement = useStudioStore((s) => s.duplicateElement);
  const removeElement = useStudioStore((s) => s.removeElement);
  const reorderElement = useStudioStore((s) => s.reorderElement);
  // The row being dragged, and the row and half it is held over.
  const [dragged, setDragged] = useState<{
    layer: StudioLayer;
    id: string;
  } | null>(null);
  const [drop, setDrop] = useState<{
    id: string;
    place: "front" | "behind";
  } | null>(null);

  const endDrag = () => {
    setDragged(null);
    setDrop(null);
  };

  return (
    <div className={styles.list}>
      {layers.map((layer) => {
        const elements = getLayerElements(
          design,
          layer,
          cardSlotOf(design, slot),
        );
        const rows = listElements(elements);
        // A row takes a drop from one of its siblings only.
        const parentOf = (id: string) =>
          ancestorsOf(elements, id)?.at(-1)?.id ?? null;
        const draggedParent =
          dragged?.layer === layer ? parentOf(dragged.id) : undefined;
        return (
          <section key={layer} className={styles.layer}>
            <header className={styles.layerHeader}>
              <h3 className={styles.layerTitle}>{_(TITLES[layer])}</h3>
              <AddMenu layer={layer} />
            </header>
            {rows.length === 0 && (
              <p className={styles.empty}>
                <Trans>Nothing here yet.</Trans>
              </p>
            )}
            <ul className={styles.rows}>
              {rows.map(({ element, depth }) => {
                const id = element.id as string;
                const Icon = ICONS[element.type] ?? LuImage;
                const selected =
                  selection?.layer === layer && selection.id === id;
                const name = element.name || typeLabel(element);
                return (
                  <li
                    key={id}
                    className={cn(styles.row, {
                      [styles.selected]: selected,
                      [styles.hidden]: element.hidden,
                      [styles.data]: isDataBound(element),
                      [styles.dragging]:
                        dragged?.layer === layer && dragged.id === id,
                      [styles.dropFront]:
                        drop?.id === id && drop.place === "front",
                      [styles.dropBehind]:
                        drop?.id === id && drop.place === "behind",
                    })}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", id);
                      setDragged({ layer, id });
                    }}
                    onDragEnd={endDrag}
                    onDragOver={(event) => {
                      if (
                        !dragged ||
                        dragged.id === id ||
                        draggedParent === undefined ||
                        parentOf(id) !== draggedParent
                      ) {
                        return;
                      }
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      const box = event.currentTarget.getBoundingClientRect();
                      // The list reads front first: the upper half of a row
                      // is in front of it.
                      const place =
                        event.clientY < box.top + box.height / 2
                          ? "front"
                          : "behind";
                      setDrop((current) =>
                        current?.id === id && current.place === place
                          ? current
                          : { id, place },
                      );
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (dragged && drop) {
                        reorderElement(layer, dragged.id, drop.id, drop.place);
                      }
                      endDrag();
                    }}
                    style={{ paddingLeft: `${8 + depth * 16}px` }}
                  >
                    <button
                      type="button"
                      className={styles.pick}
                      aria-pressed={selected}
                      onClick={() => select({ layer, id })}
                    >
                      <Icon className={styles.icon} aria-hidden />
                      <span className={styles.name}>{name}</span>
                      {element.conditions?.length ? (
                        <span className={styles.tag}>
                          <Trans>if any</Trans>
                        </span>
                      ) : null}
                    </button>
                    <button
                      type="button"
                      className={styles.rowAction}
                      aria-label={_(msg`Duplicate ${name}`)}
                      title={_(msg`Duplicate`)}
                      onClick={() => duplicateElement(layer, id)}
                    >
                      <LuCopy />
                    </button>
                    <button
                      type="button"
                      className={styles.rowAction}
                      aria-label={_(msg`Delete ${name}`)}
                      title={_(msg`Delete`)}
                      onClick={() => removeElement(layer, id)}
                    >
                      <LuTrash2 />
                    </button>
                    <button
                      type="button"
                      className={styles.eye}
                      title={element.hidden ? _(msg`Show`) : _(msg`Hide`)}
                      aria-label={
                        element.hidden
                          ? _(msg`Show ${name}`)
                          : _(msg`Hide ${name}`)
                      }
                      onClick={() =>
                        editElement(layer, id, { hidden: !element.hidden }, "")
                      }
                    >
                      {element.hidden ? <LuEyeOff /> : <LuEye />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
