import { rememberTournament } from "@/store/recentTournamentsStore";
import { preloadGraphicText } from "@/utils/fonts/graphicText";
import { hiveeEventDate } from "@/utils/hivee/date";
import { t } from "@lingui/core/macro";

import { useToast } from "@/components/Toast";
import { slugToUrl } from "@/consts/platforms";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import type {
  HiveeEntrant,
  HiveeEvent,
  HiveeProgram,
  HiveeStandingRow,
} from "@/types/hivee/Hivee";
import type { CharacerData, PlayerInfo } from "@/types/top8/Player";
import type { TournamentInfo } from "@/types/top8/Tournament";
import { getGameForHiveeContent } from "@/utils/games";
import {
  fetchHiveeCompletedMatches,
  fetchHiveeEntrants,
  fetchHiveeEvent,
  fetchHiveeStandings,
  resolveHiveeSlug,
} from "@/utils/hivee/api";
import { countHiveeCharacters, pickFinalProgram } from "@/utils/hivee/programs";
import {
  failureDetail,
  failureKindOf,
  LoadError,
  reportLoadFailure,
  isNetworkFailure,
} from "@/utils/loadError";
import { logEvent, logWarning } from "@/utils/observability/log";
import {
  beginTournamentLoad,
  isCurrentTournamentLoad,
} from "@/utils/top8/loadGuard";
import {
  saveTournamentImage,
  tournamentImageName,
} from "@/utils/top8/tournamentImages";
import {
  getPlacements,
  padPlayersWithBlanks,
} from "@/utils/top8/samplePlayers";
import { buildHiveeLineup } from "@/utils/hivee/lineup";
import { buildHiveeTeam } from "@/utils/hivee/teams";
import { getLineupNotice } from "@/utils/top8/lineupNotice";
import { noCharacters } from "@/utils/top8/playerCharacters";

