import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import cn from "classnames";

import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { type MessageDescriptor } from "@lingui/core";

import { usePredictionStore } from "@/store/predictionStore";
import { ExportBar } from "@/components/predict/ExportBar/ExportBar";
import type { PredictionPalette } from "@/types/predict/PredictionPalette";
import { logError, logEvent, logWarning } from "@/utils/observability/log";
import { requestIdOf } from "@/utils/observability/requestId";
import { imageDate } from "@/utils/venueDate";

import styles from "./PredictionPreview.module.scss";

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

export type PredictionPreviewCache = {
  key: string;
  blob: Blob;
  url: string;
};

type Props = {
  cacheRef: RefObject<PredictionPreviewCache | null>;
};

const TAGLINES: MessageDescriptor[] = [
  msg`Consulting Master Hand...`,
  msg`Reading the tea leaves...`,
  msg`Polishing trophies...`,
  msg`Calculating upset odds...`,
  msg`Locking in picks...`,
  msg`Calling it for the record...`,
];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const PredictionPreview = ({ cacheRef }: Props) => {
  const { _, i18n } = useLingui();
  const tournamentName = usePredictionStore((s) => s.tournamentName);
  const eventName = usePredictionStore((s) => s.eventName);
  const tournamentDate = usePredictionStore((s) => s.tournamentDate);
  const tournamentIconUrl = usePredictionStore((s) => s.tournamentIconUrl);
  const predictions = usePredictionStore((s) => s.predictions);
  const palette = usePredictionStore((s) => s.colorPalette);

  const payload = {
    tournamentName,
    eventName,
    tournamentDate: imageDate(tournamentDate),
    tournamentIconUrl,
    palette,
    locale: i18n.locale,
    predictions: predictions.map((p) => ({
      id: p.id,
      name: p.name,
      prefix: p.prefix,
      country: p.country,
    })),
  };
  const predictionCount = predictions.length;
  const cacheKey = JSON.stringify(payload);
  const requestUrl = `/api/prediction-image?d=${base64urlEncode(cacheKey)}`;
  const styleVars = paletteToStyleVars(palette);

  const cached = cacheRef.current?.key === cacheKey ? cacheRef.current : null;

  const [imageUrl, setImageUrl] = useState<string | null>(cached?.url ?? null);
  const [blob, setBlob] = useState<Blob | null>(cached?.blob ?? null);
  const [error, setError] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [taglineIdx, setTaglineIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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

    const startedAt = performance.now();
    const exportContext = {
      export_surface: "predict" as const,
      export_format: "png" as const,
      prediction_count: predictionCount,
    };
    logEvent("graphic_export_start", exportContext);

    const generate = async () => {
      try {
        const res = await fetch(requestUrl);

        if (cancelled) return;
        if (!res.ok) {
          setError(true);
          logEvent("graphic_export_fail", {
            ...exportContext,
            failure_kind: "post_process",
            status: res.status,
            duration_ms: Math.round(performance.now() - startedAt),
          });
          // The payload is built by this client, so any non-2xx is a bug on
          // our side (a crashed function or a payload the server rejects).
          logError(
            new Error(`prediction image request failed with ${res.status}`),
            {
              area: "predict-render",
              status: res.status,
              request_id: requestIdOf(res),
              vercel_error: res.headers.get("x-vercel-error"),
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
        logEvent("graphic_export_fail", {
          ...exportContext,
          failure_kind: "query_error",
          duration_ms: Math.round(performance.now() - startedAt),
        });
        // A thrown fetch is a network condition (offline, blocked request),
        // not a server bug, so it stays a warning.
        logWarning("prediction image fetch threw", {
          area: "predict-render",
          error: err instanceof Error ? err.message : String(err),
        });
      }
    };

    generate();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, requestUrl, cacheRef, predictionCount]);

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

  const isLoading = !imageUrl && !error;
  useEffect(() => {
    if (!isLoading) return;
    if (prefersReducedMotion()) return;
    const id = setInterval(
      () => setTaglineIdx((i) => (i + 1) % TAGLINES.length),
      1700,
    );
    return () => clearInterval(id);
  }, [isLoading]);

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
              alt="Prediction graphic"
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
        <ExportBar blob={blob} />
      </>
    );
  }

  const visiblePredictions = predictions.slice(0, 8);

  return (
    <div className={styles.loading}>
      <div className={styles.loadingCard} style={styleVars}>
        <div className={styles.shimmer} aria-hidden="true" />
        <div className={styles.headerRow}>
          <span className={styles.eyebrow}>
            <Trans>Generating prediction</Trans>
          </span>
          <div className={styles.tagline} aria-live="polite">
            <span key={taglineIdx} className={styles.taglineText}>
              {_(TAGLINES[taglineIdx])}
            </span>
          </div>
        </div>
        <ol className={styles.predictionList}>
          {visiblePredictions.map((p, i) => (
            <li
              key={p.id}
              className={styles.predictionRow}
              style={{ animationDelay: `${120 + i * 90}ms` }}
            >
              <span
                className={cn(
                  styles.placement,
                  i === 0 && styles.gold,
                  i === 1 && styles.silver,
                  i === 2 && styles.bronze,
                )}
              >
                {i + 1}
              </span>
              <span className={styles.name}>
                {p.prefix && <span className={styles.prefix}>{p.prefix} </span>}
                {p.name}
              </span>
              <span className={styles.rowShine} aria-hidden="true" />
            </li>
          ))}
        </ol>
        <div className={styles.progressTrack} aria-hidden="true">
          <div className={styles.progressFill} />
        </div>
      </div>
    </div>
  );
};
