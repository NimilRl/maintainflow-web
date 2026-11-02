/**
 * @file useLogin.ts
 * @description Authentication hook connecting LoginForm to the live backend authControllerLogin.
 * Stores tokens in authStore, synchronises facilities in siteStore, and navigates to /work-orders.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authControllerLogin } from "@/lib/api/generated/auth/auth";
import { unwrapData } from "@/lib/api/unwrap";
import { useAuthStore, AuthUser } from "@/stores/authStore";
import { useSiteStore, Site } from "@/stores/siteStore";
import { LoginFormValues } from "../types";
import { ApiError } from "@/lib/api/client";
import { saveKnownWorkspace, COMPANY_SLUG_KEY } from "../utils/workspaceStorage";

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
      roleName?: string;
      role?: { id: string; name: string; slug: string };
      site?: { id: string; name: string };
    }>;
  };
  company?: {
    id: string;
    name: string;
    slug?: string;
  } | null;
  sites?: Array<{
    id: string;
    name: string;
    timezone?: string;
  }>;
  accessToken: string;
  refreshToken: string;
}

/** Derive the most permissive role from siteAccess for the active site. */
export function deriveRole(
  siteAccess?: LoginResponseData["user"]["siteAccess"]
): AuthUser["role"] {
  if (!siteAccess || !siteAccess.length) return "technician";

  const tokens = siteAccess.flatMap((sa) => {
    const list: string[] = [];
    if (sa.roleId) list.push(sa.roleId.toLowerCase());
    if (sa.role?.slug) list.push(sa.role.slug.toLowerCase());
    if (sa.role?.name) list.push(sa.role.name.toLowerCase());
    if (sa.roleName) list.push(sa.roleName.toLowerCase());
    return list;
  });

  // Organization creators receive system-role-admin from backend; maintain "owner" role in client
  if (tokens.some((t) => t.includes("owner") || t === "system-role-admin" || t.includes("admin"))) {
    return "owner";
  }

  if (tokens.some((t) => t.includes("manager"))) {
    return "manager";
  }

  if (tokens.some((t) => t.includes("operator") || t.includes("viewer"))) {
    return "operator";
  }

  if (tokens.some((t) => t.includes("technician") || t.includes("tech"))) {
    return "technician";
  }

  if (tokens.some((t) => t.includes("requester"))) {
    return "requester";
  }

  return "technician";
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
      const slug = credentials.companySlug?.trim() || undefined;

      const payload: { email: string; password: string; companySlug?: string } =
        {
          email: credentials.email.trim().toLowerCase(),
          password: credentials.password,
        };
      if (slug) payload.companySlug = slug;

      const response = await authControllerLogin(payload);
      const data = unwrapData<LoginResponseData>(response);

      if (!data.accessToken || !data.refreshToken || !data.user) {
        throw new Error("Invalid response from authentication server");
      }

      // Remember workspace for future logins
      const returnedSlug = data.company?.slug ?? slug;
      if (returnedSlug && typeof window !== "undefined") {
        try {
          saveKnownWorkspace(data.user.email || credentials.email, {
            slug: returnedSlug,
            name: data.company?.name || returnedSlug,
          });
        } catch {
          // ignore storage errors
        }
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
        role: deriveRole(data.user.siteAccess),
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
      const message = mapLoginError(err);
      if (err instanceof Error) {
        err.message = message;
      }
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error };
}

export function mapLoginError(err: unknown): string {
  const message = "Invalid email or password. Please try again.";

  if (err instanceof ApiError || (err as { status?: number })?.status === 401) {
    const rawData = (err as { rawData?: unknown })?.rawData;
    if (rawData && typeof rawData === "object") {
      const raw = rawData as Record<string, unknown>;
      const rawBody = (raw.error as Record<string, unknown>) || raw;
      const serverMsg = typeof rawBody.message === "string" ? rawBody.message : "";
      if (
        serverMsg.toLowerCase().includes("suspended") ||
        serverMsg.toLowerCase().includes("locked") ||
        serverMsg.toLowerCase().includes("disabled") ||
        serverMsg.toLowerCase().includes("inactive")
      ) {
        return serverMsg;
      }
    }
    return "Invalid email or password. Please try again.";
  }

  if (err instanceof Error) {
    return err.message;
  }

  return message;
}

export default useLogin;
