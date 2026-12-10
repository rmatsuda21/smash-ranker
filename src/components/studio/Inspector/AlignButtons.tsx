import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";
import {
  LuAlignCenterHorizontal,
  LuAlignCenterVertical,
  LuAlignEndHorizontal,
  LuAlignEndVertical,
  LuAlignStartHorizontal,
  LuAlignStartVertical,
} from "react-icons/lu";
import type { IconType } from "react-icons";

import { Button } from "@/components/shared/Button/Button";

import styles from "./Inspector.module.scss";

type Size = { width: number; height: number };
type Point = { x: number; y: number };

type Align = {
  id: string;
  label: MessageDescriptor;
  Icon: IconType;
  move: (size: Size, bounds: Size) => Partial<Point>;
};

const ALIGNS: Align[] = [
  {
    id: "left",
    label: msg`Align to the left edge`,
    Icon: LuAlignStartVertical,
    move: () => ({ x: 0 }),
  },
  {
    id: "centre",
    label: msg`Center left to right`,
    Icon: LuAlignCenterVertical,
    move: (size, bounds) => ({
      x: Math.round((bounds.width - size.width) / 2),
    }),
  },
  {
    id: "right",
    label: msg`Align to the right edge`,
    Icon: LuAlignEndVertical,
    move: (size, bounds) => ({ x: bounds.width - size.width }),
  },
  {
    id: "top",
    label: msg`Align to the top edge`,
    Icon: LuAlignStartHorizontal,
    move: () => ({ y: 0 }),
  },
  {
    id: "middle",
    label: msg`Center top to bottom`,
    Icon: LuAlignCenterHorizontal,
    move: (size, bounds) => ({
      y: Math.round((bounds.height - size.height) / 2),
    }),
  },
  {
    id: "bottom",
    label: msg`Align to the bottom edge`,
    Icon: LuAlignEndHorizontal,
    move: (size, bounds) => ({ y: bounds.height - size.height }),
  },
];

type Props = {
  size: Size;
  position: Point;
  /** The card or canvas the element is placed on. */
  bounds: Size;
  onMove: (position: Point) => void;
};

/** One click to put an element against an edge of its card or canvas, or in
 *  the middle of it. */
export const AlignButtons = ({ size, position, bounds, onMove }: Props) => {
  const { _ } = useLingui();

  return (
    <div className={styles.actions}>
      {ALIGNS.map(({ id, label, Icon, move }) => (
        <Button
          key={id}
          variant="subtle"
          size="sm"
          tooltip={_(label)}
          aria-label={_(label)}
          onClick={() => onMove({ ...position, ...move(size, bounds) })}
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
};
