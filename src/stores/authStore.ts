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

let activeInitAuthPromise: Promise<void> | null = null;

function getRefreshUrl(): string {
  if (typeof window !== "undefined") {
    return "/api/backend/v1/auth/refresh";
  }
  const base =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://eliteserver.tail46b86c.ts.net:8443";
  return `${base}/api/v1/auth/refresh`;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  userId: null,
  user: null,
  isAuthenticated: false,
  isLoading: true,

  initAuth: () => {
    if (activeInitAuthPromise) {
      return activeInitAuthPromise;
    }

    const promise = (async () => {
      // Yield to microtask queue so activeInitAuthPromise is assigned before finally runs
      await Promise.resolve();
      try {
        if (typeof window === "undefined") {
          set({ isLoading: false });
          return;
        }

        const storedRefreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
        const storedUserId = localStorage.getItem(STORAGE_KEYS.USER_ID);
        const storedUserStr = localStorage.getItem(STORAGE_KEYS.USER);

        if (!storedRefreshToken || !storedUserId) {
          set({
            accessToken: null,
            refreshToken: null,
            userId: null,
            user: null,
            isAuthenticated: false,
            isLoading: false,
          });
          return;
        }

        let storedUser: AuthUser | null = null;
        if (storedUserStr) {
          try {
            storedUser = JSON.parse(storedUserStr) as AuthUser;
          } catch {
            storedUser = null;
          }
        }

        // Set initial user info while gating children data queries with isLoading: true
        set({
          refreshToken: storedRefreshToken,
          userId: storedUserId,
          user: storedUser,
          isLoading: true,
        });

        // Request a fresh access token before un-gating page queries
        const response = await fetch(getRefreshUrl(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: storedRefreshToken }),
        });

        if (!response.ok) {
          get().logout();
          return;
        }

        const resJson = (await response.json()) as Record<string, unknown>;
        const data = (resJson?.data || resJson) as {
          accessToken?: string;
          refreshToken?: string;
        };

        if (!data?.accessToken || !data?.refreshToken) {
          get().logout();
          return;
        }

        // Store refreshed tokens and un-gate loading state
        get().setTokens(data.accessToken, data.refreshToken);
        set({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch {
        get().logout();
      } finally {
        activeInitAuthPromise = null;
      }
    })();

    activeInitAuthPromise = promise;
    return promise;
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
