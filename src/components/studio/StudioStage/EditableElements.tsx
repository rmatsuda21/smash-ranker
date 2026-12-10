import { memo, useCallback, useLayoutEffect, useRef, useState } from "react";
import { Group, Line, Rect } from "react-konva";
import type { Group as KonvaGroup } from "konva/lib/Group";
import type { KonvaEventObject, Node as KonvaNode } from "konva/lib/Node";

import { AssetLoadBoundary } from "@/components/top8/Canvas/AssetLoadBoundary";
import { useFrameCommit } from "@/hooks/studio/useFrameCommit";
import { useTextMetricsVersion } from "@/hooks/top8/useTextMetricsVersion";
import type { ElementBox } from "@/types/studio/Studio";
import type { ElementConfig } from "@/types/top8/Design";
import type { ElementFactoryContext } from "@/types/top8/ElementFactory";
import { isContainer, listElements } from "@/utils/studio/elements";
import { resizeElement } from "@/utils/studio/resize";
import type { Transformer as KonvaTransformer } from "konva/lib/shapes/Transformer";
import { snapBox, snapResize, type SnapGuide } from "@/utils/studio/snap";
import { ElementList } from "@/utils/top8/elementFactory";
import { evaluateElementCondition } from "@/utils/top8/evaluateElementCondition";

export const STAGE_ACCENT = "#3b82f6";
// Guides: one color for the card or canvas's own lines, one for other parts'.
const FRAME_GUIDE = "#22c55e";
const PART_GUIDE = "#ec4899";
// How close, in screen pixels, a dragged part has to come to a line to be
// pulled onto it.
const SNAP_DISTANCE = 6;
const NO_GUIDES: SnapGuide[] = [];

export type ElementBoxes = Record<string, ElementBox>;

// A layer's elements are drawn in the stage's scene layer and their handles
// in its overlay layer, so picking, hovering, dragging a handle and the
// transformer repaint the overlay alone. The scene is repainted only when
// the design changes.

// `ElementList` is memoized on its `elements` array, so each element keeps
// one array of its own for as long as it is the same object.
const singles = new WeakMap<ElementConfig, ElementConfig[]>();
const single = (element: ElementConfig) => {
  let list = singles.get(element);
  if (!list) {
    list = [element];
    singles.set(element, list);
  }
  return list;
};

/** The box an element's own config gives it, when that is what it is drawn
 *  in. Anything else is measured from what was drawn. */
const configBox = (element: ElementConfig): ElementBox | null => {
  const { size } = element;
  if (!size?.width || !size.height || element.rotation) return null;
  if (element.type === "polygon" || element.type === "text") return null;
  if (element.type === "smartText" && element.anchor) return null;
  if (isContainer(element)) return null;
  return {
    x: element.position.x,
    y: element.position.y,
    width: size.width,
    height: size.height,
  };
};

const sameBoxes = (a: ElementBoxes, b: ElementBoxes) => {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => {
    const one = a[key];
    const other = b[key];
    return (
      other !== undefined &&
      one.x === other.x &&
      one.y === other.y &&
      one.width === other.width &&
      one.height === other.height
    );
  });
};

type ContentProps = {
  elements: ElementConfig[];
  context: ElementFactoryContext;
  /** Told where each element was drawn, whenever that changes. */
  onBoxes: (boxes: ElementBoxes) => void;
};

/**
 * A layer's top-level elements, drawn by the element factory as everywhere
 * else, each in a group of its own so it can be measured.
 */
export const ElementsContent = memo(
  ({ elements, context, onBoxes }: ContentProps) => {
    const rootRef = useRef<KonvaGroup>(null);
    const nodesRef = useRef(new Map<string, KonvaGroup>());
    const reportedRef = useRef<ElementBoxes>({});
    // Bumped when an image under an element loads: its box may have changed.
    const [assetTick, setAssetTick] = useState(0);
    const metricsVersion = useTextMetricsVersion();

    useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;

      const next: ElementBoxes = {};
      for (const element of elements) {
        const { id } = element;
        if (!id || element.hidden) continue;
        if (!evaluateElementCondition(element.conditions, context)) continue;

        const fixed = configBox(element);
        if (fixed) {
          next[id] = fixed;
          continue;
        }
        const node = nodesRef.current.get(id);
        if (!node) continue;
        const rect = node.getClientRect({ relativeTo: root, skipShadow: true });
        // What is inside it, for picking a nested part with a double click.
        for (const { element: inner, depth } of listElements([element])) {
          if (depth === 0 || !inner.id) continue;
          const drawn = root.findOne(`#${inner.id}`);
          if (!drawn) continue;
          const box = drawn.getClientRect({
            relativeTo: root,
            skipShadow: true,
          });
          if (box.width > 0 && box.height > 0) next[inner.id] = box;
        }
        if (rect.width > 0 && rect.height > 0) next[id] = rect;
        // Nothing drawn yet (an empty row, column or group): its own box.
        else if (element.size?.width && element.size.height) {
          next[id] = {
            x: element.position.x,
            y: element.position.y,
            width: element.size.width,
            height: element.size.height,
          };
        }
      }
      if (sameBoxes(reportedRef.current, next)) return;
      reportedRef.current = next;
      onBoxes(next);
    }, [elements, context, assetTick, metricsVersion, onBoxes]);

    const handleAssetReady = useCallback(
      () => setAssetTick((tick) => tick + 1),
      [],
    );

    return (
      <Group ref={rootRef}>
        <AssetLoadBoundary onAssetReady={handleAssetReady}>
          {elements.map((element, index) => {
            const id = element.id ?? `index-${index}`;
            return (
              <Group
                key={id}
                ref={(node) => {
                  if (node) nodesRef.current.set(id, node);
                  else nodesRef.current.delete(id);
                }}
              >
                <ElementList elements={single(element)} context={context} />
              </Group>
            );
          })}
        </AssetLoadBoundary>
      </Group>
    );
  },
);

