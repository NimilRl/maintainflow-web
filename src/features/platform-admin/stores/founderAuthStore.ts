/**
 * @file founderAuthStore.ts
 * @description Isolated Zustand store for Platform Founder / Super Admin authentication.
 * Completely distinct from tenant user authentication to prevent privilege leaks.
 */
import { create } from 'zustand';
import { PlatformAdmin, FounderAuthResponse } from '../types';
import { founderFetch, clearFounderSession } from '../api/founderClient';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'founder_access_token',
  REFRESH_TOKEN: 'founder_refresh_token',
  ADMIN_USER: 'founder_admin_user',
};

export interface FounderAuthState {
  admin: PlatformAdmin | null;
  accessToken: string | null;
  refreshToken: string | null;
  tempToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  mfaPending: boolean;
  mfaWarning: boolean;

  login: (email: string, password: string) => Promise<FounderAuthResponse>;
  verifyMfa: (code: string, isRecoveryCode?: boolean) => Promise<void>;
  cancelMfa: () => void;
  logout: () => Promise<void>;
  initAuth: () => Promise<void>;
  setupMfa: () => Promise<{
    secret: string;
    qrCodeDataUrl?: string;
    otpAuthUrl?: string;
    otpauthUrl: string;
    recoveryCodes: string[];
  }>;
  confirmMfa: (token: string, secret: string, recoveryCodes: string[]) => Promise<void>;
}

export const useFounderAuthStore = create<FounderAuthState>((set, get) => ({
  admin: null,
  accessToken: null,
  refreshToken: null,
  tempToken: null,
  isAuthenticated: false,
  isLoading: true,
  mfaPending: false,
  mfaWarning: false,

  initAuth: async () => {
    if (typeof window === 'undefined') {
      set({ isLoading: false });
      return;
    }

    const storedAccess = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const storedRefresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    const storedAdminStr = localStorage.getItem(STORAGE_KEYS.ADMIN_USER);

    if (!storedAccess && !storedRefresh) {
      set({
        admin: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
      return;
    }

    let parsedAdmin: PlatformAdmin | null = null;
    if (storedAdminStr) {
      try {
        parsedAdmin = JSON.parse(storedAdminStr);
      } catch {
        parsedAdmin = null;
      }
    }

    set({
      accessToken: storedAccess,
      refreshToken: storedRefresh,
      admin: parsedAdmin,
      isAuthenticated: !!storedAccess,
    });

    // Validate with backend /me endpoint
    try {
      const raw = await founderFetch<any>('/founder/auth/me');
      const adminData: PlatformAdmin | null =
        raw?.admin || raw?.data?.admin || raw?.data || (raw?.id ? raw : null);
      if (adminData && adminData.id) {
        localStorage.setItem(STORAGE_KEYS.ADMIN_USER, JSON.stringify(adminData));
        set({
          admin: adminData,
          isAuthenticated: true,
          isLoading: false,
          mfaWarning: !adminData.mfaEnabled,
        });
        return;
      } else {
        clearFounderSession();
        set({
          admin: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch {
      clearFounderSession();
      set({
        admin: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const raw = await founderFetch<any>('/founder/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const response: FounderAuthResponse =
        raw && raw.data !== undefined && raw.accessToken === undefined && raw.mfaRequired === undefined
          ? raw.data
          : raw;

      if (response.mfaRequired && response.tempToken) {
        set({
          tempToken: response.tempToken,
          mfaPending: true,
          isAuthenticated: false,
          isLoading: false,
        });
        return response;
      }

      if (response.accessToken && response.refreshToken && response.admin) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.accessToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
        localStorage.setItem(STORAGE_KEYS.ADMIN_USER, JSON.stringify(response.admin));

        set({
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
          admin: response.admin,
          isAuthenticated: true,
          mfaPending: false,
          mfaWarning: response.warning === 'MFA_ENROLLMENT_REQUIRED' || !response.admin.mfaEnabled,
          isLoading: false,
        });
      }

      return response;
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  verifyMfa: async (code: string, isRecoveryCode = false) => {
    const { tempToken } = get();
    if (!tempToken) {
      throw new Error('No pending MFA authentication session found. Please log in again.');
    }

    set({ isLoading: true });
    try {
      const raw = await founderFetch<any>('/founder/auth/mfa/verify', {
        method: 'POST',
        body: {
          tempToken,
          token: code,
          isRecoveryCode,
        },
      });
      const response: FounderAuthResponse =
        raw && raw.data !== undefined && raw.accessToken === undefined
          ? raw.data
          : raw;

      if (response.accessToken && response.refreshToken && response.admin) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.accessToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
        localStorage.setItem(STORAGE_KEYS.ADMIN_USER, JSON.stringify(response.admin));

        set({
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
          admin: response.admin,
          tempToken: null,
          mfaPending: false,
          mfaWarning: false,
          isAuthenticated: true,
          isLoading: false,
        });
      }
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  cancelMfa: () => {
    set({
      tempToken: null,
      mfaPending: false,
      isLoading: false,
    });
  },

  logout: async () => {
    try {
      await founderFetch('/founder/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      clearFounderSession();
      set({
        admin: null,
        accessToken: null,
        refreshToken: null,
        tempToken: null,
        isAuthenticated: false,
        isLoading: false,
        mfaPending: false,
        mfaWarning: false,
      });
    }
  },

  setupMfa: async () => {
    const raw = await founderFetch<any>('/founder/auth/mfa/setup', { method: 'POST' });
    const data = raw && raw.data !== undefined && raw.secret === undefined ? raw.data : raw;
    const otpUrl = data?.otpAuthUrl || data?.otpauthUrl || '';
    return {
      secret: data?.secret || '',
      qrCodeDataUrl: data?.qrCodeDataUrl || '',
      otpAuthUrl: otpUrl,
      otpauthUrl: otpUrl,
      recoveryCodes: Array.isArray(data?.recoveryCodes) ? data.recoveryCodes : [],
    };
  },

  confirmMfa: async (token: string, secret: string, recoveryCodes: string[]) => {
    await founderFetch('/founder/auth/mfa/confirm', {
      method: 'POST',
      body: { token, secret, recoveryCodes },
    });

    const { admin } = get();
    if (admin) {
      const updatedAdmin = { ...admin, mfaEnabled: true };
      localStorage.setItem(STORAGE_KEYS.ADMIN_USER, JSON.stringify(updatedAdmin));
      set({ admin: updatedAdmin, mfaWarning: false });
    }
  },
}));

