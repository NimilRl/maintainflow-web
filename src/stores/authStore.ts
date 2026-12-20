/**
 * @file authStore.ts
 * @description Zustand store for client authentication state.
 * Stores accessToken in-memory, persists refreshToken and userId to localStorage.
 * Follows rules.md: strictly typed, zero 'any'.
 */
import { create } from "zustand";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tenantId?: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status?: string;
  role?: "owner" | "admin" | "manager" | "technician" | "requester" | "operator";
  accountType?: "Full User" | "Requester" | "Viewer";
}

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (payload: {
    accessToken: string;
    refreshToken: string;
    userId: string;
    user?: AuthUser;
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: AuthUser) => void;
  logout: () => void;
  initAuth: () => void;
}

const STORAGE_KEYS = {
  REFRESH_TOKEN: "maintainflow_refresh_token",
  USER_ID: "maintainflow_user_id",
  USER: "maintainflow_user",
};

// The access token is short-lived and kept per TAB (sessionStorage) so a page reload does not need a
// refresh while it is still valid. Every refresh rotates the refresh token, so fewer refreshes means
// fewer chances to race or hit the rate limit. The long-lived refresh token stays in localStorage.
const ACCESS_TOKEN_KEY = "maintainflow_access_token";
/** Do not restore a token that is about to expire. */
export const ACCESS_TOKEN_MIN_REMAINING_MS = 60_000;

/** JWT `exp` in ms, or null when the token cannot be decoded. */
export function jwtExpiryMs(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function persistAccessToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    else window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

/** The stored access token if it still has at least ACCESS_TOKEN_MIN_REMAINING_MS left, else null. */
export function readStoredAccessToken(now: number = Date.now()): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) return null;
    const exp = jwtExpiryMs(token);
    return exp !== null && exp - now > ACCESS_TOKEN_MIN_REMAINING_MS ? token : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  userId: null,
  user: null,
  isAuthenticated: false,
  isLoading: true,

  initAuth: () => {
    if (typeof window === "undefined") {
      set({ isLoading: false });
      return;
    }

    try {
      const storedRefreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const storedUserId = localStorage.getItem(STORAGE_KEYS.USER_ID);
      const storedUserStr = localStorage.getItem(STORAGE_KEYS.USER);

      if (storedRefreshToken && storedUserId) {
        let storedUser: AuthUser | null = null;
        if (storedUserStr) {
          try {
            storedUser = JSON.parse(storedUserStr) as AuthUser;
          } catch {
            storedUser = null;
          }
        }

        set({
          // keep a fresher in-memory token; otherwise reuse this tab's still-valid one (no refresh on reload)
          accessToken: get().accessToken ?? readStoredAccessToken(),
          refreshToken: storedRefreshToken,
          userId: storedUserId,
          user: storedUser,
          isAuthenticated: true,
          isLoading: false,
        });
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    set({ isLoading: false });
  },

  setAuth: ({ accessToken, refreshToken, userId, user }) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
        localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
        if (user) {
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
        }
      } catch {
        // Ignore storage write errors
      }
    }

    persistAccessToken(accessToken);
    set({
      accessToken,
      refreshToken,
      userId,
      user: user || null,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  setTokens: (accessToken, refreshToken) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      } catch {
        // Ignore storage write errors
      }
    }

    persistAccessToken(accessToken);
    set({
      accessToken,
      refreshToken,
      isAuthenticated: true,
    });
  },

  setUser: (user) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      } catch {
        // Ignore storage write errors
      }
    }

    set({
      user,
    });
  },

  logout: () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER_ID);
        localStorage.removeItem(STORAGE_KEYS.USER);
      } catch {
        // Ignore storage errors
      }
    }

    persistAccessToken(null);
    set({
      accessToken: null,
      refreshToken: null,
      userId: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));
