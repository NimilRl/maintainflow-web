/**
 * @file useLogin.ts
 * @description Authentication hook connecting LoginForm to the live backend authControllerLogin.
 * Stores tokens in authStore, synchronizes facilities in siteStore, and navigates to /work-orders.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authControllerLogin } from "@/lib/api/generated/auth/auth";
import { unwrapData } from "@/lib/api/unwrap";
import { useAuthStore, AuthUser } from "@/stores/authStore";
import { useSiteStore, Site } from "@/stores/siteStore";
import { LoginFormValues } from "../types";

export interface LoginResponseData {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    tenantId?: string;
    phone?: string | null;
    avatarUrl?: string | null;
    status?: string;
    siteAccess?: Array<{
      siteId: string;
      roleId?: string;
      site?: {
        id: string;
        name: string;
      };
    }>;
  };
  sites?: Array<{
    id: string;
    name: string;
    timezone?: string;
  }>;
  accessToken: string;
  refreshToken: string;
}

export function useLogin() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const { setSites } = useSiteStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (credentials: LoginFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      // Direct call using the Orval-generated customInstance client
      const response = await authControllerLogin({
        email: credentials.email,
        password: credentials.password,
      });

      const data = unwrapData<LoginResponseData>(response);

      if (!data.accessToken || !data.refreshToken || !data.user) {
        throw new Error("Invalid response from authentication server");
      }

      const authUser: AuthUser = {
        id: data.user.id,
        email: data.user.email,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        tenantId: data.user.tenantId,
        phone: data.user.phone,
        avatarUrl: data.user.avatarUrl,
        status: data.user.status,
        role: "admin",
        accountType: "Full User",
      };

      setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.user.id,
        user: authUser,
      });

      if (data.sites && data.sites.length > 0) {
        const mappedSites: Site[] = data.sites.map((s, idx) => ({
          id: s.id,
          name: s.name,
          timezone: s.timezone,
          isDefault: idx === 0,
        }));
        setSites(mappedSites);
      }

      router.push("/work-orders");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please try again.";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    login,
    isLoading,
    error,
  };
}

export default useLogin;
