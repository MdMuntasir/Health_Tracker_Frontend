import { format, isValid, isToday, isYesterday, parseISO } from "date-fns";
import type { ChatMessage } from "@/types/api";

/** localStorage key for the active coach thread. */
export const CHAT_CONVERSATION_STORAGE_KEY = "health-tracker:ai-coach:conversation-id";

/** The backend caps GET /ai/chat at 500; the UI asks for the most recent 100. */
export const CHAT_HISTORY_LIMIT = 100;

/** Backend rule: 1–64 chars, `^[A-Za-z0-9_-]+$`. */
const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Used only when localStorage itself is unavailable. Keeping it in module scope
 * means a blocked/full storage device still gets one stable id per page load.
 */
let memoryConversationId: string | null = null;

export function isValidConversationId(value: string | null | undefined): value is string {
  return typeof value === "string" && CONVERSATION_ID_PATTERN.test(value);
}

/** Generate a backend-safe id, e.g. `chat-1764838980000`. */
export function generateConversationId(now: Date = new Date()): string {
  return `chat-${now.getTime()}`;
}

function readStoredConversationId(): string | null {
  try {
    return window.localStorage.getItem(CHAT_CONVERSATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredConversationId(conversationId: string): void {
  try {
    window.localStorage.setItem(CHAT_CONVERSATION_STORAGE_KEY, conversationId);
  } catch {
    // Storage can be unavailable (private mode/quota). The in-memory id remains.
  }
}

/**
 * Read the saved thread id. Any corrupt/out-of-pattern value is replaced with a
 * fresh id so a bad localStorage entry can never produce a 422 from the API.
 */
export function loadConversationId(): string {
  const stored = readStoredConversationId();
  if (isValidConversationId(stored)) {
    memoryConversationId = stored;
    return stored;
  }

  if (isValidConversationId(memoryConversationId)) {
    writeStoredConversationId(memoryConversationId);
    return memoryConversationId;
  }

  const next = generateConversationId();
  memoryConversationId = next;
  writeStoredConversationId(next);
  return next;
}

/** Persist an explicit id (used by "New chat"), repairing an invalid value. */
export function storeConversationId(conversationId: string): string {
  const safe = isValidConversationId(conversationId) ? conversationId : generateConversationId();
  memoryConversationId = safe;
  writeStoredConversationId(safe);
  return safe;
}

export interface ChatTimestamp {
  /** Friendly local label, e.g. "3:03 PM", "Yesterday, 9:12 AM", "28 Nov, 6:40 PM". */
  label: string;
  /** Machine-readable value for <time dateTime>. */
  dateTime: string;
}

/**
 * Format a backend UTC ISO timestamp in the viewer's local time. Backends may
 * return microseconds (`…123456Z`), which date-fns parses correctly. Invalid or
 * absent values return `null` so the UI never invents a time.
 */
export function formatChatTimestamp(value: string | null | undefined): ChatTimestamp | null {
  if (!value) return null;
  const date = parseISO(value);
  if (!isValid(date)) return null;

  const time = format(date, "h:mm a");
  const label = isToday(date)
    ? time
    : isYesterday(date)
      ? `Yesterday, ${time}`
      : format(date, "d MMM, h:mm a");

  return { label, dateTime: date.toISOString() };
}

export interface PendingExchange {
  user: ChatMessage;
  assistant: ChatMessage | null;
}

function parseChatDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

/**
 * Merge the last in-flight exchange with server history. We compare only the
 * newest user/assistant messages (and a generous clock tolerance) so an older
 * identical phrase is never mistaken for the message that was just sent, and
 * the transcript never shows a duplicate during the post-send refetch.
 */
export function mergePendingExchange(
  history: ChatMessage[],
  pending: PendingExchange | null,
): ChatMessage[] {
  if (!pending) return history;

  const lastUser = [...history].reverse().find((message) => message.role === "user");
  const lastAssistant = [...history].reverse().find((message) => message.role === "assistant");
  const extra: ChatMessage[] = [];

  if (!matchesPending(lastUser, pending.user)) {
    extra.push(pending.user);
  }

  if (pending.assistant && !matchesPending(lastAssistant, pending.assistant)) {
    extra.push(pending.assistant);
  }

  return [...history, ...extra];
}

function matchesPending(stored: ChatMessage | undefined, pending: ChatMessage): boolean {
  if (!stored || stored.role !== pending.role) return false;
  if (stored.content.trim() !== pending.content.trim()) return false;

  const storedTime = parseChatDate(stored.created_at)?.getTime();
  const pendingTime = parseChatDate(pending.created_at)?.getTime();
  if (storedTime === undefined || pendingTime === undefined) return true;
  return Math.abs(storedTime - pendingTime) <= 120_000;
}

export interface CoachPromptSuggestion {
  label: string;
  message: string;
}

/** On-brand starters for a brand-new conversation. */
export const COACH_PROMPT_SUGGESTIONS: CoachPromptSuggestion[] = [
  {
    label: "Improve my sleep",
    message: "How can I improve my sleep without changing my whole routine?",
  },
  {
    label: "Plan my training week",
    message: "Help me plan a realistic training week around a busy schedule.",
  },
  {
    label: "Eat better after workouts",
    message: "What should I eat after a workout to recover well?",
  },
  {
    label: "Stay consistent",
    message: "How do I stay consistent on days when motivation is low?",
  },
];
