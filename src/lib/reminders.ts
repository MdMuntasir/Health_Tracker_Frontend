import { addDays, addMinutes, format, isSameDay, isValid, parseISO, startOfDay, subDays } from "date-fns";
import type { Reminder } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Type + recurrence vocabulary                                                */
/* -------------------------------------------------------------------------- */

export const REMINDER_TYPE_OPTIONS = [
  { value: "workout", label: "Workout" },
  { value: "water", label: "Water" },
  { value: "nutrition", label: "Nutrition" },
  { value: "sleep", label: "Sleep" },
  { value: "custom", label: "Custom" },
] as const;

export type ReminderTypeValue = (typeof REMINDER_TYPE_OPTIONS)[number]["value"];

export const REMINDER_TYPE_META: Record<ReminderTypeValue, { label: string }> = {
  workout: { label: "Workout" },
  water: { label: "Water" },
  nutrition: { label: "Nutrition" },
  sleep: { label: "Sleep" },
  custom: { label: "Custom" },
};

/**
 * The backend stores `reminder_type` verbatim. Older rows may use aliases like
 * "meal"; map those onto the five options the UI offers without losing their
 * visual identity.
 */
export function normalizeReminderType(value: string | null | undefined): ReminderTypeValue {
  const key = (value ?? "").trim().toLowerCase();
  switch (key) {
    case "workout":
    case "exercise":
      return "workout";
    case "water":
    case "hydration":
      return "water";
    case "nutrition":
    case "meal":
    case "food":
      return "nutrition";
    case "sleep":
    case "bedtime":
      return "sleep";
    default:
      return "custom";
  }
}

export function reminderTypeLabel(value: string | null | undefined): string {
  return REMINDER_TYPE_META[normalizeReminderType(value)].label;
}

export const RECURRENCE_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "weekdays", label: "Weekdays" },
  { value: "custom", label: "Custom" },
] as const;

export type RecurrencePattern = (typeof RECURRENCE_OPTIONS)[number]["value"];

export function normalizeRecurrencePattern(
  value: string | null | undefined,
): RecurrencePattern | null {
  const key = (value ?? "").trim().toLowerCase();
  if (key === "daily" || key === "weekly" || key === "weekdays" || key === "custom") {
    return key;
  }
  return null;
}

export function recurrenceLabel(value: string | null | undefined): string {
  const pattern = normalizeRecurrencePattern(value);
  return RECURRENCE_OPTIONS.find((option) => option.value === pattern)?.label ?? "Custom";
}

/* -------------------------------------------------------------------------- */
/* Local date/time parsing + formatting                                        */
/* -------------------------------------------------------------------------- */

/**
 * Parse a stored `remind_at` as a **local wall-clock** value. The backend stores
 * the string verbatim and the UI writes `YYYY-MM-DDTHH:mm` with no seconds or
 * timezone, so any trailing `Z`/offset is deliberately ignored rather than
 * shifting the clock.
 */
export function parseReminderDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const date = new Date(year, month - 1, day, hour, minute, 0, 0);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hour ||
      date.getMinutes() !== minute
    ) {
      return null;
    }
    return date;
  }

  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

export interface ReminderDateTimeParts {
  date: string;
  time: string;
}

/** Split a stored value into `<input type="date">` / `<input type="time">` values. */
export function splitReminderDateTime(value: string | null | undefined): ReminderDateTimeParts {
  const parsed = parseReminderDate(value);
  if (!parsed) return { date: "", time: "" };
  return { date: format(parsed, "yyyy-MM-dd"), time: format(parsed, "HH:mm") };
}

/** A friendly default for a new reminder: 30 minutes from now. */
export function defaultReminderDateTime(now: Date = new Date()): ReminderDateTimeParts {
  const target = addMinutes(now, 30);
  target.setSeconds(0, 0);
  return { date: format(target, "yyyy-MM-dd"), time: format(target, "HH:mm") };
}

/** Build the exact local ISO shape the API stores: `YYYY-MM-DDTHH:mm`. */
export function buildRemindAt(date: string, time: string): string {
  if (!date || !time) return "";
  return `${date}T${time}`;
}

function formatOneOffDate(date: Date, now: Date): string {
  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, addDays(now, 1))) return "Tomorrow";
  return format(date, date.getFullYear() === now.getFullYear() ? "EEE, d MMM" : "EEE, d MMM yyyy");
}

/**
 * Friendly clock chip:
 *   - one-off: "Today, 6:30 PM" / "Tomorrow, 8:00 AM"
 *   - daily:   "Every day, 12:30 PM"
 *   - weekly:  "Every Sunday, 7:00 PM"
 *   - weekdays:"Weekdays, 10:30 AM"
 *   - custom:  treated as one-off / unsupported, so it keeps a date label.
 */
