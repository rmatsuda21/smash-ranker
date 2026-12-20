import { useEffect, useMemo, useRef, useState } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { type MessageDescriptor } from "@lingui/core";

import { Modal } from "@/components/shared/Modal/Modal";
import { TournamentUrlInput } from "@/components/shared/TournamentUrlInput/TournamentUrlInput";
import { ToolLanding } from "@/components/shared/ToolLanding/ToolLanding";
import { RESULTS_TOUR_TARGET } from "@/consts/results/tour";
import { TOOL_LANDINGS } from "@/consts/toolLanding";
import { FetchingState } from "@/components/shared/FetchingState/FetchingState";
import { RefreshButton } from "@/components/shared/RefreshButton/RefreshButton";
import { TournamentIdentity } from "@/components/shared/TournamentIdentity/TournamentIdentity";
import { useResultsStore } from "@/store/resultsStore";
import { useFetchResultsEntrantPool } from "@/hooks/results/useFetchResultsEntrantPool";
import { useFetchPlayerResults } from "@/hooks/results/useFetchPlayerResults";
import { useFetchPlayerFallbackCharacter } from "@/hooks/results/useFetchPlayerFallbackCharacter";
import { useToolEvents } from "@/hooks/user/useToolEvents";
import type { UserEvent } from "@/types/user/UserEvent";
import { logToolLinkClick } from "@/utils/analytics/toolLinkClick";
import { ResultsWorkspace } from "@/components/results/ResultsWorkspace/ResultsWorkspace";
import {
  ResultsPreview,
  type ResultsPreviewCache,
} from "@/components/results/ResultsPreview/ResultsPreview";
import {
  allFallbacksLoaded,
  getEntrantsNeedingFallback,
  hasFallbackEntry,
} from "@/utils/results/fallbackCharacters";
import { logEvent } from "@/utils/observability/log";
import { forgetLoads } from "@/utils/startgg/loadCache";
import {
  clearToolLink,
  readToolLink,
  toolLinkUrl,
} from "@/utils/user/toolLinks";

import styles from "./ResultsApp.module.scss";

// What this tool can load; the URL field offers recent tournaments from
// these only.
const EVENT_PLATFORMS = ["startgg", "hivee"] as const;

const POOL_TAGLINES: MessageDescriptor[] = [
  msg`Asking very nicely...`,
  msg`Finding everyone who showed up...`,
  msg`Checking who actually made it past pools...`,
  msg`Reading the bracket upside down...`,
  msg`Counting the DQs so you don't have to...`,
  msg`Looking for the guy who entered as "test"...`,
];

const PLAYER_TAGLINES: MessageDescriptor[] = [
  msg`Rewatching every set at 2x speed...`,
  msg`Counting the stocks. All of them...`,
  msg`Figuring out who got sent to losers...`,
  msg`Checking if the seed was fair...`,
  msg`Deciding which loss was "actually close"...`,
  msg`Looking for the game 5 last stock...`,
];

