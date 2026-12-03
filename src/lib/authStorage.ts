import type { StoredAuth } from "@/types/api";

export const AUTH_STORAGE_KEY = "health-tracker-auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Read the single auth blob (token + user) from localStorage. */
export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const token = parsed.token;
    const user = parsed.user;
    if (typeof token !== "string" || token.length === 0 || !isRecord(user)) return null;
    if (typeof user.user_id !== "string" || typeof user.email !== "string") return null;
    return parsed as unknown as StoredAuth;
  } catch {
    return null;
  }
}

export function setStoredAuth(value: StoredAuth): void {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage can fail in private mode; the in-memory session still works.
  }
}

export function clearStoredAuth(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function getStoredToken(): string | null {
  return getStoredAuth()?.token ?? null;
}
