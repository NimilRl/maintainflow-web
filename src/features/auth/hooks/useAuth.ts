/**
 * @file useAuth.ts
 * @description Hook providing access to authentication state and actions,
 * including logout (calls the backend endpoint first) and current-user fetch.
 */
"use client";

import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAuthStore, AuthUser } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import { customInstance } from "@/lib/api/client";
import { unwrapData } from "@/lib/api/unwrap";
import { authMeKey, AUTH_ME_KEY, PERMISSIONS_CHANGED_EVENT } from "../effectivePermissions";

export interface UserMeResponse {
  id: string;
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
  siteAccess: Array<{
    siteId: string;
    roleId?: string;
    roleName?: string;
    role?: { id: string; name: string; slug: string };
    site?: { id: string; name: string };
  }>;
  /**
   * Permission keys the user holds in the active facility (X-Site-Id), overrides included.
   * Optional: older backends do not send it. Read it through parseActivePermissions, never directly.
   */
  activePermissions?: string[];
}

/** GET /api/v1/auth/me — replaces deprecated POST /api/v1/auth/me */
async function fetchCurrentUser(): Promise<UserMeResponse> {
  const response = await customInstance<unknown>("/api/v1/auth/me", {
    method: "GET",
  });
  return unwrapData<UserMeResponse>(response);
}

/**
 * Current user for the ACTIVE facility. The key carries activeSiteId, so a facility switch refetches
 * (the list in activePermissions is per facility). Refetches on window focus so a permission changed by
 * an admin reaches an open tab within a minute; the server still rejects anything not allowed.
 */
export function useCurrentUser() {
  const { isAuthenticated } = useAuthStore();
  const activeSiteId = useSiteStore((s) => s.activeSiteId);
  const queryClient = useQueryClient();

  // A permission was taken away while the page is open (socket kick): refetch so the nav follows.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onChanged = () => {
      void queryClient.invalidateQueries({ queryKey: AUTH_ME_KEY });
    };
    window.addEventListener(PERMISSIONS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(PERMISSIONS_CHANGED_EVENT, onChanged);
  }, [queryClient]);

  return useQuery({
    queryKey: authMeKey(activeSiteId),
    queryFn: fetchCurrentUser,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useLogout() {
  const router = useRouter();
  const { logout: clearAuth } = useAuthStore();
  const { clearSites } = useSiteStore();

  return useCallback(async () => {
    try {
      await customInstance("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // best-effort — clear local state regardless
    } finally {
      clearAuth();
      clearSites();
      router.push("/login");
    }
  }, [clearAuth, clearSites, router]);
}

/** Stored-role accessor — reads from authStore, falls back to fetch if not set */
export function useAuth() {
  const {
    user,
    isAuthenticated,
    accessToken,
    setAuth,
    setUser,
    setTokens,
    logout,
  } = useAuthStore();

  const syncUser = useCallback(
    (me: UserMeResponse) => {
      if (!me) return;
      const updated: AuthUser = {
        id: me.id,
        email: me.email,
        firstName: me.firstName,
        lastName: me.lastName,
        tenantId: me.tenantId,
        phone: me.phone,
        avatarUrl: me.avatarUrl,
        status: me.status,
        role: user?.role ?? "technician",
        accountType: user?.accountType ?? "Full User",
      };
      setUser(updated);
    },
    [user, setUser]
  );

  return {
    user,
    isAuthenticated,
    accessToken,
    setAuth,
    setUser,
    setTokens,
    logout,
    syncUser,
  };
}

export default useAuth;
