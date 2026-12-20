import { useCallback, useRef, useState } from "react";
import cn from "classnames";
import { FaGear } from "react-icons/fa6";
import { Link } from "wouter";
import { useLingui } from "@lingui/react/macro";

import { useDismissOnEscape } from "@/hooks/useDismiss";

import { HamburgerButton } from "./HamburgerButton/HamburgerButton";
import { NavDeck } from "./NavDeck/NavDeck";
import { SettingsModal } from "./SettingsModal/SettingsModal";
import { StockConfetti } from "./StockConfetti/StockConfetti";
import { useDateBasedEgg } from "@/hooks/useDateBasedEgg";
import { useDbNotices } from "@/hooks/useDbNotices";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { LoginBrowserNotice } from "@/components/shared/LoginBrowserNotice/LoginBrowserNotice";
import { UserAvatar } from "@/components/user/UserAvatar/UserAvatar";
import { useAuthUser } from "@/store/authStore";

import styles from "./Layout.module.scss";
const LOGO_EFFECTS = [
  "smashHit",
  "rgbGlitch",
  "smashBallGlow",
  "spinBounce",
  "screenKO",
  "rollDodge",
  "shield",
] as const;

const BURST_WINDOW_MS = 3000;
const BURST_THRESHOLD = 10;
const BURST_COOLDOWN_MS = 8000;

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const { t } = useLingui();
  const user = useAuthUser();
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const logoEffectIndex = useRef(0);
  const [logoEffect, setLogoEffect] = useState<string | null>(null);

  const hoverTimestampsRef = useRef<number[]>([]);
  const burstCooldownUntilRef = useRef(0);
  const [confettiFlight, setConfettiFlight] = useState<number | null>(null);

  const triggerConfetti = useCallback(() => {
    setConfettiFlight(Date.now());
  }, []);

  const handleConfettiComplete = useCallback(() => {
    setConfettiFlight(null);
  }, []);

  useDateBasedEgg(triggerConfetti);
  // Every page can reach saved templates, images or fonts.
  useDbNotices();
  useDocumentTitle();

  const handleLogoHover = useCallback(() => {
    setLogoEffect(LOGO_EFFECTS[logoEffectIndex.current]);
    logoEffectIndex.current =
      (logoEffectIndex.current + 1) % LOGO_EFFECTS.length;

    const now = Date.now();
    if (now < burstCooldownUntilRef.current) return;

    const recent = hoverTimestampsRef.current.filter(
      (t) => now - t < BURST_WINDOW_MS,
    );
    recent.push(now);
    hoverTimestampsRef.current = recent;

    if (recent.length >= BURST_THRESHOLD) {
      hoverTimestampsRef.current = [];
      burstCooldownUntilRef.current = now + BURST_COOLDOWN_MS;
      triggerConfetti();
    }
  }, [triggerConfetti]);

  const handleAnimationEnd = useCallback(
    (event: React.AnimationEvent<HTMLSpanElement>) => {
      // The ring and the shield are a pseudo-element with an animation of
      // its own; the effect is over when the logo's ends.
      if (event.target !== event.currentTarget || event.pseudoElement) return;
      // An effect that was replaced mid-way can still report its end.
      const running = getComputedStyle(event.currentTarget).animationName;
      if (running !== event.animationName) return;
      setLogoEffect(null);
    },
    [],
  );

  const closeNav = useCallback(() => setIsNavOpen(false), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);

  const toggleNav = useCallback(() => {
    setIsNavOpen((prev) => !prev);
    setIsSettingsOpen(false);
  }, []);

  const openSettings = useCallback(() => {
    setIsSettingsOpen(true);
    setIsNavOpen(false);
  }, []);

  const actionsRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const dismissNav = useCallback(() => {
    setIsNavOpen(false);
    burgerRef.current?.focus();
  }, []);

  useDismissOnEscape({ enabled: isNavOpen, onDismiss: dismissNav });

  return (
    <div className={styles.root}>
      <nav className={styles.nav}>
        <Link
          href="/"
          className={styles.logo}
          onClick={closeNav}
          onMouseEnter={handleLogoHover}
        >
          <span
            className={cn(styles.mark, logoEffect && styles[logoEffect])}
            onAnimationEnd={handleAnimationEnd}
          >
            <img src="/favicon.svg" alt={t`Smash Ranker`} />
          </span>
        </Link>
        <div className={styles.actions} ref={actionsRef}>
          {user && (
            <Link
              href="/me"
              className={styles.profileLink}
              aria-label={user.gamerTag}
              onClick={closeNav}
            >
              <UserAvatar user={user} size={26} />
            </Link>
          )}
          <button
            className={styles.gearButton}
            onClick={openSettings}
            aria-label="Settings"
          >
            <FaGear />
          </button>
          <HamburgerButton
            ref={burgerRef}
            isOpen={isNavOpen}
            onClick={toggleNav}
          />
        </div>
      </nav>
      {/* Before the page, so Tab goes from the burger into the menu. */}
      <NavDeck isOpen={isNavOpen} onClose={closeNav} actionsRef={actionsRef} />
      <main>{children}</main>
      <SettingsModal isOpen={isSettingsOpen} onClose={closeSettings} />
      <LoginBrowserNotice />
      <StockConfetti
        flightId={confettiFlight}
        onComplete={handleConfettiComplete}
      />
    </div>
  );
};
