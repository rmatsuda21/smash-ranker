import { logExportComplete } from "@/utils/analytics/exportComplete";
import { useEffect, useState } from "react";
import { FaDownload } from "react-icons/fa6";
import { Trans, useLingui } from "@lingui/react/macro";

import { Button } from "@/components/shared/Button/Button";
import { Modal } from "@/components/shared/Modal/Modal";
import { Spinner } from "@/components/shared/Spinner/Spinner";
import { getAnimationSettings } from "@/consts/top8/animation";
import { useCanvasStore } from "@/store/canvasStore";
import { useTournamentStore } from "@/store/tournamentStore";
import {
  exportVideo,
  VideoExportUnsupportedError,
  type AnimationFormat,
  type VideoExportResult,
} from "@/utils/top8/animation/exportVideo";
import { downloadBlob, shareMethodFor } from "@/utils/top8/downloadBlob";
import { logError, logEvent } from "@/utils/observability/log";

import styles from "./VideoExportModal.module.scss";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  filename: string;
  /** What to make, chosen in the export panel. Null while the browser's
   *  formats are still being found out. */
  format: AnimationFormat | null;
  /** The longer side, in pixels. */
  side: number;
  fps: number;
};

type State =
  | { status: "loading"; progress: number }
  | { status: "ready"; result: VideoExportResult; url: string }
  | { status: "unsupported" }
  | { status: "error" };

const FORMAT_LABELS: Record<AnimationFormat, string> = {
  mp4: "MP4",
  webm: "WebM",
  gif: "GIF",
};

const formatSize = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;

/**
 * Makes the animated graphic as a video or GIF, plays it and offers the
 * file. It is made when the modal opens, so the file is there before the button
 * is tapped, as the share sheet needs.
 */
export const VideoExportModal = ({
  isOpen,
  onClose,
  filename,
  format,
  side,
  fps,
}: Props) => {
  const { t } = useLingui();
  const stageRef = useCanvasStore((state) => state.stageRef);
  const tournamentUrl = useTournamentStore((s) => s.info.url ?? null);
  const [state, setState] = useState<State>({ status: "loading", progress: 0 });
  useEffect(() => {
    if (!isOpen || !stageRef || !format) return;

    const controller = new AbortController();
    let createdUrl: string | null = null;
    const startedAt = performance.now();
    setState({ status: "loading", progress: 0 });
    logEvent("graphic_export_start", {
      export_surface: "ranker",
      export_format: format,
      tournament_url: tournamentUrl,
    });

    exportVideo({
      stage: stageRef,
      format,
      maxSide: side,
      fps,
      settings: getAnimationSettings(useCanvasStore.getState().design),
      signal: controller.signal,
      onProgress: (progress) => setState({ status: "loading", progress }),
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        createdUrl = URL.createObjectURL(result.blob);
        setState({ status: "ready", result, url: createdUrl });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const unsupported = error instanceof VideoExportUnsupportedError;
        if (!unsupported) {
          logError(error, {
            area: "export",
            surface: "ranker",
            export_format: format,
          });
        }
        logEvent("graphic_export_fail", {
          export_surface: "ranker",
          export_format: format,
          tournament_url: tournamentUrl,
          failure_kind: unsupported ? "unsupported" : "render_threw",
          duration_ms: Math.round(performance.now() - startedAt),
        });
        setState({ status: unsupported ? "unsupported" : "error" });
      });

    return () => {
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [isOpen, stageRef, tournamentUrl, format, side, fps]);

  const handleDownload = async () => {
    if (state.status !== "ready") return;
    const { result } = state;
    const outcome = await downloadBlob({
      blob: result.blob,
      filename: `${filename || "ranker"}.${result.extension}`,
      mimeType: result.mimeType,
    });
    if (outcome === "cancelled") return;
    logExportComplete({
      export_surface: "ranker",
      export_format: result.extension,
      tournament_url: tournamentUrl,
      share_method: shareMethodFor(outcome),
      duration_ms: result.renderMs,
      size_kb: Math.round(result.blob.size / 1000),
      export_width: result.width,
      export_fps: result.fps,
    });
  };

  const percent =
    state.status === "loading" ? Math.round(state.progress * 100) : 0;
  return (
    <Modal isOpen={isOpen} onClose={onClose} aria-label={t`Animation preview`}>
      <div className={styles.container}>
        <div className={styles.previewArea}>
          {state.status === "loading" && (
            <div className={styles.placeholder}>
              <Spinner size={48} />
              <p className={styles.placeholderText} role="status">
                <Trans>Rendering... {percent}%</Trans>
              </p>
            </div>
          )}
          {state.status === "unsupported" && (
            <div className={styles.placeholder}>
              <p className={styles.placeholderText}>
                <Trans>
                  This browser cannot make this kind of video. Try another
                  format.
                </Trans>
              </p>
            </div>
          )}
          {state.status === "error" && (
            <div className={styles.placeholder}>
              <p className={styles.placeholderText}>
                <Trans>Failed to make the animation</Trans>
              </p>
            </div>
          )}
          {state.status === "ready" &&
            (state.result.extension === "gif" ? (
              <img className={styles.video} src={state.url} alt="" />
            ) : (
              <video
                className={styles.video}
                src={state.url}
                autoPlay
                loop
                muted
                playsInline
                controls
              />
            ))}
        </div>
        {state.status === "ready" && (
          <p className={styles.details}>
            {state.result.width} × {state.result.height} ·{" "}
            {FORMAT_LABELS[state.result.extension]} ·{" "}
            {state.result.duration.toFixed(1)} s ·{" "}
            {formatSize(state.result.blob.size)}
          </p>
        )}
        <div className={styles.actions}>
          <Button
            variant="solid"
            onClick={handleDownload}
            disabled={state.status !== "ready"}
          >
            <FaDownload />
            <Trans>Download</Trans>
          </Button>
        </div>
      </div>
    </Modal>
  );
};
