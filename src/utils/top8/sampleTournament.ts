import { TournamentInfo } from "@/types/top8/Tournament";

/** The made-up tournament shown before one is loaded, and in template
 *  previews and goldens. */
export const SAMPLE_TOURNAMENT: TournamentInfo = {
  tournamentName: "Takibi #69",
  eventName: "Ultimate Singles",
  date: new Date(2026, 10, 21).toISOString(),
  location: {
    city: "Chiba",
    state: "Chiba",
    country: "JP",
  },
  entrants: 420,
  url: "https://start.gg/takibi-69",
  // A bonfire of our own, in `public/`: not a real tournament's logo.
  iconSrc: "/sample-tournament-icon.svg",
};

/** The same tournament's doubles event, for doubles templates. */
export const SAMPLE_DOUBLES_TOURNAMENT: TournamentInfo = {
  ...SAMPLE_TOURNAMENT,
  eventName: "Ultimate Doubles",
  entrants: 64,
};
