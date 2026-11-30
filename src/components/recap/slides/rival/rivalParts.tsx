import type { CSSProperties, ReactNode } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";

import { RecapAvatar } from "@/components/recap/RecapAvatar";
import type { Recap, RecapOpponent } from "@/types/recap/Recap";
import { fitSize } from "@/utils/recap/recapText";

import styles from "../../recap.module.scss";

// A tag in the display face, sized to fit `width` (in `cqw`) on one line,
// but never below `min`: a name too long for that wraps to a second line and
// is cut there.
export const RivalTag = ({
  tag,
  max,
  min,
  width,
  className,
}: {
  tag: string;
  max: number;
  min: number;
  width: number;
  className?: string;
}) => (
  <p
    className={cn(styles.disp, styles.rvTag, className)}
    style={
      {
        "--fs": `${Math.max(min, fitSize(tag, max, width))}cqw`,
      } as CSSProperties
    }
  >
    {tag}
  </p>
);

const Other = ({
  opponent,
  children,
}: {
  opponent: RecapOpponent;
  children: ReactNode;
}) => (
  <div>
    <span className={styles.who}>
      <RecapAvatar name={opponent.tag} url={opponent.avatarUrl} />
      <b>{opponent.tag}</b>
    </span>
    <span>{children}</span>
  </div>
);

// The two other opponents worth a line: the one who beat the player most,
// and the one the player never lost to.
export const RivalOthers = ({
  recap,
  className,
}: {
  recap: Recap;
  className?: string;
}) => {
  const { nemesis, favorite, rival } = recap;
  const nemesisWins = nemesis?.wins ?? 0;
  const nemesisLosses = nemesis?.losses ?? 0;
  const favoriteWins = favorite?.wins ?? 0;
  const showFavorite =
    favorite !== null && favorite.wins > 1 && favorite.tag !== rival?.tag;
  if (!nemesis && !showFavorite) return null;

  return (
    <div className={cn(styles.others, className)}>
      {nemesis && (
        <Other opponent={nemesis}>
          <Trans>
            <b>
              {nemesisWins}–{nemesisLosses}
            </b>{" "}
            · toughest opponent
          </Trans>
        </Other>
      )}
      {showFavorite && (
        <Other opponent={favorite}>
          <Trans>
            <b>{favoriteWins}–0</b> · never lost to
          </Trans>
        </Other>
      )}
    </div>
  );
};

// Who came out ahead, in a line.
export const RivalVerdict = ({ recap }: { recap: Recap }) => {
  const rival = recap.rival!;
  const tag = rival.tag;
  if (rival.wins === rival.losses) return <Trans>All square</Trans>;
  return rival.wins > rival.losses ? (
    <Trans>You lead the series</Trans>
  ) : (
    <Trans>{tag} leads the series</Trans>
  );
};
