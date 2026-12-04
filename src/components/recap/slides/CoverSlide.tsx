import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import {
  FaArrowRotateLeft,
  FaArrowUpFromBracket,
  FaCheck,
  FaDownload,
  FaRegCopy,
  FaXmark,
} from "react-icons/fa6";

import { useRecapStory } from "@/components/recap/RecapStory/RecapStoryContext";
import { PREF_KEYS } from "@/consts/prefKeys";
import { PLAYER_TYPES } from "@/consts/recap/playerTypes";
import type { Recap } from "@/types/recap/Recap";
import type { ShareMethod } from "@/utils/analytics/events";
import { markExported } from "@/utils/analytics/markExported";
import { logEvent, logWarning } from "@/utils/observability/log";
import {
  COVER_HEIGHT,
  COVER_INTRO_SECONDS,
  COVER_WIDTH,
  drawRecapCover,
  loadRecapCoverAssets,
  renderRecapCoverImage,
  type RecapCoverAssets,
  type RecapCoverText,
} from "@/utils/recap/recapCover";
import {
  canShareImage,
  copyImageToClipboard,
} from "@/utils/social/clipboardImage";
import { downloadBlob, shareMethodFor } from "@/utils/top8/downloadBlob";
import { formatOrdinal } from "@/utils/user/ordinal";
import { getPref, setPref } from "@/utils/prefs";
import { getRenderAlts } from "@/utils/top8/characterCatalog";
import { getCharImgUrl } from "@/utils/top8/getCharImgUrl";

import styles from "../recap.module.scss";

const filenameFor = (tag: string, year: number) =>
  `${
    tag
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "player"
  }-recap-${year}.png`;

// The costume last picked for this character's cover, or the first.
const savedAlt = (characterId: string | null, alts: number[]): number => {
  const [id, alt] = (getPref(PREF_KEYS.RECAP_COVER_ALT) ?? "").split(":");
  const saved = Number(alt);
  return id === characterId && alts.includes(saved) ? saved : (alts[0] ?? 0);
};

