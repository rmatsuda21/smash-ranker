import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import cn from "classnames";

import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { useResultsStore } from "@/store/resultsStore";
import { ResultsExportBar } from "@/components/results/ResultsExportBar/ResultsExportBar";
import type { PredictionPalette } from "@/types/predict/PredictionPalette";
import type { PlayerTournamentResults } from "@/types/results/PlayerTournamentResults";
import type {
  SetListLayout,
  SetListStyle,
} from "@/types/results/SetListDisplay";
import { logError, logEvent, logWarning } from "@/utils/observability/log";
import { requestIdOf } from "@/utils/observability/requestId";
import { imageDate } from "@/utils/venueDate";

import styles from "./ResultsPreview.module.scss";

const paletteToStyleVars = (palette: PredictionPalette): CSSProperties =>
  ({
    "--pg-bg-start": palette.bgGradientStart,
    "--pg-bg-end": palette.bgGradientEnd,
    "--pg-accent": palette.accent,
    "--pg-accent-bg": palette.accentRowBg,
    "--pg-text-1": palette.textPrimary,
    "--pg-text-2": palette.textSecondary,
    "--pg-text-muted": palette.textMuted,
    "--pg-text-foot": palette.textFooter,
    "--pg-border": palette.borderSubtle,
  }) as CSSProperties;

const base64urlEncode = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const RESULTS_IMAGE_ENDPOINT = "/api/results-image";

// Vercel answers 414 for URLs past roughly 32K characters. Stay well under
// that for GET; longer payloads are sent as POST.
const MAX_GET_PAYLOAD_LENGTH = 20_000;
// What api/_handlers/results-image.ts accepts for one side of a set (its
// MAX_CHARACTERS_PER_SIDE): a doubles team, or a player who went through
// their whole pocket, can have more, and the function refuses the payload.
const MAX_CHARACTERS_PER_SIDE = 4;

export type ResultsPreviewCache = {
  key: string;
  blob: Blob;
  url: string;
};

type Props = {
  cacheRef: RefObject<ResultsPreviewCache | null>;
};

const ordinal = (n: number): string => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
};

const buildPayload = (
  tournamentName: string,
  eventName: string,
  tournamentDate: string,
  tournamentIconUrl: string,
  tournamentCountry: string | null,
  numEntrants: number,
  palette: PredictionPalette,
  locale: string,
  player: PlayerTournamentResults,
  fallbackCharacters: Record<string, string | null>,
  display: { layout: SetListLayout; style: SetListStyle },
) => ({
  tournamentName,
  eventName,
  tournamentDate: imageDate(tournamentDate),
  tournamentIconUrl,
  tournamentCountry,
  numEntrants,
  palette,
  locale,
  player: {
    name: player.name,
    prefix: player.prefix,
    country: player.country,
    iconUrl: player.iconUrl,
    rankings: player.rankings,
    seed: player.seed,
    placement: player.placement,
    wins: player.wins,
    losses: player.losses,
  },
  fallbackCharacterId: fallbackCharacters[player.entrantId] ?? null,
  display,
  sets: player.sets.map((s) => ({
    id: s.id,
    fullRoundText: s.fullRoundText,
    scoreSelf: s.scoreSelf,
    scoreOpponent: s.scoreOpponent,
    didWin: s.didWin,
    isDQ: s.isDQ,
    upsetFactor: s.upsetFactor,
    phaseId: s.phaseId,
    phaseName: s.phaseName,
    selfCharacters: s.selfCharacters
      .slice(0, MAX_CHARACTERS_PER_SIDE)
      .map((c) => c.id),
    opponent: {
      name: s.opponent.name,
      prefix: s.opponent.prefix,
      country: s.opponent.country,
      topRanking: s.opponent.topRanking,
      seed: s.opponent.seed,
      placement: s.opponent.placement,
      characters: s.opponent.characters
        .slice(0, MAX_CHARACTERS_PER_SIDE)
        .map((c) => c.id),
      fallbackCharacterId: fallbackCharacters[s.opponent.id] ?? null,
    },
  })),
});

