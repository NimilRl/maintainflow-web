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

export const useAuthStore = create<AuthState>((set) => ({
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
