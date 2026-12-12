import { assetIdFromSrc } from "@/utils/assetSrc";
import { isNetworkFailure } from "@/utils/loadError";
import { logWarning } from "@/utils/observability/log";
import {
  isTournamentImageSrc,
  saveTournamentImage,
  tournamentImageName,
} from "@/utils/top8/tournamentImages";

type EventIcon = {
  platform: "startgg" | "hivee";
  iconUrl: string;
  // start.gg's image id or Hivee's URL: the key the ranker saves under, so
  // the two tools share one copy.
  iconKey: string;
  tournamentName: string;
};

// Saves a loaded event's icon to the image library and returns its address
// there, or null when there is none or it could not be saved (the thumbnail
// then draws the icon from its URL, as before).
export const saveEventIcon = async ({
  platform,
  iconUrl,
  iconKey,
  tournamentName,
}: EventIcon): Promise<string | null> => {
  if (!iconUrl || !iconKey) return null;
  try {
    return await saveTournamentImage({
      platform,
      key: iconKey,
      name: tournamentImageName(tournamentName, "profile"),
      load: async () => {
        // A copy the browser cached from a plain <img> has no CORS headers
        // and fails here: ask the network again before giving up.
        const response = await fetch(iconUrl).catch(() =>
          fetch(iconUrl, { cache: "reload" }),
        );
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }
        return response.blob();
      },
    });
  } catch (error) {
    if (!isNetworkFailure(error)) {
      logWarning("thumbnail event icon save failed", {
        area: "thumbnail-fetch",
        tournament_platform: platform,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return null;
  }
};

// Whether a loaded event's icon may take the logo's place: only when there
// is no logo, or the logo is an earlier event's icon. A logo the user
// uploaded stays through every load.
export const canReplaceLogo = (logo: string | null): boolean =>
  !logo || (!!assetIdFromSrc(logo) && isTournamentImageSrc(logo));