const isAltHeld = (event: Event | undefined) =>
  event instanceof MouseEvent && event.altKey;

/** The innermost part inside `element` that was drawn under the point. */
const nestedAt = (
  element: ElementConfig,
  boxes: ElementBoxes,
  point: { x: number; y: number },
): string | null => {
  let found: string | null = null;
  let foundDepth = 0;
  // Front first, so of two parts at one depth the one drawn on top wins.
  for (const { element: inner, depth } of listElements([element])) {
    if (depth === 0 || !inner.id || depth <= foundDepth) continue;
    const box = boxes[inner.id];
    if (
      box &&
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      point.y >= box.y &&
      point.y <= box.y + box.height
    ) {
      found = inner.id;
      foundDepth = depth;
    }
  }
  return found;
};

type HandlesProps = {
  elements: ElementConfig[];
  boxes: ElementBoxes;
  /** The size of what the elements sit on. One that covers all of it can be
   *  picked but not dragged, or every drag on the stage would move it. */
  bounds: { width: number; height: number };
  /** Screen pixels to one unit of the layer. */
  zoom: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onEdit: (id: string, patch: Partial<ElementConfig>, key: string) => void;
  /** The handle of the selected element, for the stage's transformer. */
  onSelectedNode: (node: KonvaNode | null) => void;
};

// A drag or resize in progress. The handle keeps the box it started with
// while Konva moves or scales it, so React does not pull it back, and every
// write is worked out from where the element started.
type Gesture = { id: string; box: ElementBox; element: ElementConfig };

/**
 * An invisible box over each element that picks it, drags it and, through
 * the stage's transformer, resizes it. Both write to the design as they go,
 * once a frame.
 */
