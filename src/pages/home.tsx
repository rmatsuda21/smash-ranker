import { useRef } from "react";
import { Link } from "wouter";
import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import { FaArrowRight, FaChevronDown } from "react-icons/fa6";

import { Scoreboard } from "@/components/home/Scoreboard/Scoreboard";
import { ToolDeck } from "@/components/home/ToolDeck/ToolDeck";
import { SiteFooter } from "@/components/shared/SiteFooter/SiteFooter";
import { HOME_TOOLS } from "@/consts/home";
import { useHomeData } from "@/hooks/home/useHomeData";
import { useToolTurn } from "@/hooks/home/useToolTurn";
import { useMediaQuery } from "@/hooks/useMediaQuery";

import styles from "./home.module.scss";

const TURN_MS = 4200;
// Under this the panels are stacked (the SCSS's own breakpoint).
const NARROW = "(max-width: 1023px)";

// The home page: a scoreboard across the top (the wordmark and the player)
// and the tools under it as panels side by side. One panel is open and
// shows what the tool makes; the others are spines. Pointing at a spine
// opens it, and left alone they open in turn. Stacked on a narrow screen,
// where a tap on a closed panel opens it and a tap on the open one goes to
// the tool. On a desktop the whole page fits the window: nothing scrolls.
export const Home = () => {
  const { t, i18n } = useLingui();
  const data = useHomeData();
  const narrow = useMediaQuery(NARROW);
  // Stacked panels stay put: one opening by itself would move the others
  // from under a finger.
  const { active, turning, point, release } = useToolTurn(
    HOME_TOOLS.length,
    TURN_MS,
    narrow,
  );
  // The panel that was open when the press began: a press on a closed one
  // opens it, and only a press on the open one follows its link.
  const openAtPress = useRef<number | null>(null);

  return (
    <div className={styles.root}>
      <div className={styles.page}>
        <Scoreboard data={data} />

        <nav
          className={cn(styles.panels, turning && styles.turning)}
          aria-label={t`Tools`}
          onMouseLeave={release}
          onBlur={release}
          style={{ "--turn": `${TURN_MS}ms` } as React.CSSProperties}
        >
          {HOME_TOOLS.map((item, i) => {
            const on = i === active;
            const number = String(i + 1).padStart(2, "0");
            return (
              <Link
                key={item.id}
                href={item.to}
                className={cn(styles.panel, on && styles.panelOn)}
                aria-expanded={on}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") point(i);
                }}
                onPointerDown={() => {
                  openAtPress.current = active;
                }}
                onFocus={() => point(i)}
                onClick={(e) => {
                  // `detail` is 0 for the keyboard, which opens by focus.
                  if (e.detail > 0 && openAtPress.current !== i) {
                    e.preventDefault();
                    point(i);
                  }
                }}
              >
                <span className={styles.spine}>
                  <span className={styles.number} aria-hidden="true">
                    {number}
                  </span>
                  <span className={styles.spineTitle}>
                    {i18n._(item.title)}
                  </span>
                  <FaChevronDown
                    className={styles.chevron}
                    aria-hidden="true"
                  />
                </span>

                <span className={styles.body}>
                  <ToolDeck
                    tool={item.id}
                    className={styles.deck}
                    open={narrow && on}
                  />
                  <span className={styles.foot}>
                    <span className={styles.footText}>
                      <span className={styles.footTitle}>
                        <span className={styles.number} aria-hidden="true">
                          {number}
                        </span>
                        {i18n._(item.title)}
                      </span>
                      <span className={styles.footCaption}>
                        {i18n._(item.caption)}
                      </span>
                    </span>
                    <span className={styles.open}>
                      <Trans>Open</Trans>
                      <FaArrowRight aria-hidden="true" />
                    </span>
                  </span>
                  <span className={styles.about}>{i18n._(item.about)}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.footer}>
          <SiteFooter />
        </div>
      </div>
    </div>
  );
};
