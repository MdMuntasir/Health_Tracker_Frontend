import { useCallback, useEffect, useState } from "react";
import type { Reminder } from "@/types/api";
import { getLatestOccurrence, normalizeReminderType, reminderTypeLabel } from "@/lib/reminders";

/* -------------------------------------------------------------------------- */
/* Permission helpers                                                          */
/* -------------------------------------------------------------------------- */

export type NotificationSupport = NotificationPermission | "unsupported";

export function getNotificationPermission(): NotificationSupport {
  if (typeof window === "undefined" || typeof window.Notification === "undefined") {
    return "unsupported";
  }
  return window.Notification.permission;
}

export function isNotificationSupported(): boolean {
  return getNotificationPermission() !== "unsupported";
}

/**
 * Ask the browser only when the user explicitly opts in. Denied stays denied
 * (browsers ignore repeat prompts); unsupported degrades to in-app alerts.
 */
export async function requestNotificationPermission(): Promise<NotificationSupport> {
  const current = getNotificationPermission();
  if (current === "unsupported" || current === "granted" || current === "denied") return current;

  try {
    return await window.Notification.requestPermission();
  } catch {
    return getNotificationPermission();
  }
}

/** Live permission state, refreshed when the tab regains focus. */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationSupport>(getNotificationPermission);

  useEffect(() => {
    const sync = () => setPermission(getNotificationPermission());
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const request = useCallback(async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    return next;
  }, []);

  return {
    permission,
    supported: permission !== "unsupported",
    request,
  };
}

/* -------------------------------------------------------------------------- */
/* Occurrence delivery                                                         */
/* -------------------------------------------------------------------------- */

/** Keep checking while the app is open. */
export const REMINDER_CHECK_INTERVAL_MS = 5_000;

/**
 * A reminder may fire if its scheduled occurrence passed recently. This grace
 * window prevents a page opened hours later from replaying old reminders, while
 * still allowing a short-lived tab sleep to deliver the nudge.
 */
export const REMINDER_NOTIFICATION_GRACE_MS = 5 * 60 * 1000;

const FIRED_STORAGE_KEY = "health-tracker:reminder-fired";
const FIRED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const FIRED_MAX_ENTRIES = 300;

/** `firedKey -> ISO timestamp when it was delivered`. */
type FiredState = Record<string, string>;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readFiredState(): FiredState {
  const store = storage();
  if (!store) return {};
  try {
    const raw = store.getItem(FIRED_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};

    const result: FiredState = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string") result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

function pruneFiredState(state: FiredState, now: Date): FiredState {
  const cutoff = now.getTime() - FIRED_RETENTION_MS;
  const entries = Object.entries(state)
    .filter(([, firedAt]) => {
      const time = Date.parse(firedAt);
      return Number.isFinite(time) && time >= cutoff;
    })
    .sort(([, a], [, b]) => Date.parse(b) - Date.parse(a))
    .slice(0, FIRED_MAX_ENTRIES);

  return Object.fromEntries(entries);
}

export function writeFiredState(state: FiredState): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(FIRED_STORAGE_KEY, JSON.stringify(pruneFiredState(state, new Date())));
  } catch {
    // Private mode / quota errors must never break the page.
  }
}

export interface DueReminder {
  reminder: Reminder;
  key: string;
  occurrence: Date;
}

function firedKey(reminderId: string, occurrence: Date): string {
  return `${reminderId}@${occurrence.toISOString()}`;
}

/**
 * Find active reminders whose latest occurrence has just passed and which have
 * not been delivered yet. Using the occurrence timestamp in the key lets daily
 * reminders fire once each day without ever repeating within a day.
 */
export function collectDueReminders(
  reminders: Reminder[],
  now: Date,
  fired: FiredState,
): DueReminder[] {
  const due: DueReminder[] = [];

  for (const reminder of reminders) {
    if (!reminder.is_active) continue;

    const occurrence = getLatestOccurrence(reminder, now);
    if (!occurrence) continue;

    const elapsed = now.getTime() - occurrence.getTime();
    if (elapsed < 0 || elapsed > REMINDER_NOTIFICATION_GRACE_MS) continue;

    const key = firedKey(reminder.reminder_id, occurrence);
    if (fired[key]) continue;

    due.push({ reminder, key, occurrence });
  }

  return due;
}

export function markDueAsFired(fired: FiredState, due: DueReminder[], now: Date): FiredState {
  const next: FiredState = { ...fired };
  for (const item of due) next[item.key] = now.toISOString();
  return pruneFiredState(next, now);
}

export interface ReminderNotificationContent {
  title: string;
  body: string;
  tag: string;
}

export function buildReminderNotificationContent(
  reminder: Reminder,
  key: string,
): ReminderNotificationContent {
  const message = reminder.message?.trim();
  const body =
    message && message.length > 0
      ? message
      : `${reminderTypeLabel(normalizeReminderType(reminder.reminder_type))} reminder`;

  return {
    title: reminder.title || "Health Tracker reminder",
    body,
    tag: key,
  };
}

/**
 * Deliver a browser notification when allowed. Returns `"in-app"` when the
 * caller should fall back to a toast (unsupported, blocked, or constructor
 * failure) so reminders still surface while the tab is open.
 */
export function deliverReminderNotification(
  reminder: Reminder,
  key: string,
): "browser" | "in-app" {
  const permission = getNotificationPermission();
  if (permission !== "granted") return "in-app";

  const content = buildReminderNotificationContent(reminder, key);
  try {
    const notification = new window.Notification(content.title, {
      body: content.body,
      tag: content.tag,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return "browser";
  } catch {
    return "in-app";
  }
}

/** Exposed for tests/debugging without leaking the storage key everywhere. */
export const REMINDER_FIRED_STORAGE_KEY = FIRED_STORAGE_KEY;
