import { useEffect, useMemo, useRef, useState } from "react";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Link } from "wouter";
import { FaCircleInfo, FaLink, FaTrophy } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { useFetchResult } from "@/hooks/top8/useFetchResult";
import { useFetchChallonge } from "@/hooks/top8/useFetchChallonge";
import { useFetchTonamel } from "@/hooks/top8/useFetchTonamel";
import { useFetchHivee } from "@/hooks/top8/useFetchHivee";
import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { PREF_KEYS } from "@/consts/prefKeys";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useStartggWaiting } from "@/hooks/useStartggWaiting";
import type { ToastHandle } from "@/components/Toast";
import { useToast } from "@/components/Toast/useToast";
import { UrlHint } from "@/components/shared/UrlHint/UrlHint";
import { RefreshButton } from "@/components/shared/RefreshButton/RefreshButton";
import { RecentTournamentMenu } from "@/components/shared/RecentTournamentMenu/RecentTournamentMenu";
import {
  detectPlatformAndSlug,
  slugToUrl,
  type Platform,
} from "@/consts/platforms";
import { useRecentTournamentMenu } from "@/hooks/useRecentTournamentMenu";
import { useToolEvents } from "@/hooks/user/useToolEvents";
import { logToolLinkClick } from "@/utils/analytics/toolLinkClick";
import {
  clearToolLink,
  readToolLink,
  toolLinkUrl,
  tournamentLink,
} from "@/utils/user/toolLinks";
import { logEvent } from "@/utils/observability/log";
import { forgetLoads } from "@/utils/startgg/loadCache";
import { TOUR_TARGET } from "@/consts/top8/tour";

import styles from "./TournamentLoader.module.scss";
import { Trans } from "@lingui/react/macro";

// Overfetch so users can switch to larger templates without re-loading.
// 32 keeps the start.gg standings query well under the 1000 complexity cap.
const MIN_FETCH_COUNT = 32;

type Props = {
  className?: string;
};

