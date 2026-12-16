import type { HomeData } from "@/hooks/home/useHomeData";
import type { UserEvent } from "@/types/user/UserEvent";

// A made-up logged-in player for the home page, in a dev build only
// (`/?user=1`): nobody can log in on a plain `bun dev`, and the page has to
// be looked at both ways.

const DAY = 24 * 60 * 60 * 1000;

const sampleEvent = (
  id: number,
  tournament: string,
  daysAgo: number,
  placement: number | null,
  numEntrants: number,
  seed: number,
): UserEvent => ({
  id: `sample-${id}`,
  name: "Ultimate Singles",
  slug: `tournament/sample-${id}/event/ultimate-singles`,
  startAt: Date.now() - daysAgo * DAY,
  day: Date.now() - daysAgo * DAY,
  numEntrants,
  isOnline: false,
  isCompleted: daysAgo > 0,
  videogameName: "Super Smash Bros. Ultimate",
  entrantId: `sample-entrant-${id}`,
  seed,
  placement,
  tournament: {
    id: `sample-${id}`,
    name: tournament,
    city: "Tokyo",
    state: null,
    countryCode: "JP",
    iconUrl: null,
  },
});

export const wantsHomeSample = () =>
  import.meta.env.DEV && new URLSearchParams(location.search).has("user");

export const getHomeSample = (): HomeData => ({
  user: { avatarUrl: null, gamerTag: "SamplePlayer", prefix: "SR" },
  total: 142,
  past: [
    sampleEvent(1, "Sample Major 12", 6, 5, 512, 9),
    sampleEvent(2, "Friday Night Weekly #88", 13, 1, 48, 2),
    sampleEvent(3, "Sample Regional: Winter", 27, 17, 256, 14),
  ],
  next: sampleEvent(4, "Sample Open 2027", -20, null, 190, 12),
  loading: false,
});
