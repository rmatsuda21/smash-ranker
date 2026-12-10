import type { PlayerInfo } from "@/types/top8/Player";
import type { TournamentInfo } from "@/types/top8/Tournament";
import type { StudioDataset } from "@/types/studio/Studio";
import {
  createSamplePlayers,
  createSampleTeams,
} from "@/utils/top8/samplePlayers";
import {
  SAMPLE_DOUBLES_TOURNAMENT,
  SAMPLE_TOURNAMENT,
} from "@/utils/top8/sampleTournament";

// The made-up players a template is tried against: the ordinary case, and
// the ones that break layouts.

export type PreviewData = { players: PlayerInfo[]; tournament: TournamentInfo };

const COUNT = 32;

// The sample tournament has no icon; the site's own stands in, so a logo
// element has something to draw.
const WITH_ICON: TournamentInfo = {
  ...SAMPLE_TOURNAMENT,
  iconSrc: "/favicon.svg",
};

const LONG_TAGS = [
  "Kestrel The Unbroken",
  "xX_ShadowMonarch_Xx",
  "ウルトラスーパーデラックス",
  "TheLegendaryGrandmaster",
  "Bartholomew Fitzgerald",
  "ながいなまえのプレイヤー",
  "WWWWWWWWWWWWWWWW",
  "Maximilian von Hohenberg",
];

const LONG_PREFIXES = ["Riverside Esports Club", "NORTHWIND", "超長いチーム名"];

const build: Record<StudioDataset, () => PreviewData> = {
  sample: () => ({
    players: createSamplePlayers(COUNT),
    tournament: WITH_ICON,
  }),
  long: () => ({
    players: createSamplePlayers(COUNT).map((player, index) => {
      const gamerTag = LONG_TAGS[index % LONG_TAGS.length];
      return {
        ...player,
        gamerTag,
        name: gamerTag,
        prefix: LONG_PREFIXES[index % LONG_PREFIXES.length],
      };
    }),
    tournament: {
      ...WITH_ICON,
      tournamentName: "The Grand Riverside Invitational Championship 2026",
      eventName: "Super Smash Bros. Ultimate Singles",
    },
  }),
  bare: () => ({
    players: createSamplePlayers(COUNT).map((player) => ({
      ...player,
      prefix: "",
      country: "",
      twitter: "",
      characters: player.characters.slice(0, 1),
    })),
    tournament: SAMPLE_TOURNAMENT,
  }),
  crowded: () => {
    const players = createSamplePlayers(COUNT);
    return {
      players: players.map((player, index) => ({
        ...player,
        prefix: player.prefix || "RVR",
        twitter: player.twitter || "handle",
        // Each player also plays the next two players' characters.
        characters: [0, 1, 2].map(
          (step) => players[(index + step) % players.length].characters[0],
        ),
      })),
      tournament: WITH_ICON,
    };
  },
  doubles: () => ({
    players: createSampleTeams(COUNT / 2),
    tournament: { ...SAMPLE_DOUBLES_TOURNAMENT, iconSrc: WITH_ICON.iconSrc },
  }),
};

const cache = new Map<StudioDataset, PreviewData>();

/** The same arrays on every call, so a stage does not rebuild its players. */
export const getPreviewData = (dataset: StudioDataset): PreviewData => {
  let data = cache.get(dataset);
  if (!data) {
    data = build[dataset]();
    cache.set(dataset, data);
  }
  return data;
};