export const ResultsApp = () => {
  const tournamentName = useResultsStore((s) => s.tournamentName);
  const eventName = useResultsStore((s) => s.eventName);
  const tournamentDate = useResultsStore((s) => s.tournamentDate);
  const tournamentUrl = useResultsStore((s) => s.tournamentUrl);
  const tournamentIconUrl = useResultsStore((s) => s.tournamentIconUrl);
  const tournamentId = useResultsStore((s) => s.tournamentId);
  const entrantPool = useResultsStore((s) => s.entrantPool);
  const error = useResultsStore((s) => s.error);
  const fetchingPool = useResultsStore((s) => s.fetchingPool);
  const fetchingResults = useResultsStore((s) => s.fetchingResults);
  const playerResults = useResultsStore((s) => s.playerResults);
  const dispatch = useResultsStore((s) => s.dispatch);

  const { fetchEntrants } = useFetchResultsEntrantPool();
  const { fetchPlayerResults } = useFetchPlayerResults();
  const { fetchFallback } = useFetchPlayerFallbackCharacter();
  const videogameId = useResultsStore((s) => s.videogameId);
  const fallbackCharacters = useResultsStore((s) => s.fallbackCharacters);
  const { _, i18n } = useLingui();

  // A tournament restored from storage: this is not a first visit.
  const [returning] = useState(
    () => useResultsStore.getState().entrantPool.length > 0,
  );

  const [previewOpen, setPreviewOpen] = useState(false);
  const previewCacheRef = useRef<ResultsPreviewCache | null>(null);

  // Auto-fetch results when a persisted entrant is selected without results yet
  // (e.g. on first load after refresh). Triggered once per selection change.
  const lastFetchedRef = useRef<string | null>(null);
  const selectedEntrantId = useResultsStore((s) => s.selectedEntrantId);
  useEffect(() => {
    if (!selectedEntrantId) {
      // So the same player can be selected again after a new pool load.
      lastFetchedRef.current = null;
      return;
    }
    if (playerResults?.entrantId === selectedEntrantId) {
      lastFetchedRef.current = selectedEntrantId;
      return;
    }
    if (lastFetchedRef.current === selectedEntrantId) return;
    if (fetchingResults) return;
    lastFetchedRef.current = selectedEntrantId;
    fetchPlayerResults(selectedEntrantId);
  }, [selectedEntrantId, playerResults, fetchingResults, fetchPlayerResults]);

  // Arriving from a "Recap" link (home page, profile): load that event and
  // the linked player's results together. The selection is dropped again if
  // the player turns out not to be in the event.
  const didAutoLoadRef = useRef(false);
  useEffect(() => {
    if (didAutoLoadRef.current) return;
    didAutoLoadRef.current = true;
    const link = readToolLink();
    if (!link) return;
    clearToolLink();

    void fetchEntrants(toolLinkUrl(link.slug), {
      selectEntrantId: link.entrantId ?? undefined,
    });
  }, [fetchEntrants]);

  // Fan out fallback-character fetches only for entrants whose fallback
  // would actually be rendered — i.e. those with at least one set where
  // their side's character list is empty. When every set has recorded
  // selections, no network call fires and the gate below is satisfied
  // immediately.
  useEffect(() => {
    if (!videogameId || !playerResults) return;
    const needs = getEntrantsNeedingFallback(playerResults);
    if (needs.size === 0) return;
    const playerIdByEntrant = new Map<string, string | undefined>();
    playerIdByEntrant.set(playerResults.entrantId, playerResults.playerId);
    for (const set of playerResults.sets) {
      if (!set.opponent.id || playerIdByEntrant.has(set.opponent.id)) continue;
      playerIdByEntrant.set(set.opponent.id, set.opponent.playerId);
    }
    for (const entrantId of needs) {
      if (hasFallbackEntry(fallbackCharacters, entrantId)) continue;
      fetchFallback(entrantId, videogameId, playerIdByEntrant.get(entrantId));
    }
  }, [playerResults, videogameId, fallbackCharacters, fetchFallback]);

  // Gate the Generate button until every entrant we care about has a
  // resolved fallback entry — otherwise the rendered PNG would miss
  // grayscale icons for opponents whose lookup hasn't finished.
  const fallbacksReady = useMemo(
    () => allFallbacksLoaded(playerResults, fallbackCharacters, videogameId),
    [playerResults, fallbackCharacters, videogameId],
  );

  const handleSelect = (id: string) => {
    dispatch({ type: "SELECT_ENTRANT", payload: id });
    lastFetchedRef.current = id;
    fetchPlayerResults(id);
  };

  const handleGenerate = () => {
    if (!playerResults) return;
    setPreviewOpen(true);
    // Single `_start` event per export attempt — fired here at the
    // intent moment (modal open) and paired with the `_complete`/`_fail`
    // events emitted by ResultsPreview / ResultsExportBar. Carries the
    // start.gg identifiers so the funnel breakdown can isolate problem
    // tournaments/players.
    logEvent("graphic_export_start", {
      export_surface: "results",
      export_format: "png",
      set_count: playerResults.sets.length,
      tournament_url: useResultsStore.getState().tournamentUrl,
      videogame_id: videogameId,
      entrant_id: playerResults.entrantId,
      player_id: playerResults.playerId ?? null,
    });
  };

  const hasData = entrantPool.length > 0;

  // The user's own tournaments lead the URL field's list, and one of them
  // opens on their own run.
  const { events: ownEvents } = useToolEvents("past");
  const loadFromField = (url: string, event?: UserEvent) => {
    if (event) logToolLinkClick("recap", "url_menu");
    void fetchEntrants(url, {
      selectEntrantId: event?.entrantId ?? undefined,
    });
  };

  // The event again from its platform, on the player whose run is open.
  const refresh = () => {
    logEvent("tournament_refresh", { surface: "results" });
    forgetLoads();
    void fetchEntrants(tournamentUrl, {
      selectEntrantId: selectedEntrantId ?? undefined,
    });
  };

  const formattedDate = useMemo(() => {
    if (!tournamentDate) return "";
    const date = new Date(tournamentDate);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(i18n.locale, { dateStyle: "medium" }).format(
      date,
    );
  }, [tournamentDate, i18n.locale]);
  const tournamentMeta = [eventName, formattedDate].filter(Boolean).join(" · ");

  // On a phone the field shares the toolbar row with the tournament until it
  // is focused, and only has room for a couple of words.
  const isNarrow = window.matchMedia("(max-width: 768px)").matches;

  if (!hasData) {
    return (
      <div className={styles.root}>
        <ToolLanding
          text={TOOL_LANDINGS.results}
          events="past"
          tool="recap"
          surface="results"
          fetching={fetchingPool}
          // One of the user's own events opens on their own run.
          onLoad={(url, event) =>
            void fetchEntrants(url, {
              selectEntrantId: event?.entrantId ?? undefined,
            })
          }
        >
          <TournamentUrlInput
            onLoad={loadFromField}
            ownEvents={ownEvents}
            isFetching={fetchingPool}
            inputId="results-tournament-url"
            variant="pill"
            surface="results"
            platforms={EVENT_PLATFORMS}
            placeholder={_(msg`https://start.gg/tournament/.../event/...`)}
          />
          {error && <p className={styles.error}>{error}</p>}
          {fetchingPool && (
            <FetchingState
              mode="inline"
              heading={<Trans>Loading tournament</Trans>}
              taglines={POOL_TAGLINES}
            />
          )}
        </ToolLanding>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div
          className={styles.tournamentSlot}
          data-tour={RESULTS_TOUR_TARGET.TOURNAMENT}
        >
          <TournamentIdentity
            className={styles.tournamentInfo}
            href={tournamentUrl}
            tournamentId={tournamentId}
            iconUrl={tournamentIconUrl}
            name={tournamentName}
            meta={tournamentMeta}
          />
          {tournamentUrl && (
            <RefreshButton
              label={_(msg`Refresh results`)}
              busy={fetchingPool || fetchingResults}
              onRefresh={refresh}
            />
          )}
        </div>
        <TournamentUrlInput
          className={styles.urlInput}
          onLoad={loadFromField}
          ownEvents={ownEvents}
          isFetching={fetchingPool}
          inputId="results-tournament-url"
          variant="pill"
          surface="results"
          platforms={EVENT_PLATFORMS}
          placeholder={isNarrow ? _(msg`Paste URL`) : undefined}
        />
      </header>

      {error && <p className={styles.error}>{error}</p>}

      <div
        className={cn(
          styles.workspace,
          fetchingPool && styles.workspaceFetching,
        )}
        aria-busy={fetchingPool}
      >
        <ResultsWorkspace
          returning={returning}
          onSelectEntrant={handleSelect}
          onGenerate={handleGenerate}
          fetchingResults={fetchingResults}
          playerResults={playerResults}
          fallbacksReady={fallbacksReady}
          playerTaglines={PLAYER_TAGLINES}
        />

        {fetchingPool && (
          <FetchingState
            mode="overlay"
            heading={<Trans>Loading tournament</Trans>}
            taglines={POOL_TAGLINES}
          />
        )}
      </div>

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        aria-label={_(msg`Preview`)}
      >
        <ResultsPreview cacheRef={previewCacheRef} />
      </Modal>
    </div>
  );
};
