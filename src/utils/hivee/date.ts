import type { HiveeEvent } from "@/types/hivee/Hivee";
import { venueDay } from "@/utils/venueDate";

// Hivee gives times in UTC and no timezone. It is a Japanese service, so an
// event in Japan, or with no country (online, venue undecided), is on Japan
// time. Null for an event somewhere else: its days are then the viewer's.
export const hiveeTimezone = (
  event: Pick<HiveeEvent, "country">,
): string | null =>
  event.country === null || event.country === "jp" ? "Asia/Tokyo" : null;

// The event's start as the date the tools store (see venueDate.ts): its day
// is the one it is held on in Japan. "" when Hivee has no start time.
export const hiveeEventDate = (
  event: Pick<HiveeEvent, "country" | "starts_at">,
): string => {
  const start = new Date(event.starts_at ?? "").getTime();
  if (Number.isNaN(start)) return "";
  return new Date(venueDay(start, hiveeTimezone(event))).toISOString();
};
