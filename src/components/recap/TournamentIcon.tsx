import type { CSSProperties } from "react";
import cn from "classnames";

import styles from "./recap.module.scss";

const initials = (label: string) =>
  (label.match(/[\p{L}\p{N}]+/gu) ?? [])
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

type Props = {
  label: string;
  url: string | null;
  // Its place in a row of icons: picks the colour of one with no picture,
  // and when it pops in.
  index?: number;
  className?: string;
};

// A tournament's icon, or its initials on a colour of their own when it has
// none.
export const TournamentIcon = ({ label, url, index, className }: Props) => (
  <span
    className={cn(styles.ti, className)}
    style={
      { "--h": ((index ?? 0) * 47 + 265) % 360, "--w": index } as CSSProperties
    }
  >
    {url ? <img src={url} alt="" /> : <b>{initials(label)}</b>}
  </span>
);
