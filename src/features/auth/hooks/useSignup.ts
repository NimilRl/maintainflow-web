/**
 * @file useSignup.ts
 * @description Hook connecting SignupForm to the live backend authControllerSignup endpoint.
 * On 201 Created: stores JWT tokens in authStore, registers the initial facility in siteStore,
 * caches the company slug for future logins, and routes the new owner to /work-orders.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authControllerSignup } from "@/lib/api/generated/auth/auth";
import type { SignupDto, SignupResponseDto } from "@/lib/api/generated/model";
import { unwrapData } from "@/lib/api/unwrap";
import { useAuthStore, AuthUser } from "@/stores/authStore";
import { useSiteStore, Site } from "@/stores/siteStore";
import type { SignupFormValues } from "../types";

import { saveKnownWorkspace, COMPANY_SLUG_KEY } from "../utils/workspaceStorage";

export function useSignup() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const { setSites } = useSiteStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signup = async (values: SignupFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      const detectedTimezone =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : "UTC";

      const payload: SignupDto = {
        email: values.email.trim().toLowerCase(),
        password: values.password,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        companyName: values.companyName.trim(),
        siteName: values.siteName?.trim() || undefined,
        timezone: values.timezone?.trim() || detectedTimezone,
      };

      const response = await authControllerSignup(payload);
      const data = unwrapData<SignupResponseDto>(response);

      if (!data.accessToken || !data.refreshToken || !data.user) {
        throw new Error("Invalid response received from authentication server.");
      }

      // Cache returned company slug & known workspace for seamless logins
      if (data.company?.slug && typeof window !== "undefined") {
        try {
          saveKnownWorkspace(values.email, {
            slug: data.company.slug,
            name: data.company.name || data.company.slug,
          });
        } catch {
          // ignore localStorage access limitations
        }
      }

      const authUser: AuthUser = {
        id: data.user.id,
        email: data.user.email,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        tenantId: data.company?.id,
        status: data.user.status,
        avatarUrl: data.user.avatarUrl,
        phone: data.user.phone,
        role: "owner", // Organization creator is granted owner role
        accountType: "Full User",
      };

      setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.user.id,
        user: authUser,
      });

      if (data.defaultSite) {
        const mappedSites: Site[] = [
          {
            id: data.defaultSite.id,
            name: data.defaultSite.name,
            timezone: data.defaultSite.timezone,
            isDefault: true,
          },
        ];
        setSites(mappedSites);
      }

      toast.success("Organization created successfully! Welcome to MaintainFlow.");
      router.push("/work-orders");
    } catch (err: unknown) {
      let message = "Registration failed. Please check your information.";

      if (err instanceof Error) {
        // Special friendly wording for common HTTP 409 conflict
        if (
          err.message.toLowerCase().includes("conflict") ||
          err.message.toLowerCase().includes("already registered") ||
          err.message.toLowerCase().includes("already exists")
        ) {
          message = "This email is already registered. Please sign in instead.";
        } else {
          message = err.message;
        }
      }

      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { signup, isLoading, error };
}

export default useSignup;
