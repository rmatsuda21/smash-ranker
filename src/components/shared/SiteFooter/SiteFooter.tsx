import cn from "classnames";
import { Link } from "wouter";
import { Trans } from "@lingui/react/macro";
import { FaDiscord, FaFileLines } from "react-icons/fa6";
import { SiBuymeacoffee } from "react-icons/si";

import { LastUpdateTracker } from "@/components/home/LastUpdateTracker";

import styles from "./SiteFooter.module.scss";

type Props = {
  // No dots between the links, for a place so narrow that they wrap.
  compact?: boolean;
  onNavigate?: () => void;
};

export const SiteFooter = ({ compact = false, onNavigate }: Props) => {
  return (
    <footer className={cn(styles.footer, compact && styles.compact)}>
      {/* The year can differ from the one in a page rendered at build time. */}
      <p className={styles.copyright} suppressHydrationWarning>
        &copy; {new Date().getFullYear()} <Trans>Smash Ranker</Trans>
      </p>
      <span className={styles.divider}>&middot;</span>
      <LastUpdateTracker />
      <span className={styles.divider}>&middot;</span>
      <Link href="/tos" className={styles.link} onClick={onNavigate}>
        <FaFileLines />
        <Trans>Terms of Service</Trans>
      </Link>
      <span className={styles.divider}>&middot;</span>
      <a
        href="https://discord.gg/ZR5KxeysTH"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.link}
      >
        <FaDiscord />
        <Trans>Help & feedback</Trans>
      </a>
      <span className={styles.divider}>&middot;</span>
      <a
        href="https://buymeacoffee.com/chikyunojin"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.link}
      >
        <SiBuymeacoffee />
        <Trans>Buy me a coffee</Trans>
      </a>
      <p className={styles.disclaimer}>
        <Trans>
          A fan-made site, not affiliated with Nintendo or any tournament
          platform.
        </Trans>
      </p>
    </footer>
  );
};
