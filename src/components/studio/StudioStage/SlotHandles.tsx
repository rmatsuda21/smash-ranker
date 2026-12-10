import { memo, useCallback, useRef, useState } from "react";
import { Group, Rect, Text } from "react-konva";
import type { KonvaEventObject, Node as KonvaNode } from "konva/lib/Node";

import { useFrameCommit } from "@/hooks/studio/useFrameCommit";
import type { ElementBox } from "@/types/studio/Studio";
import type { Design, PlayerDesign } from "@/types/top8/Design";

import { STAGE_ACCENT } from "./EditableElements";

type Props = {
  design: Design;
  /** Each slot as it is drawn: the base card merged with the slot. */
  configs: PlayerDesign[];
  selected: number;
  /** How much the stage is scaled, to keep the labels one size on screen. */
  zoom: number;
  onSelect: (index: number) => void;
  onEdit: (index: number, patch: Partial<PlayerDesign>, key: string) => void;
  onSelectedNode: (node: KonvaNode | null) => void;
};

type Point = { x: number; y: number };

// A drag or resize in progress: the handle keeps the box it started with
// while Konva moves or scales it, and writes are worked out from the start.
type Gesture = {
  index: number;
  box: ElementBox;
  position: Point;
  scale: Point;
};

const boxOf = (config: PlayerDesign): ElementBox => ({
  x: config.position.x,
  y: config.position.y,
  width: config.size.width * (config.scale?.x ?? 1),
  height: config.size.height * (config.scale?.y ?? 1),
});

const round4 = (value: number) => Math.round(value * 10000) / 10000;

/**
 * A handle over each player slot: drag to move it, resize to scale it. Both
 * write to the design as they go, once a frame.
 */
export const SlotHandles = memo(
  ({
    design,
    configs,
    selected,
    zoom,
    onSelect,
    onEdit,
    onSelectedNode,
  }: Props) => {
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
      setRevision((value) => value + 1);
    };

    const positionFor = (gesture: Gesture, node: KonvaNode): Point => ({
      x: Math.round(gesture.position.x + node.x() - gesture.box.x),
      y: Math.round(gesture.position.y + node.y() - gesture.box.y),
    });

    const move = (node: KonvaNode) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      const position = positionFor(gesture, node);
      schedule(() => onEdit(gesture.index, { position }, "move"));
    };

    const resize = (node: KonvaNode) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      const factor = node.scaleX();
      const patch = {
        position: positionFor(gesture, node),
        scale: {
          x: round4(gesture.scale.x * factor),
          y: round4(gesture.scale.y * factor),
        },
      };
      schedule(() => onEdit(gesture.index, patch, "scale"));
    };

    return (
      <Group>
        {configs.map((config, index) => {
          const gesture = gestureRef.current;
          const box = gesture?.index === index ? gesture.box : boxOf(config);
          const isSelected = index === selected;
          const begin = () => {
            gestureRef.current = {
              index,
              box,
              // A slot's own position, which is what an edit writes; the
              // drawn one can differ when the layout has moved the slot.
              position:
                design.players[index]?.position ?? design.basePlayer.position,
              scale: config.scale ?? { x: 1, y: 1 },
            };
          };

          return (
            <Rect
              key={`${index}:${revision}`}
              ref={isSelected ? selectedRef : undefined}
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              fill="transparent"
              stroke={STAGE_ACCENT}
              strokeWidth={isSelected ? 0 : 1}
              dash={[6, 4]}
              strokeScaleEnabled={false}
              perfectDrawEnabled={false}
              draggable
              onMouseDown={() => onSelect(index)}
              onTap={() => onSelect(index)}
              onDragStart={begin}
              onDragMove={(event: KonvaEventObject<DragEvent>) =>
                move(event.target)
              }
              onDragEnd={end}
              onTransformStart={begin}
              onTransform={(event: KonvaEventObject<Event>) =>
                resize(event.target)
              }
              onTransformEnd={(event: KonvaEventObject<Event>) => {
                resize(event.target);
                end();
              }}
            />
          );
        })}
        {configs.map((config, index) => {
          const box = boxOf(config);
          const size = 22 / zoom;
          return (
            <Group key={index} x={box.x} y={box.y} listening={false}>
              <Rect
                width={size}
                height={size}
                fill={STAGE_ACCENT}
                perfectDrawEnabled={false}
              />
              <Text
                width={size}
                height={size}
                text={String(index + 1)}
                fontSize={13 / zoom}
                fontStyle="bold"
                fill="#ffffff"
                align="center"
                verticalAlign="middle"
                perfectDrawEnabled={false}
              />
            </Group>
          );
        })}
      </Group>
    );
  },
);
