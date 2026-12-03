import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi, isApiError } from "@/lib/api";
import { clearStoredAuth, getStoredAuth, setStoredAuth } from "@/lib/authStorage";
import type { LoginPayload, RegisterPayload, StoredAuth, User } from "@/types/api";

interface AuthContextValue {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isRefreshing: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshMe: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applySession(session: StoredAuth): void {
  setStoredAuth(session);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const initial = useRef<StoredAuth | null>(getStoredAuth());
  const [token, setToken] = useState<string | null>(initial.current?.token ?? null);
  const [user, setUser] = useState<User | null>(initial.current?.user ?? null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const commit = useCallback((session: StoredAuth) => {
    applySession(session);
    setToken(session.token);
    setUser(session.user);
  }, []);

  const refreshMe = useCallback(async (): Promise<User> => {
    const session = getStoredAuth();
    if (!session) throw new Error("Not signed in");
    const fresh = await authApi.me();
    commit({ token: session.token, user: fresh });
    return fresh;
  }, [commit]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      const response = await authApi.login(payload);
      commit({ token: response.access_token, user: response.user });
      return response.user;
    },
    [commit],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> => {
      const response = await authApi.register(payload);
      // Register already returns a token — log in immediately, no second call.
      commit({ token: response.access_token, user: response.user });
      return response.user;
    },
    [commit],
  );

  // Validate the stored session once on boot; a stale token is cleared silently.
  useEffect(() => {
    if (!initial.current) return;
    let cancelled = false;
    setIsRefreshing(true);
    authApi
      .me()
      .then((fresh) => {
        if (cancelled) return;
        const session = getStoredAuth();
        if (session) commit({ token: session.token, user: fresh });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isApiError(error) && (error.status === 401 || error.status === 403 || error.status === 404)) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) setIsRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
    // Boot-time validation only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The API client emits this when a protected request returns 401.
  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener("health-tracker:unauthorized", onUnauthorized);
    return () => window.removeEventListener("health-tracker:unauthorized", onUnauthorized);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isRefreshing,
      login,
      register,
      logout,
      refreshMe,
    }),
    [token, user, isRefreshing, login, register, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider");
  return context;
}

/** Convenience for initials avatars. */
export function getInitials(name: string | null | undefined): string {
  if (!name) return "HT";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