// The slide people share: a magazine cover with the player as cover star.
// One painter draws it for the screen and for the shared image.
export const CoverSlide = ({ recap }: { recap: Recap }) => {
  const { _, i18n } = useLingui();
  const story = useRecapStory();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [assets, setAssets] = useState<RecapCoverAssets | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const [failed, setFailed] = useState(false);
  // Counts the tries, so "Try again" loads and draws once more.
  const [attempt, setAttempt] = useState(0);

  const mainId = recap.characters[0]?.id ?? null;
  // The other characters played, pictured down the side of the cover.
  const otherIds = useMemo(
    () => recap.characters.slice(1, 3).map((character) => character.id),
    [recap.characters],
  );
  const bestIconUrl = recap.bestRun?.iconUrl ?? null;
  // The cover star's costumes; the viewer picks one under the cover.
  const alts = useMemo(
    () => (mainId ? getRenderAlts(mainId, undefined) : []),
    [mainId],
  );
  const [alt, setAlt] = useState(() => savedAlt(mainId, alts));
  const pickAlt = (next: number) => {
    if (next === alt) return;
    setAlt(next);
    setPref(PREF_KEYS.RECAP_COVER_ALT, `${mainId}:${next}`);
  };
  // The layers play in once; a costume picked after that is drawn at once.
  const introPlayed = useRef(false);
  const locale = i18n.locale;

  const text = useMemo((): RecapCoverText => {
    const { year, wins, losses, winPercent, tournaments, top8, winStreak } =
      recap;
    const cities = recap.cities.length;
    const best = recap.bestRun;
    const upset = recap.upsets[0];
    const type =
      PLAYER_TYPES.find((entry) => entry.id === recap.type) ?? PLAYER_TYPES[0];

    const lines = [
      {
        figure: `${wins}–${losses}`,
        label: _(msg`Sets`),
        note: _(msg`${winPercent}% won`),
      },
      {
        figure: String(tournaments),
        label: tournaments === 1 ? _(msg`Tournament`) : _(msg`Tournaments`),
        note: cities > 1 ? _(msg`${cities} cities`) : null,
      },
      top8 > 0
        ? {
            figure: String(top8),
            label: top8 === 1 ? _(msg`Top 8 finish`) : _(msg`Top 8 finishes`),
            note: null,
          }
        : {
            figure: String(winStreak),
            label: _(msg`Set win streak`),
            note: null,
          },
    ];

    // The best tournament has a box of its own, with its icon.
    let feature: RecapCoverText["feature"] = null;
    if (best) {
      const place = formatOrdinal(best.placement, locale);
      const entrants = best.entrants;
      const date = new Date(best.startAt).toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
      });
      feature = {
        kicker: _(msg`Best run`),
        result: _(msg`${place} of ${entrants}`),
        name: best.name,
        detail: best.city ? `${date} · ${best.city}` : date,
      };
    }
    // A Japanese cover sets the biggest upset down the right edge.
    const seed = upset?.seed;
    const opponentSeed = upset?.opponentSeed;
    const vertical =
      upset && locale.startsWith("ja")
        ? _(msg`Seed ${seed} beat seed ${opponentSeed}`)
        : null;

    const typeName = _(type.name);

    return {
      feature,
      alsoLabel: _(msg`Also starring`),
      issue: _(msg`The year-end issue · ${year}`),
      number: `No. ${recap.player.userId}`,
      masthead: "RECAP",
      lines,
      vertical,
      typeLine: _(msg`${year} type — ${typeName}`),
      strap: _(msg`Cover star`),
      tag: recap.player.tag,
      site: "smash-ranker.app",
    };
  }, [recap, locale, _]);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    // The image made for the last costume must not be saved for this one.
    setBlob(null);
    loadRecapCoverAssets(mainId, text, alt, bestIconUrl, otherIds)
      .then((loaded) => {
        if (!cancelled) setAssets(loaded);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        logWarning("recap cover assets failed", {
          area: "recap",
          error: err instanceof Error ? err.message : String(err),
        });
        setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mainId, text, alt, bestIconUrl, otherIds, attempt]);

  // The layers play in on screen.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !assets) return;
    if (
      introPlayed.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      drawRecapCover(ctx, text, assets);
      return;
    }
    introPlayed.current = true;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const time = (now - start) / 1000;
      drawRecapCover(ctx, text, assets, time);
      if (time < COVER_INTRO_SECONDS) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [assets, text]);

  // The image to share, made ahead of the tap so the share sheet opens
  // straight from it.
  useEffect(() => {
    if (!assets) return;
    let cancelled = false;
    const startedAt = performance.now();
    setFailed(false);
    logEvent("graphic_export_start", {
      export_surface: "recap",
      export_format: "png",
    });
    renderRecapCoverImage(text, assets)
      .then((image) => {
        if (!cancelled) setBlob(image);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        logWarning("recap cover render failed", {
          area: "recap",
          error: err instanceof Error ? err.message : String(err),
        });
        logEvent("graphic_export_fail", {
          export_surface: "recap",
          export_format: "png",
          failure_kind: "render_threw",
          duration_ms: Math.round(performance.now() - startedAt),
        });
        setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [assets, text, attempt]);

  const file = useMemo(
    () =>
      blob
        ? new File([blob], filenameFor(recap.player.tag, recap.year), {
            type: "image/png",
          })
        : null,
    [blob, recap.player.tag, recap.year],
  );
  const canShare = file !== null && canShareImage(file);

  const logExport = (share_method: ShareMethod) => {
    logEvent("graphic_export_complete", {
      export_surface: "recap",
      export_format: "png",
      share_method,
    });
    markExported();
  };

  const handleShare = async () => {
    if (!file || !blob) return;
    try {
      await navigator.share({ files: [file] });
      logExport("share_sheet");
    } catch (err) {
      // Closing the share sheet is not an error.
      if (err instanceof DOMException && err.name === "AbortError") return;
      logWarning("recap cover share failed", {
        area: "recap",
        error: err instanceof Error ? err.message : String(err),
      });
      // The sheet did not open: save the image the other way.
      const outcome = await downloadBlob({
        blob,
        filename: file.name,
        mimeType: "image/png",
      });
      if (outcome !== "cancelled") logExport(shareMethodFor(outcome));
    }
  };
  const handleDownload = async () => {
    if (!blob || !file) return;
    const outcome = await downloadBlob({
      blob,
      filename: file.name,
      mimeType: "image/png",
    });
    if (outcome !== "cancelled") logExport(shareMethodFor(outcome));
  };
  const handleCopy = async () => {
    if (!blob) return;
    const result = await copyImageToClipboard(blob);
    if (result.ok) {
      logEvent("graphic_share", {
        export_surface: "recap",
        share_method: "clipboard",
      });
    }
    setCopyState(result.ok ? "copied" : "failed");
    window.setTimeout(() => setCopyState("idle"), 1600);
  };

  const saveLabel = _(msg`Save`);
  const replayLabel = _(msg`Replay`);
  const copyLabel =
    copyState === "copied"
      ? _(msg`Copied!`)
      : copyState === "failed"
        ? _(msg`Couldn't copy`)
        : _(msg`Copy`);

  return (
    <section className={cn(styles.slide, styles.gInk, styles.sum)}>
      <div className={styles.coverWrap}>
        <canvas
          ref={canvasRef}
          className={styles.cover}
          width={COVER_WIDTH}
          height={COVER_HEIGHT}
          role="img"
          aria-label={_(msg`Your recap as a magazine cover`)}
        />
      </div>
      {alts.length > 1 && mainId && (
        <div
          className={cn(styles.alts, styles.rise)}
          style={{ "--i": 2 } as CSSProperties}
          role="group"
          aria-label={_(msg`Costume`)}
        >
          {alts.map((option) => {
            const number = option + 1;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={option === alt}
                aria-label={_(msg`Costume ${number}`)}
                className={cn(option === alt && styles.altOn)}
                onClick={() => pickAlt(option)}
              >
                <img
                  src={getCharImgUrl({
                    characterId: mainId,
                    alt: option,
                    type: "stock",
                  })}
                  alt=""
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      )}
      <div
        className={cn(styles.btns, styles.rise)}
        style={{ "--i": 3 } as CSSProperties}
      >
        {/* One action in words (share, or save where the browser cannot
            share), the rest as round icons: four worded buttons in a row
            wrap onto two lines on a phone. */}
        {failed && !blob ? (
          // The image could not be made: the one thing to do is try again.
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => setAttempt((n) => n + 1)}
          >
            <Trans>Couldn't make the image. Try again</Trans>
          </button>
        ) : (
          <>
            {canShare ? (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handleShare}
              >
                <FaArrowUpFromBracket aria-hidden />
                <Trans>Share</Trans>
              </button>
            ) : (
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={!blob}
                onClick={handleDownload}
              >
                <FaDownload aria-hidden />
                <Trans>Save</Trans>
              </button>
            )}
            {canShare && (
              <button
                type="button"
                className={styles.btnIcon}
                disabled={!blob}
                onClick={handleDownload}
                aria-label={saveLabel}
                title={saveLabel}
              >
                <FaDownload aria-hidden />
              </button>
            )}
            <button
              type="button"
              className={styles.btnIcon}
              disabled={!blob}
              onClick={handleCopy}
              aria-label={copyLabel}
              title={copyLabel}
            >
              {copyState === "copied" ? (
                <FaCheck aria-hidden />
              ) : copyState === "failed" ? (
                <FaXmark aria-hidden />
              ) : (
                <FaRegCopy aria-hidden />
              )}
            </button>
          </>
        )}
        <button
          type="button"
          className={styles.btnIcon}
          onClick={story.replay}
          aria-label={replayLabel}
          title={replayLabel}
        >
          <FaArrowRotateLeft aria-hidden />
        </button>
      </div>
    </section>
  );
};
