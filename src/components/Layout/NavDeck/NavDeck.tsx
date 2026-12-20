import { useEffect, useRef, useState, type RefObject } from "react";
import { Link, useLocation } from "wouter";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import type { MessageDescriptor } from "@lingui/core";
import cn from "classnames";
import { FaHouse } from "react-icons/fa6";

import { HOME_TOOLS } from "@/consts/home";
import { RECAP_YEAR } from "@/consts/recap/recap";
import { useDismissOnOutsideClick } from "@/hooks/useDismiss";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ToolArt, type ToolArtKind } from "@/components/home/ToolArt/ToolArt";
import { SiteFooter } from "@/components/shared/SiteFooter/SiteFooter";

import { NavAccount } from "./NavAccount";
import styles from "./NavDeck.module.scss";

type Card = {
  art: ToolArtKind;
  href: string;
  title: MessageDescriptor;
  caption: MessageDescriptor;
};

const recapYear = RECAP_YEAR;

const TOOL_CARDS: Card[] = HOME_TOOLS.map(({ id, to, title, caption }) => ({
  art: id,
  href: to,
  title,
  caption,
}));

const STORY_CARD: Card = {
  art: "story",
  href: "/recap",
  title: msg`Recap ${recapYear}`,
  caption: msg`Your year, told as a story`,
};

const HOME_CARD: Card = {
  art: "home",
  href: "/",
  title: msg`Home`,
  caption: msg`Every tool in one place`,
};

// Matches the closing animation in the stylesheet.
const CLOSE_MS = 180;

// Where nothing can be pointed at, the drawings act out their tools one
// after another, once, after the cards have landed.
const TURN_START_MS = 500;
const TURN_MS = 1300;

const useCardTurn = (active: boolean, count: number) => {
  const [turn, setTurn] = useState(-1);

  useEffect(() => {
    if (!active) return;
    const timers = Array.from({ length: count + 1 }, (_, i) =>
      setTimeout(
        () => setTurn(i < count ? i : -1),
        TURN_START_MS + i * TURN_MS,
      ),
    );
    return () => {
      timers.forEach(clearTimeout);
      setTurn(-1);
    };
  }, [active, count]);

  return turn;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  // The header's buttons, which lie over the panel: a press on them is not a
  // press outside the menu.
  actionsRef: RefObject<HTMLElement | null>;
};

// The site's menu: a panel that grows out of the burger button and deals out
// a card per tool, each with its drawing.
export const NavDeck = ({ isOpen, onClose, actionsRef }: Props) => {
  const [location] = useLocation();
  const { i18n, t } = useLingui();
  const hasStory = useFeatureFlag("recap-enabled");
  const noHover = useMediaQuery("(hover: none)");
  const panelRef = useRef<HTMLElement>(null);

  // Stays mounted while it closes.
  const [mounted, setMounted] = useState(isOpen);
  if (isOpen && !mounted) setMounted(true);

  useEffect(() => {
    if (isOpen || !mounted) return;
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen, mounted]);

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    // The open page, else the first tool: not the account row above them.
    const link =
      panel?.querySelector<HTMLElement>("[aria-current]") ??
      panel?.querySelector<HTMLElement>("[data-card]");
    link?.focus({ preventScroll: true });
  }, [isOpen]);

  useDismissOnOutsideClick({
    enabled: isOpen,
    refs: [panelRef, actionsRef],
    onDismiss: onClose,
  });

  // Six cards fill the grid. Without the yearly recap, Home takes its place;
  // with it, Home is the button under the cards.
  const cards = [...TOOL_CARDS, hasStory ? STORY_CARD : HOME_CARD];
  const turn = useCardTurn(isOpen && noHover, cards.length);

  if (!mounted) return null;

  return (
    <>
      <div className={cn(styles.scrim, !isOpen && styles.closing)} />
      <nav
        ref={panelRef}
        className={cn(styles.panel, !isOpen && styles.closing)}
        aria-label={t`Menu`}
        inert={!isOpen}
      >
        <div className={styles.scroll}>
          <NavAccount onNavigate={onClose} />
          <div className={styles.cards}>
            {cards.map((card, i) => (
              <Link
                key={card.href}
                href={card.href}
                className={styles.card}
                data-card=""
                aria-current={location === card.href ? "page" : undefined}
                data-play={turn === i || undefined}
                onClick={onClose}
                style={{ "--n": i } as React.CSSProperties}
              >
                <ToolArt kind={card.art} />
                <span className={styles.title}>{i18n._(card.title)}</span>
                <span className={styles.caption}>{i18n._(card.caption)}</span>
              </Link>
            ))}
          </div>
          {hasStory && (
            <Link
              href="/"
              className={styles.home}
              aria-current={location === "/" ? "page" : undefined}
              onClick={onClose}
            >
              <FaHouse aria-hidden="true" />
              {i18n._(HOME_CARD.title)}
            </Link>
          )}
          <div className={styles.footer}>
            <SiteFooter compact onNavigate={onClose} />
          </div>
        </div>
      </nav>
    </>
  );
};
