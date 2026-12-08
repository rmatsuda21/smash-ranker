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
  FaXTwitter,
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
import { buildXIntent } from "@/utils/social/buildIntentUrl";
import {
  canShareImage,
  copyImageToClipboard,
} from "@/utils/social/clipboardImage";
import { downloadBlob, shareMethodFor } from "@/utils/top8/downloadBlob";
import { formatOrdinal } from "@/utils/user/ordinal";
import { isAndroid } from "@/utils/isAndroid";
import { isIOS } from "@/utils/isIOS";
import { getPref, setPref } from "@/utils/prefs";
import { GAMES } from "@/consts/games";
import { getCharacterGame, getRenderAlts } from "@/utils/top8/characterCatalog";
import { getCharacterCrop } from "@/utils/top8/getCharacterCrop";
import { getCostumeImgUrl } from "@/utils/top8/getCharImgUrl";

import styles from "../recap.module.scss";

const filenameFor = (tag: string, year: number) =>
  `${
    tag
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "player"
  }-recap-${year}.png`;

// Where a shared post sends people.
const RECAP_URL = "https://www.smash-ranker.app/recap";

// Whether the browser can hand an image and a text to the share sheet at once.
const canSharePost = (file: File, text: string): boolean => {
  if (typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [file], text });
  } catch {
    return false;
  }
};