export const ElementHandles = memo(
  ({
    elements,
    boxes,
    bounds,
    zoom,
    selectedId,
    onSelect,
    onEdit,
    onSelectedNode,
  }: HandlesProps) => {
    const [guides, setGuides] = useState(NO_GUIDES);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    // Bumped after a drag or resize, to rebuild the handles from the boxes.
    const [revision, setRevision] = useState(0);
    const gestureRef = useRef<Gesture | null>(null);
    const { schedule, flush } = useFrameCommit();

    const selectedRef = useCallback(
      (node: KonvaNode | null) => onSelectedNode(node),
      [onSelectedNode],
    );

    const end = () => {
      flush();
      gestureRef.current = null;
      setGuides(NO_GUIDES);
      setRevision((value) => value + 1);
    };

    // The other top-level parts: what is inside one moves with it.
    const othersOf = (id: string) =>
      elements.flatMap((other) =>
        other.id && other.id !== id && boxes[other.id] ? [boxes[other.id]] : [],
      );

    const showGuides = (next: SnapGuide[]) =>
      setGuides((current) =>
        current.length === next.length &&
        current.every(
          (guide, index) =>
            guide.axis === next[index].axis &&
            guide.at === next[index].at &&
            guide.box === next[index].box &&
            guide.side === next[index].side,
        )
          ? current
          : next,
      );

    const move = (node: KonvaNode, free: boolean) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      const { id, box, element } = gesture;
      // The part lines up with the edges and middles of what it sits on and
      // of the other parts; holding Alt lets it go anywhere.
      if (free) {
        setGuides(NO_GUIDES);
      } else {
        const snapped = snapBox(
          { ...box, x: node.x(), y: node.y() },
          othersOf(id),
          bounds,
          SNAP_DISTANCE / zoom,
        );
        node.position({ x: snapped.x, y: snapped.y });
        showGuides(snapped.guides);
      }
      const position = {
        x: Math.round(element.position.x + node.x() - box.x),
        y: Math.round(element.position.y + node.y() - box.y),
      };
      schedule(() => onEdit(id, { position }, "move"));
    };

    const resize = (node: KonvaNode, free: boolean) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      const { id, box, element } = gesture;
      let to = {
        x: node.x(),
        y: node.y(),
        width: box.width * node.scaleX(),
        height: box.height * node.scaleY(),
      };
      // The edges being pulled line up as a moved part does; Alt lets them
      // go anywhere.
      if (free) {
        showGuides(NO_GUIDES);
      } else {
        const snapped = snapResize(
          box,
          to,
          othersOf(id),
          bounds,
          SNAP_DISTANCE / zoom,
        );
        to = snapped.box;
        // The handle follows, so the frame around it shows the snapped box.
        node.setAttrs({
          x: to.x,
          y: to.y,
          scaleX: to.width / box.width,
          scaleY: to.height / box.height,
        });
        node
          .getLayer()
          ?.findOne<KonvaTransformer>("Transformer")
          ?.forceUpdate();
        showGuides(snapped.guides);
      }
      schedule(() => onEdit(id, resizeElement(element, box, to), "resize"));
    };

    // A selected part that sits inside another is outlined where it was
    // drawn; it is moved and sized in the inspector.
    const nestedBox =
      selectedId && !elements.some((element) => element.id === selectedId)
        ? boxes[selectedId]
        : undefined;

    return (
      <Group>
        {elements.map((element) => {
          const { id } = element;
          if (!id) return null;
          const gesture = gestureRef.current;
          const box = gesture?.id === id ? gesture.box : boxes[id];
          if (!box) return null;

          const selected = id === selectedId;
          const coversAll =
            box.width >= bounds.width && box.height >= bounds.height;
          const begin = () => {
            gestureRef.current = { id, box, element };
          };

          return (
            <Rect
              key={`${id}:${revision}`}
              ref={selected ? selectedRef : undefined}
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              fill="transparent"
              stroke={!selected && hoveredId === id ? STAGE_ACCENT : undefined}
              strokeWidth={1.5}
              strokeScaleEnabled={false}
              perfectDrawEnabled={false}
              draggable={!coversAll}
              onMouseDown={() => onSelect(id)}
              onTap={() => onSelect(id)}
              onDblClick={(event: KonvaEventObject<MouseEvent>) => {
                const point = event.target.getRelativePointerPosition();
                if (!point) return;
                const inner = nestedAt(element, boxes, {
                  x: box.x + point.x,
                  y: box.y + point.y,
                });
                if (inner) onSelect(inner);
              }}
              onMouseEnter={() => setHoveredId(id)}
              onMouseLeave={() =>
                setHoveredId((current) => (current === id ? null : current))
              }
              onDragStart={begin}
              onDragMove={(event: KonvaEventObject<DragEvent>) =>
                move(event.target, event.evt.altKey)
              }
              onDragEnd={end}
              onTransformStart={begin}
              onTransform={(event: KonvaEventObject<Event>) =>
                resize(event.target, isAltHeld(event.evt))
              }
              onTransformEnd={(event: KonvaEventObject<Event>) => {
                resize(event.target, isAltHeld(event.evt));
                end();
              }}
            />
          );
        })}
        {nestedBox && (
          <Rect
            x={nestedBox.x}
            y={nestedBox.y}
            width={nestedBox.width}
            height={nestedBox.height}
            stroke={STAGE_ACCENT}
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            perfectDrawEnabled={false}
            listening={false}
          />
        )}
        {guides.map((guide) => {
          // The part it lined up with, and which of its sides: the part is
          // outlined and that side (or its middle line) drawn heavier.
          const { box } = guide;
          if (!box) return null;
          const offset =
            guide.side === "start" ? 0 : guide.side === "middle" ? 0.5 : 1;
          const side =
            guide.axis === "x"
              ? [
                  box.x + box.width * offset,
                  box.y,
                  box.x + box.width * offset,
                  box.y + box.height,
                ]
              : [
                  box.x,
                  box.y + box.height * offset,
                  box.x + box.width,
                  box.y + box.height * offset,
                ];
          return (
            <Group key={`target:${guide.axis}:${guide.at}`} listening={false}>
              <Rect
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                stroke={PART_GUIDE}
                strokeWidth={1}
                dash={[4, 3]}
                opacity={0.7}
                strokeScaleEnabled={false}
                perfectDrawEnabled={false}
              />
              <Line
                points={side}
                stroke={PART_GUIDE}
                strokeWidth={4}
                lineCap="round"
                strokeScaleEnabled={false}
                perfectDrawEnabled={false}
              />
            </Group>
          );
        })}
        {guides.map((guide) => (
          <Line
            key={`${guide.axis}:${guide.at}`}
            points={
              guide.axis === "x"
                ? [guide.at, 0, guide.at, bounds.height]
                : [0, guide.at, bounds.width, guide.at]
            }
            stroke={guide.frame ? FRAME_GUIDE : PART_GUIDE}
            strokeWidth={1}
            strokeScaleEnabled={false}
            perfectDrawEnabled={false}
            listening={false}
          />
        ))}
      </Group>
    );
  },
);
