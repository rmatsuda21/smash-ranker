import { useEffect, useMemo, useRef, useState } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { type MessageDescriptor } from "@lingui/core";

import { Modal } from "@/components/shared/Modal/Modal";
import { TournamentUrlInput } from "@/components/shared/TournamentUrlInput/TournamentUrlInput";
import { TournamentIdentity } from "@/components/shared/TournamentIdentity/TournamentIdentity";
import { ToolLanding } from "@/components/shared/ToolLanding/ToolLanding";
import { FetchingState } from "@/components/shared/FetchingState/FetchingState";
import { usePredictionStore } from "@/store/predictionStore";
import { useFetchPredictionEntrants } from "@/hooks/predict/useFetchPredictionEntrants";
import { useToolEvents } from "@/hooks/user/useToolEvents";
import type { UserEvent } from "@/types/user/UserEvent";
import { logToolLinkClick } from "@/utils/analytics/toolLinkClick";
import { TOOL_LANDINGS } from "@/consts/toolLanding";
import { detectPlatformAndSlug, slugToUrl } from "@/consts/platforms";
import { decodeInvite } from "@/utils/predict/inviteCode";
import { InviteShareButton } from "@/components/predict/InviteShareButton/InviteShareButton";
import { PredictionWorkspace } from "@/components/predict/PredictionWorkspace/PredictionWorkspace";
import {
  PredictionPreview,
  type PredictionPreviewCache,
} from "@/components/predict/PredictionPreview/PredictionPreview";

import styles from "./PredictApp.module.scss";

const PREDICT_TAGLINES: MessageDescriptor[] = [
  msg`Talking to the bracket gods...`,
  msg`Pulling entrants...`,
  msg`Sharpening the seeds...`,
  msg`Hyping up the bracket...`,
  msg`Rounding up the squad...`,
  msg`Counting the contenders...`,
];

export const PredictApp = () => {
  const { _, i18n } = useLingui();
  const entrantPool = usePredictionStore((s) => s.entrantPool);
  const predictions = usePredictionStore((s) => s.predictions);
  const tournamentName = usePredictionStore((s) => s.tournamentName);
  const tournamentUrl = usePredictionStore((s) => s.tournamentUrl);
  const tournamentIconUrl = usePredictionStore((s) => s.tournamentIconUrl);
  const tournamentId = usePredictionStore((s) => s.tournamentId);
  const tournamentDate = usePredictionStore((s) => s.tournamentDate);
  const eventName = usePredictionStore((s) => s.eventName);
  const error = usePredictionStore((s) => s.error);
  const fetching = usePredictionStore((s) => s.fetching);
  const { fetchEntrants } = useFetchPredictionEntrants();

  // The user's tournaments still to come lead the URL field's list.
  const { events: ownEvents } = useToolEvents("upcoming");
  const loadFromField = (url: string, event?: UserEvent) => {
    if (event) logToolLinkClick("predict", "url_menu");
    void fetchEntrants(url);
  };

  // A tournament restored from storage: this is not a first visit.
  const [returning] = useState(() => {
    const { entrantPool, predictions } = usePredictionStore.getState();
    return entrantPool.length > 0 || predictions.length > 0;
  });

  const [previewOpen, setPreviewOpen] = useState(false);
  const previewCacheRef = useRef<PredictionPreviewCache | null>(null);

  const didAutoLoadRef = useRef(false);
  useEffect(() => {
    if (didAutoLoadRef.current) return;
    didAutoLoadRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const decoded = decodeInvite(params.get("d"));
    if (!decoded) return;

    if (
      tournamentUrl &&
      detectPlatformAndSlug(tournamentUrl)?.slug === decoded.slug
    )
      return;

    fetchEntrants(slugToUrl(decoded.platform, decoded.slug));
  }, [fetchEntrants, tournamentUrl]);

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

  const hasData = entrantPool.length > 0 || predictions.length > 0;

  if (!hasData) {
    return (
      <div className={styles.root}>
        <ToolLanding
          text={TOOL_LANDINGS.predict}
          events="upcoming"
          tool="predict"
          surface="predict"
          fetching={fetching}
          onLoad={(url) => fetchEntrants(url)}
        >
          <TournamentUrlInput
            onLoad={loadFromField}
            ownEvents={ownEvents}
            ownKind="upcoming"
            isFetching={fetching}
            inputId="predict-tournament-url"
            variant="pill"
            surface="predict"
          />
          {error && <p className={styles.error}>{error}</p>}
          {fetching && (
            <FetchingState
              mode="inline"
              heading={<Trans>Loading tournament</Trans>}
              taglines={PREDICT_TAGLINES}
            />
          )}
        </ToolLanding>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <TournamentIdentity
          className={styles.tournamentInfo}
          href={tournamentUrl}
          tournamentId={tournamentId}
          iconUrl={tournamentIconUrl}
          name={tournamentName}
          meta={tournamentMeta}
        />
        <TournamentUrlInput
          className={styles.urlInput}
          onLoad={loadFromField}
          ownEvents={ownEvents}
          ownKind="upcoming"
          isFetching={fetching}
          inputId="predict-tournament-url"
          variant="pill"
          surface="predict"
          placeholder={isNarrow ? _(msg`Paste URL`) : undefined}
        />
        <InviteShareButton className={styles.invite} />
      </header>

      {error && <p className={styles.error}>{error}</p>}

      <div
        className={cn(styles.workspace, fetching && styles.workspaceFetching)}
        aria-busy={fetching}
      >
        <PredictionWorkspace
          onGenerate={() => setPreviewOpen(true)}
          returning={returning}
        />

        {fetching && (
          <FetchingState
            mode="overlay"
            heading={<Trans>Loading tournament</Trans>}
            taglines={PREDICT_TAGLINES}
          />
        )}
      </div>

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        aria-label={_(msg`Preview`)}
      >
        <PredictionPreview cacheRef={previewCacheRef} />
      </Modal>
    </div>
  );
};