// How many costumes the row shows at once; a longer one scrolls.
const ALTS_IN_VIEW = 8;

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
  // Set once the X button is tapped: whether the cover reached the clipboard.
  const [xPrompt, setXPrompt] = useState<{ copied: boolean } | null>(null);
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
  // A game with one icon per character (Rivals 2) shows each costume's
  // render, cut to the head by the character's crop.
  const mainGame = mainId ? getCharacterGame(mainId) : undefined;
  const showsRenders = !!mainGame && !GAMES[mainGame].hasCostumeIcons;
  // A long row scrolls sideways: bring the costume in use to its middle.
  const altsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = altsRef.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !on) return;
    const rowBox = row.getBoundingClientRect();
    const onBox = on.getBoundingClientRect();
    row.scrollLeft +=
      onBox.left - rowBox.left - (rowBox.width - onBox.width) / 2;
  }, [alt, alts]);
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
      // A second tap while the sheet is still opening (InvalidStateError,
      // "An earlier share has not yet completed"): the first one is on its
      // way, so nothing else is saved.
      if (err instanceof DOMException && err.name === "InvalidStateError")
        return;
      // A browser that will not open the sheet here (an in-app browser, an
      // old Safari) says NotAllowedError; anything else is worth hearing of.
      if (!(err instanceof DOMException && err.name === "NotAllowedError")) {
        logWarning("recap cover share failed", {
          area: "recap",
          error: err instanceof Error ? err.message : String(err),
        });
      }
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

  const onPhone = isIOS() || isAndroid();
  // A post on X, already written.
  const xPost = () => {
    const { year, wins, losses, tournaments } = recap;
    const typeName = _(
      (PLAYER_TYPES.find((entry) => entry.id === recap.type) ?? PLAYER_TYPES[0])
        .name,
    );
    const post = _(
      msg`My ${year} Smash recap: ${wins}–${losses} in sets across ${tournaments} tournaments. Player type: ${typeName}.`,
    );
    return `${post}\n\n${RECAP_URL} #SmashRanker`;
  };
  // On a phone the cover and the post go to the share sheet together: picked
  // there, X opens its composer with the image attached and the text written.
  // X's own composer link takes text only, and pasting an image into the X
  // app is not something every Android keyboard can do. The share has to be
  // the first thing the tap does, or the browser refuses it.
  const handlePostToX = async () => {
    const text = xPost();
    if (file && onPhone && canSharePost(file, text)) {
      try {
        await navigator.share({ files: [file], text });
        logExport("share_sheet");
        return;
      } catch (err) {
        // Closing the share sheet is not an error.
        if (err instanceof DOMException && err.name === "AbortError") return;
        logWarning("recap cover share to x failed", {
          area: "recap",
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    // Elsewhere (a computer, or a phone browser that cannot share files), in
    // two steps: the cover is copied and the page says what to do with it,
    // then a second tap opens X. In one step, X opened over the instruction
    // before anyone could read it.
    const result = blob ? await copyImageToClipboard(blob) : { ok: false };
    setXPrompt({ copied: result.ok });
  };
  const openX = () => {
    window.open(buildXIntent(xPost()), "_blank", "noopener,noreferrer");
    logEvent("graphic_share", { export_surface: "recap", share_method: "url" });
    setXPrompt(null);
  };

  const postLabel = _(msg`Post on X`);
  const backLabel = _(msg`Back`);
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
      {/* The instruction for X takes the costume row's place: the cover
          does not give up height for a row added under it. */}
      {!xPrompt && alts.length > 1 && mainId && (
        <div
          ref={altsRef}
          className={cn(
            styles.alts,
            styles.rise,
            showsRenders && styles.altsRenders,
            alts.length > ALTS_IN_VIEW && styles.altsLong,
          )}
          style={{ "--i": 2 } as CSSProperties}
          role="group"
          aria-label={_(msg`Costume`)}
          // A press between two costumes is not a tap on the story.
          onPointerDown={(event) => event.stopPropagation()}
          onWheel={(event) => {
            // A mouse wheel turns up and down: let it move the row too.
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX))
              event.currentTarget.scrollLeft += event.deltaY;
          }}
        >
          {alts.map((option) => {
            const number = option + 1;
            const crop = showsRenders
              ? getCharacterCrop(mainId, option)
              : undefined;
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
                  src={getCostumeImgUrl(mainId, option)}
                  style={
                    crop && {
                      transform: `translate(${crop.offset.x * crop.scale * 100}%, ${crop.offset.y * crop.scale * 100}%) scale(${crop.scale})`,
                    }
                  }
                  loading="lazy"
                  alt=""
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      )}
      {xPrompt && (
        <p className={styles.xNote} role="status">
          {xPrompt.copied ? (
            <Trans>
              <b>Cover copied.</b> Open X and paste it into your post.
            </Trans>
          ) : (
            <Trans>
              <b>Couldn't copy the cover.</b> Save it, then add it to your post.
            </Trans>
          )}
        </p>
      )}
      <div
        className={cn(styles.btns, styles.rise)}
        style={{ "--i": 3 } as CSSProperties}
      >
        {/* One action in words (share, or save where the browser cannot
            share), the rest as round icons: four worded buttons in a row
            wrap onto two lines on a phone. Each worded button has its own
            key, so one replaces another whole: on a page a browser has
            translated, changing a button's label in place leaves the old
            word behind. */}
        {xPrompt ? (
          <>
            <button
              key="open-x"
              type="button"
              className={styles.btnPrimary}
              onClick={openX}
            >
              <FaXTwitter aria-hidden />
              <Trans>Open X</Trans>
            </button>
            {!xPrompt.copied && (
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
              onClick={() => setXPrompt(null)}
              aria-label={backLabel}
              title={backLabel}
            >
              <FaXmark aria-hidden />
            </button>
          </>
        ) : failed && !blob ? (
          // The image could not be made: the one thing to do is try again.
          <button
            key="retry"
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
                key="share"
                type="button"
                className={styles.btnPrimary}
                onClick={handleShare}
              >
                <FaArrowUpFromBracket aria-hidden />
                <Trans>Share</Trans>
              </button>
            ) : (
              <button
                key="save"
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
              onClick={handlePostToX}
              aria-label={postLabel}
              title={postLabel}
            >
              <FaXTwitter aria-hidden />
            </button>
            {/* A phone copies through its share sheet, and the row has no
                room for a fifth button. */}
            {!onPhone && (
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
            )}
          </>
        )}
        {!xPrompt && (
          <button
            type="button"
            className={styles.btnIcon}
            onClick={story.replay}
            aria-label={replayLabel}
            title={replayLabel}
          >
            <FaArrowRotateLeft aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
};
