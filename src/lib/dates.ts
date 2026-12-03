import { format, isValid, parseISO, startOfWeek } from "date-fns";

/** Parse a `YYYY-MM-DD` (or ISO) string as a local date without UTC shifting. */
export function parseISODate(value: string): Date {
  return parseISO(value);
}

/**
 * Format a `YYYY-MM-DD` string (or Date) for display.
 * Never uses UTC math — the string is interpreted in the user's local time.
 */
export function formatDate(
  value: string | Date | null | undefined,
  pattern = "d MMM yyyy",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? format(date, pattern) : "—";
}

/** Format a date as `YYYY-MM-DD` using local calendar values. */
export function toISODate(value: Date = new Date()): string {
  return format(value, "yyyy-MM-dd");
}

/** Monday-based ISO week start (local time), as `YYYY-MM-DD`. */
export function startOfWeekISO(value: Date = new Date()): string {
  return format(startOfWeek(value, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

/** Format a date as `YYYY-MM` using local calendar values. */
export function monthISO(value: Date = new Date()): string {
  return format(value, "yyyy-MM");
}

/** e.g. "Wed, 5 Nov" — used in page header subtitles. */
export function formatHeaderDate(value: Date = new Date()): string {
  return format(value, "EEE, d MMM");
}

/** e.g. "Wed, 5 Nov 2026". */
export function formatFullDate(value: string | Date | null | undefined): string {
  return formatDate(value, "EEE, d MMM yyyy");
}

/** e.g. "5 Nov" (short, no year). */
export function formatShortDate(value: string | Date | null | undefined): string {
  return formatDate(value, "d MMM");
}

/** Relative-ish label for a week range: "27 Oct – 2 Nov 2026". */
export function formatWeekRange(weekStartISO: string): string {
  const start = parseISO(weekStartISO);
  if (!isValid(start)) return "—";
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`;
}
