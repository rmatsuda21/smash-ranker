// The tools keep a tournament's date as a moment and show its day in the
// viewer's timezone, so a raw start time reads as another day to someone far
// away: an event at 10:00 on the 21st in Tokyo is still the 20th in New York.
// What is kept instead is noon, viewer's time, on the day it starts where it
// is held.

// Tonamel gives no timezone or location. It is a Japanese service, so its
// events are dated in Japan time, as Hivee's are.
export const TONAMEL_TIMEZONE = "Asia/Tokyo";

// `startMs` moved to that noon. Unchanged with no timezone, or one the
// browser does not know: the day is then the viewer's.
export const venueDay = (
  startMs: number,
  timeZone: string | null | undefined,
): number => {
  if (!timeZone) return startMs;
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(startMs);
    const part = (type: string) =>
      Number(parts.find((entry) => entry.type === type)?.value);
    return new Date(part("year"), part("month") - 1, part("day"), 12).getTime();
  } catch {
    return startMs;
  }
};

// The same for start.gg's and Tonamel's times in seconds, as the ISO string
// the tools store. "" with no start time.
export const venueDate = (
  startSeconds: number | null | undefined,
  timeZone: string | null | undefined,
): string =>
  startSeconds
    ? new Date(venueDay(startSeconds * 1000, timeZone)).toISOString()
    : "";

// A stored date for the image functions, which read its day in UTC: noon UTC
// on the day the page shows.
export const imageDate = (date: string): string => {
  const shown = new Date(date);
  if (Number.isNaN(shown.getTime())) return "";
  return new Date(
    Date.UTC(shown.getFullYear(), shown.getMonth(), shown.getDate(), 12),
  ).toISOString();
};