export const ResultsPreview = ({ cacheRef }: Props) => {
  const { _, i18n } = useLingui();
  const tournamentName = useResultsStore((s) => s.tournamentName);
  const eventName = useResultsStore((s) => s.eventName);
  const tournamentDate = useResultsStore((s) => s.tournamentDate);
  const tournamentIconUrl = useResultsStore((s) => s.tournamentIconUrl);
  const tournamentCountry = useResultsStore((s) => s.tournamentCountry);
  const numEntrants = useResultsStore((s) => s.numEntrants);
  const palette = useResultsStore((s) => s.colorPalette);
  const playerResults = useResultsStore((s) => s.playerResults);
  const fallbackCharacters = useResultsStore((s) => s.fallbackCharacters);
  const setListLayout = useResultsStore((s) => s.setListLayout);
  const setListStyle = useResultsStore((s) => s.setListStyle);
  const styleVars = paletteToStyleVars(palette);

  // Payload + serialized form are derived once per input change rather
  // than every render. The JSON.stringify is hot when the modal stays
  // open and the user clicks around behind it.
  const payload = useMemo(
    () =>
      playerResults
        ? buildPayload(
            tournamentName,
            eventName,
            tournamentDate,
            tournamentIconUrl,
            tournamentCountry,
            numEntrants,
            palette,
            i18n.locale,
            playerResults,
            fallbackCharacters,
            { layout: setListLayout, style: setListStyle },
          )
        : null,
    [
      setListLayout,
      setListStyle,
      playerResults,
      tournamentName,
      eventName,
      tournamentDate,
      tournamentIconUrl,
      tournamentCountry,
      numEntrants,
      palette,
      i18n.locale,
      fallbackCharacters,
    ],
  );
  const cacheKey = useMemo(
    () => (payload ? JSON.stringify(payload) : ""),
    [payload],
  );
  const encodedPayload = useMemo(
    () => (payload && cacheKey ? base64urlEncode(cacheKey) : ""),
    [payload, cacheKey],
  );

  const cached = cacheRef.current?.key === cacheKey ? cacheRef.current : null;

  const [imageUrl, setImageUrl] = useState<string | null>(cached?.url ?? null);
  const [blob, setBlob] = useState<Blob | null>(cached?.blob ?? null);
  const [error, setError] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const setCount = playerResults?.sets.length ?? 0;
  const entrantId = playerResults?.entrantId ?? null;
  const playerId = playerResults?.playerId ?? null;
  // Snapshot of identifying context for error/event logs. Lets reports
  // include the tournament URL + ids so issues can be reproduced (and so
  // upstream start.gg reports include the exact event + player).
  const tournamentUrl = useResultsStore((s) => s.tournamentUrl);
  const videogameId = useResultsStore((s) => s.videogameId);
  useEffect(() => {
    if (!encodedPayload) return;
    if (cacheRef.current?.key === cacheKey) {
      setBlob(cacheRef.current.blob);
      setImageUrl(cacheRef.current.url);
      setError(false);
      return;
    }

    let cancelled = false;
    setError(false);
    setImageUrl(null);
    setBlob(null);

    // `graphic_export_start` is fired by ResultsApp on modal-open (the
    // user-intent moment); we only emit `_fail` from here so the funnel
    // pairs cleanly without double-counting `_start`s.
    const startedAt = performance.now();
    const failContext = {
      export_surface: "results" as const,
      export_format: "png" as const,
      set_count: setCount,
      tournament_url: tournamentUrl,
      videogame_id: videogameId,
      entrant_id: entrantId,
      player_id: playerId,
    };

    const generate = async () => {
      try {
        // Short payloads go in the URL so the CDN can cache the PNG. A
        // player with many sets would exceed Vercel's URL limit, so those
        // are posted instead.
        const res =
          encodedPayload.length <= MAX_GET_PAYLOAD_LENGTH
            ? await fetch(`${RESULTS_IMAGE_ENDPOINT}?d=${encodedPayload}`)
            : await fetch(RESULTS_IMAGE_ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ d: encodedPayload }),
              });
        if (cancelled) return;
        if (!res.ok) {
          setError(true);
          logEvent("graphic_export_fail", {
            ...failContext,
            failure_kind: "post_process",
            status: res.status,
            duration_ms: Math.round(performance.now() - startedAt),
          });
          // The payload is built by this client, so any non-2xx is a bug on
          // our side (a crashed function or a payload the server rejects),
          // not bad user input. Report it as an error, not a warning.
          // The function says which field it refused (`{ error }`).
          const reason = await res
            .json()
            .then((body: { error?: unknown }) => String(body?.error ?? ""))
            .catch(() => "");
          logError(
            new Error(`results image request failed with ${res.status}`),
            {
              area: "results-render",
              status: res.status,
              reason: reason.slice(0, 200) || undefined,
              request_id: requestIdOf(res),
              vercel_error: res.headers.get("x-vercel-error"),
              tournament_url: tournamentUrl,
              videogame_id: videogameId,
              entrant_id: entrantId,
              player_id: playerId,
            },
          );
          return;
        }

        const result = await res.blob();
        if (cancelled) return;

        const url = URL.createObjectURL(result);

        if (cacheRef.current) {
          URL.revokeObjectURL(cacheRef.current.url);
        }
        cacheRef.current = { key: cacheKey, blob: result, url };

        setBlob(result);
        setImageUrl(url);
      } catch (err) {
        if (cancelled) return;
        setError(true);
        const message = err instanceof Error ? err.message : String(err);
        logEvent("graphic_export_fail", {
          ...failContext,
          failure_kind: "query_error",
          duration_ms: Math.round(performance.now() - startedAt),
        });
        logWarning("results image fetch threw", {
          area: "results-render",
          tournament_url: tournamentUrl,
          videogame_id: videogameId,
          entrant_id: entrantId,
          player_id: playerId,
          error: message,
        });
      }
    };

    generate();

    return () => {
      cancelled = true;
    };
  }, [
    cacheKey,
    encodedPayload,
    cacheRef,
    setCount,
    tournamentUrl,
    videogameId,
    entrantId,
    playerId,
  ]);

  useEffect(() => {
    if (!imageUrl) return;
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => setAtBottom(entry.isIntersecting),
      { root, threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [imageUrl]);

  if (!playerResults) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingCard} style={styleVars}>
          <p className={styles.loadingText}>
            <Trans>Select a player first.</Trans>
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingCard} style={styleVars}>
          <p className={styles.loadingText}>
            <Trans>Failed to generate image</Trans>
          </p>
        </div>
      </div>
    );
  }

  if (imageUrl) {
    return (
      <>
        <div className={styles.imageWrapper}>
          <div className={styles.scrollArea} ref={scrollRef}>
            <img
              className={styles.image}
              src={imageUrl}
              alt={_(msg`Tournament results graphic`)}
            />
            <div ref={sentinelRef} className={styles.scrollSentinel} />
          </div>
          <div
            className={cn(
              styles.scrollFade,
              atBottom && styles.scrollFadeHidden,
            )}
            aria-hidden="true"
          />
        </div>
        <ResultsExportBar blob={blob} />
      </>
    );
  }

  const buildSets = playerResults.sets.slice(0, 6);
  const { placement } = playerResults;
  const placementLabel = `${placement}${ordinal(placement)}`;

  return (
    <div className={styles.loading}>
      <div className={styles.loadingCard} style={styleVars}>
        <div className={styles.build} aria-hidden="true">
          <div
            className={styles.buildHeader}
            style={{ "--i": 0 } as CSSProperties}
          >
            <span className={styles.buildIcon} />
            <span className={styles.buildLines}>
              <span className={styles.buildLine} style={{ width: "70%" }} />
              <span className={styles.buildLine} style={{ width: "45%" }} />
            </span>
          </div>
          <div
            className={styles.buildPlayer}
            style={{ "--i": 1 } as CSSProperties}
          >
            <span className={styles.buildName}>
              {playerResults.prefix && (
                <span className={styles.buildPrefix}>
                  {playerResults.prefix}
                </span>
              )}
              {playerResults.name}
            </span>
            <span className={styles.buildPlacement}>{placementLabel}</span>
          </div>
          <ol className={styles.buildRows}>
            {buildSets.map((set, i) => (
              <li
                key={set.id}
                className={cn(
                  styles.buildRow,
                  set.didWin ? styles.buildRowWin : styles.buildRowLoss,
                )}
                style={{ "--i": i + 2 } as CSSProperties}
              >
                <span className={styles.buildChip} />
                <span
                  className={styles.buildLine}
                  style={{ width: `${48 + ((i * 17) % 30)}%` }}
                />
                <span className={styles.buildScore}>
                  {set.scoreSelf}-{set.scoreOpponent}
                </span>
              </li>
            ))}
          </ol>
          <div className={styles.buildScan} />
        </div>
      </div>
    </div>
  );
};