// Hivee's images allow any origin, so the icon is fetched as it is and kept
// in IndexedDB like the other platforms' icons.
const storeIcon = async (
  imageUrl: string,
  name: string,
): Promise<string | undefined> => {
  try {
    return await saveTournamentImage({
      platform: "hivee",
      key: imageUrl,
      name,
      load: async () => {
        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }
        return response.blob();
      },
    });
  } catch (error) {
    if (!isNetworkFailure(error)) {
      logWarning("hivee image fetch failed", {
        area: "hivee-image-store",
        tournament_platform: "hivee",
        image_url: imageUrl,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return undefined;
  }
};

const toPlayers = (
  rows: HiveeStandingRow[],
  characters: Map<string, CharacerData[]>,
  entrants: Map<string, HiveeEntrant>,
): PlayerInfo[] => {
  const slotPlacements = getPlacements(rows.length);

  return rows.map((row, index) => {
    const name = row.display_name ?? "";
    return {
      id: row.participant_id,
      entrantId: row.participant_id,
      name,
      gamerTag: name,
      characters: characters.get(row.participant_id) ?? noCharacters(),
      // Someone still in the bracket has no placement yet.
      placement: row.placement ?? slotPlacements[index],
      prefix: undefined,
      twitter: undefined,
      country: undefined,
      // A team's matches are reported under the team, so the characters
      // found for it stay with its first player.
      ...buildHiveeTeam(row.participant_id, entrants),
    };
  });
};

const toTournamentInfo = (
  event: HiveeEvent,
  program: HiveeProgram,
  entrantCount: number,
  slug: string,
  iconSrc: string | undefined,
): TournamentInfo => ({
  tournamentName: event.title,
  eventName: program.title,
  date: hiveeEventDate(event) || new Date().toISOString(),
  location: {
    state: event.prefecture_name ?? "",
    country: event.country?.toUpperCase() ?? "",
  },
  entrants: entrantCount,
  url: slugToUrl("hivee", slug),
  iconSrc,
  startggId: event.id,
});

export const useFetchHivee = () => {
  const playerDispatch = usePlayerStore((state) => state.dispatch);
  const tournamentDispatch = useTournamentStore((state) => state.dispatch);
  const { showToast } = useToast();

  const fetchHivee = async (slug: string, playerCount: number = 8) => {
    const loadId = beginTournamentLoad();
    playerDispatch({ type: "FETCH_PLAYERS" });

    try {
      const { eventId, programId } = await resolveHiveeSlug(slug);
      const event = await fetchHiveeEvent(eventId);

      // A link to a qualifier loads the bracket its top finishers went on
      // to, whose standings are the event's final placements.
      const program = pickFinalProgram(event.programs, programId, {
        startedOnly: true,
      });
      if (!program) {
        throw new LoadError(
          t`This event has no bracket to load.`,
          "unsupported",
        );
      }

      // A community's icon is shared by all of its events, so it is saved
      // once under the community's name; a cover belongs to the event.
      const iconUrl = event.community.icon_url ?? event.cover_image_url;
      const iconName = event.community.icon_url
        ? tournamentImageName(event.community.name, "profile")
        : tournamentImageName(event.title, "banner");
      // Seeds are what order there is before the bracket starts, and decide
      // between players still in it while it is played. A finished bracket
      // needs the entrants only for who is on each team, so it loads
      // without them if that request fails.
      const entrantsRequest =
        program.state === "ended"
          ? fetchHiveeEntrants(eventId).catch((error) => {
              logWarning("hivee entrants fetch failed", {
                area: "ranker",
                tournament_platform: "hivee",
                failure_kind: failureKindOf(error),
                error: failureDetail(error),
              });
              return [];
            })
          : fetchHiveeEntrants(eventId);
      // Sent together: none of them waits on another's answer.
      const [standings, matches, entrants, iconSrc] = await Promise.all([
        fetchHiveeStandings(program.id),
        // Characters are a bonus: the graphic loads without them.
        fetchHiveeCompletedMatches(eventId).catch((error) => {
          logWarning("hivee matches fetch failed", {
            area: "ranker",
            tournament_platform: "hivee",
            failure_kind: failureKindOf(error),
            error: failureDetail(error),
          });
          return [];
        }),
        entrantsRequest,
        iconUrl ? storeIcon(iconUrl, iconName) : undefined,
      ]);
      if (!isCurrentTournamentLoad(loadId)) return;

      const { rows, lineup, entrantCount } = buildHiveeLineup(
        program,
        standings.rows,
        program.state === "ended" ? [] : entrants,
      );
      const entrantsById = new Map(
        entrants.map((entrant) => [entrant.id, entrant]),
      );

      // The placements cover every phase listed, so the characters do too.
      const phaseIds = new Set(
        standings.phases.map((phase) => phase.program_id),
      );
      phaseIds.add(program.id);
      const characters = countHiveeCharacters(
        matches.filter(
          (match) => match.program_id && phaseIds.has(match.program_id),
        ),
      );

      const players = toPlayers(
        rows.slice(0, playerCount),
        characters,
        entrantsById,
      );
      const tournamentInfo = toTournamentInfo(
        event,
        program,
        entrantCount,
        slug,
        iconSrc,
      );
      await preloadGraphicText(tournamentInfo, players);
      if (!isCurrentTournamentLoad(loadId)) return;

      tournamentDispatch(
        {
          type: "SET_TOURNAMENT_INFO",
          payload: tournamentInfo,
        },
        true,
      );
      const game = getGameForHiveeContent(program.content);
      if (game) tournamentDispatch({ type: "SET_GAME", payload: game.id });

      playerDispatch({
        type: "FETCH_PLAYERS_SUCCESS",
        payload: padPlayersWithBlanks(players, playerCount),
      });
      const notice = getLineupNotice(lineup);
      if (notice) showToast(notice, { variant: "info" });
      logEvent("tournament_load", {
        tournament_platform: "hivee",
        player_count: playerCount,
        lineup_source: lineup,
      });
      rememberTournament({
        platform: "hivee",
        slug,
        tournamentName: event.title,
        eventName: program.title,
        iconUrl: iconUrl ?? undefined,
        date: hiveeEventDate(event) || undefined,
      });
    } catch (error) {
      if (!isCurrentTournamentLoad(loadId)) return;
      const message =
        error instanceof Error
          ? error.message
          : t`Failed to fetch Hivee tournament`;
      // A private event or a mistyped link is the user's input, not a bug.
      // Hivee is called from the browser, so anything else is reported here:
      // no server function would see it.
      const failureKind = reportLoadFailure(
        "hivee tournament fetch failed",
        error,
        { area: "ranker", tournament_platform: "hivee" },
      );
      playerDispatch({ type: "FETCH_PLAYERS_FAIL", payload: message });
      showToast(message, { variant: "error" });
      logEvent("tournament_fetch_fail", {
        tournament_platform: "hivee",
        tournament_slug: slug,
        failure_kind: failureKind,
      });
    }
  };

  return { fetchHivee };
};