export const TournamentLoader = ({ className }: Props) => {
  const { _ } = useLingui();
  // Arriving from a "Top 8 graphic" link (home page, profile) starts with
  // that event's URL filled in and asks to load it.
  const [url, setUrl] = useState(() => {
    const link = readToolLink();
    return link ? toolLinkUrl(link.slug) : "";
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const isFetching = usePlayerStore((state) => state.fetching);
  const playerDispatch = usePlayerStore((state) => state.dispatch);
  const tournamentDispatch = useTournamentStore((state) => state.dispatch);
  const startggId = useTournamentStore((state) => state.info.startggId);
  const designPlayerCount = useCanvasStore(
    (state) => state.design.players.length,
  );

  // Past start.gg's requests a minute nothing is sent until there is room
  // again: say so, or the spinner looks like a load that hangs.
  const { showToast } = useToast();
  const isWaiting = useStartggWaiting() && isFetching;
  const waitingToastRef = useRef<ToastHandle | null>(null);
  useEffect(() => {
    if (!isWaiting || waitingToastRef.current) return;
    waitingToastRef.current = showToast(
      _(msg`Waiting on start.gg's request limit, up to a minute`),
      { variant: "loading" },
    );
    // Once per load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWaiting]);
  // It stays for the rest of the load, not just the wait: the requests that
  // were held back still have to be answered. Then the same toast says how
  // it ended; a failed load has its own error toast.
  useEffect(() => {
    if (isFetching) return;
    const toast = waitingToastRef.current;
    if (!toast) return;
    waitingToastRef.current = null;
    if (usePlayerStore.getState().error) {
      toast();
    } else {
      toast.update(_(msg`Tournament loaded`), {
        variant: "success",
        durationMs: 2500,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFetching]);
  useEffect(() => () => waitingToastRef.current?.(), []);

  const { fetchResult } = useFetchResult();
  const { fetchChallonge } = useFetchChallonge();
  const { fetchTonamel } = useFetchTonamel();
  const { fetchHivee } = useFetchHivee();

  const detected = useMemo(() => detectPlatformAndSlug(url), [url]);
  // What this field loaded last, while the page is open: the refresh button
  // shows for as long as the field still holds it.
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  const canRefresh =
    detected !== null && loadedSlug === `${detected.platform}:${detected.slug}`;
  const isValid = detected !== null;
  const hasInput = url.trim().length > 0;

  // `picked` is a tournament from the recent list; without it, the link in
  // the field.
  const loadTournament = (picked?: { platform: Platform; slug: string }) => {
    const target = picked ?? detected;
    if (!target) return;
    setLoadedSlug(`${target.platform}:${target.slug}`);

    playerDispatch({ type: "CLEAR_SELECTED_PLAYER" });
    tournamentDispatch({ type: "CLEAR_SELECTED_ELEMENT" });

    const fetchCount = Math.max(designPlayerCount, MIN_FETCH_COUNT);

    logEvent("tournament_url_submit", {
      tournament_platform: target.platform,
      surface: "ranker",
    });

    if (target.platform === "startgg") {
      fetchResult(target.slug, fetchCount, designPlayerCount);
    } else if (target.platform === "challonge") {
      fetchChallonge(target.slug, fetchCount);
    } else if (target.platform === "tonamel") {
      fetchTonamel(target.slug, fetchCount);
    } else if (target.platform === "hivee") {
      fetchHivee(target.slug, fetchCount);
    }
  };

  const { confirm: confirmLoad, confirmationDialog: loadConfirmation } =
    useConfirmation(loadTournament, {
      title: _(msg`Load Tournament?`),
      description: _(
        msg`Any current player and tournament data will be overwritten.`,
      ),
      rememberKey: PREF_KEYS.NEEDS_TOURNAMENT_LOAD_CONFIRMATION,
    });

  const didAutoLoadRef = useRef(false);
  useEffect(() => {
    if (didAutoLoadRef.current) return;
    didAutoLoadRef.current = true;
    if (!readToolLink()) return;
    clearToolLink();
    if (isValid) confirmLoad();
    // Runs once, for the link the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The user's own tournaments lead the list under the field.
  const { events: ownEvents } = useToolEvents("past");
  const recent = useRecentTournamentMenu({
    url,
    isValid,
    isFetching,
    surface: "ranker",
    ownEvents,
    onPickOwn: (event) => {
      const picked = toolLinkUrl(event.slug);
      const target = detectPlatformAndSlug(picked);
      if (!target) return;
      logToolLinkClick("ranker", "url_menu");
      setUrl(picked);
      inputRef.current?.blur();
      confirmLoad(target);
    },
    onPick: (item) => {
      setUrl(slugToUrl(item.platform, item.slug));
      // Dismiss the on-screen keyboard so the confirmation is visible.
      inputRef.current?.blur();
      confirmLoad(item);
    },
  });

  // On a phone the field shares the toolbar row until it is focused, and
  // only has room for a few words.
  const isNarrow = window.matchMedia("(max-width: 768px)").matches;
  const placeholder =
    isNarrow && !isFocused ? _(msg`Paste URL`) : _(msg`Paste a tournament URL`);

  const submit = () => {
    if (isValid && !isFetching) confirmLoad();
  };

  return (
    <div className={cn(styles.tournamentLoader, className)}>
      <div
        data-tour={TOUR_TARGET.URL}
        className={cn(styles.field, {
          [styles.valid]: hasInput && isValid,
          [styles.error]: hasInput && !isValid,
        })}
      >
        <FaLink className={styles.leadingIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          {...recent.inputProps}
          id="tournament-url"
          name="tournament-url"
          type="text"
          inputMode="url"
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={_(msg`Tournament URL`)}
          aria-invalid={hasInput && !isValid}
          placeholder={placeholder}
          value={url}
          onFocus={() => {
            setIsFocused(true);
            recent.handleFocus();
          }}
          onBlur={() => {
            setIsFocused(false);
            recent.handleBlur();
          }}
          onChange={(e) => {
            setUrl(e.currentTarget.value);
            recent.handleEdit();
          }}
          onKeyDown={(e) => {
            if (recent.handleKeyDown(e)) return;
            if (e.key !== "Enter") return;
            // Dismiss the on-screen keyboard so the confirmation is visible.
            e.currentTarget.blur();
            submit();
          }}
        />
        <span
          className={styles.infoButton}
          role="button"
          tabIndex={0}
          aria-label={_(msg`Show help`)}
        >
          <FaCircleInfo />
          <pre className={styles.tooltip}>
            <Trans>
              Enter a start.gg, Challonge, Tonamel, or Hivee event URL
            </Trans>
            <br />
            <Trans>(https://start.gg/tournament/[name]/event/[event])</Trans>
            <br />
            <Trans>(https://challonge.com/[tournament])</Trans>
            <br />
            <Trans>(https://tonamel.com/competition/[slug])</Trans>
            <br />
            <Trans>(https://hivee.jp/events/[event])</Trans>
          </pre>
        </span>
        <Button
          className={styles.loadButton}
          size="sm"
          loading={isFetching}
          disabled={!isValid}
          // On phones the button only exists while the input has focus, so
          // keep focus there until the tap has landed, then drop it to close
          // the keyboard and show the confirmation.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            inputRef.current?.blur();
            confirmLoad();
          }}
        >
          {_(msg`Load`)}
        </Button>
        {/* On a phone the field is a short pill until it is focused. */}
        <RecentTournamentMenu menu={recent} />
        {hasInput && !isValid && !recent.open && (!isNarrow || isFocused) && (
          <UrlHint url={url} />
        )}
      </div>
      {canRefresh && (
        <RefreshButton
          className={styles.refresh}
          label={_(msg`Reload with the latest results`)}
          busy={isFetching}
          onRefresh={() => {
            logEvent("tournament_refresh", { surface: "ranker" });
            // Asked again from the platform, not read from the last load.
            forgetLoads();
            confirmLoad();
          }}
        />
      )}
      {startggId && (
        <Link
          className={styles.pageLink}
          href={tournamentLink(startggId)}
          aria-label={_(msg`Tournament page`)}
          title={_(msg`Tournament page`)}
        >
          <FaTrophy aria-hidden="true" />
        </Link>
      )}

      {loadConfirmation}
    </div>
  );
};
