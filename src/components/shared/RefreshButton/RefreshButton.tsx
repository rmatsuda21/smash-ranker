import cn from "classnames";
import { FaArrowsRotate } from "react-icons/fa6";

import styles from "./RefreshButton.module.scss";

type Props = {
  onRefresh: () => void;
  // The refresh is under way: the icon turns and the button is off.
  busy?: boolean;
  // What it refreshes, as the button's name and tooltip.
  label: string;
  className?: string;
  // Without the round toolbar look: `className` is all of it.
  bare?: boolean;
};

// Loads what is on screen again from its platform, whatever was kept from
// the last load. For results that can still change: an event being played,
// a placement corrected afterwards.
export const RefreshButton = ({
  onRefresh,
  busy = false,
  label,
  className,
  bare = false,
}: Props) => (
  <button
    type="button"
    className={cn(!bare && styles.round, className, busy && styles.busy)}
    onClick={onRefresh}
    disabled={busy}
    aria-label={label}
    title={label}
  >
    <FaArrowsRotate className={styles.icon} aria-hidden="true" />
  </button>
);