export function formatReminderClockChip(reminder: Reminder, now: Date = new Date()): string | null {
  const date = parseReminderDate(reminder.remind_at);
  if (!date) return null;

  const time = format(date, "h:mm a");
  const pattern = normalizeRecurrencePattern(reminder.recurrence_pattern);

  if (reminder.recurring) {
    if (pattern === "daily") return `Every day, ${time}`;
    if (pattern === "weekly") return `Every ${format(date, "EEEE")}, ${time}`;
    if (pattern === "weekdays") return `Weekdays, ${time}`;
  }

  return `${formatOneOffDate(date, now)}, ${time}`;
}

/** The recurrence chip alongside the clock chip. */
export function formatReminderRecurrenceChip(reminder: Reminder): string {
  if (!reminder.recurring) return "One-time";
  return recurrenceLabel(reminder.recurrence_pattern);
}

export function reminderDescription(reminder: Reminder): string {
  const message = reminder.message?.trim();
  return message && message.length > 0 ? message : "No message added.";
}

/* -------------------------------------------------------------------------- */
/* Occurrence / overdue math                                                   */
/* -------------------------------------------------------------------------- */

/**
 * The most recent scheduled occurrence at or before `now`, never earlier than
 * the reminder's own `remind_at`. Returns `null` when the first occurrence is
 * still in the future or the timestamp is unusable.
 *
 * Recurrence semantics:
 *   - daily: same local time every day
 *   - weekly: same weekday + time as `remind_at`
 *   - weekdays: Mon–Fri at that time
 *   - custom (or unknown): one-off at `remind_at`
 */
export function getLatestOccurrence(reminder: Reminder, now: Date = new Date()): Date | null {
  const start = parseReminderDate(reminder.remind_at);
  if (!start) return null;
  if (start.getTime() > now.getTime()) return null;

  if (!reminder.recurring) return start;

  const pattern = normalizeRecurrencePattern(reminder.recurrence_pattern);
  if (!pattern || pattern === "custom") return start;

  const hour = start.getHours();
  const minute = start.getMinutes();
  const today = startOfDay(now);

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = subDays(today, offset);
    candidate.setHours(hour, minute, 0, 0);
    if (candidate.getTime() < start.getTime()) continue;
    if (candidate.getTime() > now.getTime()) continue;

    if (pattern === "daily") return candidate;
    if (pattern === "weekly" && candidate.getDay() === start.getDay()) return candidate;
    if (pattern === "weekdays" && candidate.getDay() !== 0 && candidate.getDay() !== 6) {
      return candidate;
    }
  }

  return null;
}

export function formatDueAgo(occurrence: Date, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - occurrence.getTime());
  if (diff < 60_000) return "Due just now";

  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `Due ${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Due ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Due ${days}d ago`;

  return `Due ${Math.floor(days / 7)}w ago`;
}

/**
 * Overdue means an active reminder's most recent occurrence has passed.
 * Inactive reminders never show an overdue badge.
 */
export function getReminderOverdueLabel(reminder: Reminder, now: Date = new Date()): string | null {
  if (!reminder.is_active) return null;
  const occurrence = getLatestOccurrence(reminder, now);
  if (!occurrence || occurrence.getTime() > now.getTime()) return null;
  return formatDueAgo(occurrence, now);
}

/* -------------------------------------------------------------------------- */
/* List helpers                                                                */
/* -------------------------------------------------------------------------- */

/** Active reminders first, then by scheduled time, undated last. */
export function sortReminders(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
    const aTime = a.remind_at ?? "9999-12-31T23:59";
    const bTime = b.remind_at ?? "9999-12-31T23:59";
    const byTime = aTime.localeCompare(bTime);
    return byTime !== 0 ? byTime : a.title.localeCompare(b.title);
  });
}

export type ReminderFilter = "all" | "active" | "inactive";

export interface ReminderCounts {
  all: number;
  active: number;
  inactive: number;
}

/** Counts always describe the complete list, never the filtered view. */
export function countReminders(reminders: Reminder[]): ReminderCounts {
  const active = reminders.filter((reminder) => reminder.is_active).length;
  return { all: reminders.length, active, inactive: reminders.length - active };
}

export function filterReminders(reminders: Reminder[], filter: ReminderFilter): Reminder[] {
  if (filter === "active") return reminders.filter((reminder) => reminder.is_active);
  if (filter === "inactive") return reminders.filter((reminder) => !reminder.is_active);
  return reminders;
}
