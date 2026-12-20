import { useMemo, useRef, useState } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { FaLink } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { Input } from "@/components/shared/Input/Input";
import { UrlHint } from "@/components/shared/UrlHint/UrlHint";
import { RecentTournamentMenu } from "@/components/shared/RecentTournamentMenu/RecentTournamentMenu";
import {
  detectPlatformAndSlug,
  slugToUrl,
  type Platform,
} from "@/consts/platforms";
import { useRecentTournamentMenu } from "@/hooks/useRecentTournamentMenu";
import type { UserEvent } from "@/types/user/UserEvent";
import { toolLinkUrl } from "@/utils/user/toolLinks";

import styles from "./TournamentUrlInput.module.scss";

type Props = {
  // `event` is the user's own event when the pick was one of `ownEvents`.
  onLoad: (url: string, event?: UserEvent) => void;
  // The logged-in user's own events, offered above the recent tournaments
  // (`useToolEvents`). Pill variant only.
  ownEvents?: readonly UserEvent[];
  // Whether those were played or are still to come (the list's heading).
  ownKind?: "past" | "upcoming";
  isFetching: boolean;
  inputId: string;
  // The tool the field belongs to, for analytics.
  surface: string;
  // The platforms the tool loads, when not all of them: the list of recent
  // tournaments offers only those.
  platforms?: readonly Platform[];
  placeholder?: string;
  // "pill" is the toolbar field used by /ranker: one rounded control holding
  // the icon, the URL and the Load action, with no label above it.
  variant?: "labeled" | "pill";
  className?: string;
  // Marks the field for a walkthrough to point at (`data-tour`).
  tourTarget?: string;
};

export const TournamentUrlInput = ({
  onLoad,
  ownEvents,
  ownKind,
  isFetching,
  inputId,
  surface,
  platforms,
  placeholder = "https://start.gg/tournament/.../event/...",
  variant = "labeled",
  className,
  tourTarget,
}: Props) => {
  const { _ } = useLingui();
  const [url, setUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const detected = useMemo(() => detectPlatformAndSlug(url), [url]);
  const isValid = detected !== null;
  const hasInput = url.trim().length > 0;

  const handleLoad = () => {
    if (!isValid || isFetching) return;
    onLoad(url);
  };

  const recent = useRecentTournamentMenu({
    url,
    isValid,
    isFetching,
    platforms,
    surface,
    onPick: (item) => {
      const picked = slugToUrl(item.platform, item.slug);
      setUrl(picked);
      inputRef.current?.blur();
      onLoad(picked);
    },
    ownEvents,
    ownKind,
    onPickOwn: (event) => {
      const picked = toolLinkUrl(event.slug);
      setUrl(picked);
      inputRef.current?.blur();
      onLoad(picked, event);
    },
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (recent.handleKeyDown(e)) return;
    if (e.key === "Enter" && isValid) {
      handleLoad();
    }
  };

  if (variant === "pill") {
    return (
      <div
        data-tour={tourTarget}
        className={cn(styles.pill, className, {
          [styles.valid]: hasInput && isValid,
          [styles.error]: hasInput && !isValid,
        })}
      >
        <FaLink className={styles.leadingIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          {...recent.inputProps}
          id={inputId}
          name={inputId}
          type="text"
          inputMode="url"
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={_(msg`Tournament URL`)}
          aria-invalid={hasInput && !isValid}
          value={url}
          placeholder={placeholder}
          onFocus={recent.handleFocus}
          onBlur={recent.handleBlur}
          onChange={(e) => {
            setUrl(e.currentTarget.value);
            recent.handleEdit();
          }}
          onKeyDown={handleKeyDown}
        />
        <Button
          className={styles.pillButton}
          size="sm"
          loading={isFetching}
          disabled={!isValid}
          // A parent may show the button only while the input has focus, so
          // keep focus there until the click has landed.
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleLoad}
        >
          <Trans>Load</Trans>
        </Button>
        <RecentTournamentMenu menu={recent} />
        {hasInput && !isValid && !recent.open && <UrlHint url={url} />}
      </div>
    );
  }

  return (
    <div className={cn(styles.root, className)} data-tour={tourTarget}>
      <div className={styles.inputRow}>
        <Input
          className={cn({
            [styles.valid]: hasInput && isValid,
            [styles.error]: hasInput && !isValid,
          })}
          label={_(msg`Tournament URL`)}
          id={inputId}
          name={inputId}
          type="text"
          value={url}
          placeholder={placeholder}
          onChange={(e) => setUrl(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
        <Button loading={isFetching} disabled={!isValid} onClick={handleLoad}>
          <Trans>Load</Trans>
        </Button>
      </div>
      {hasInput && !isValid && <UrlHint url={url} />}
    </div>
  );
};
