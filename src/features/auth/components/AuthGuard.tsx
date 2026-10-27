/**
 * @file AuthGuard.tsx
 * @description Route protection wrapper component.
 * Verifies client authentication state; redirects unauthenticated users to /login.
 * Follows rules.md §1: one component per file, clean composition.
 */
"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { LoadingState } from "@/components/states/LoadingState";
import { ensureSession } from "@/lib/api/client";
import { isSessionReady } from "../sessionReady";

export interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, accessToken, initAuth } = useAuthStore();
  const sessionReady = isSessionReady({ isLoading, isAuthenticated, accessToken });

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // After a reload only the refresh token is restored. Get an access token BEFORE any page mounts,
  // so no data query is sent without one. ensureSession shares one refresh; failure logs out once.
  useEffect(() => {
    if (!isLoading && isAuthenticated && !accessToken) {
      void ensureSession();
    }
  }, [isLoading, isAuthenticated, accessToken]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || (isAuthenticated && !sessionReady)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background p-8">
        <LoadingState rows={4} className="max-w-md" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

export default AuthGuard;
