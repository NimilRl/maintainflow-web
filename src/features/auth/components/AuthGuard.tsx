/**
 * @file AuthGuard.tsx
 * @description Route protection wrapper component.
 * Verifies client authentication state; redirects unauthenticated users to /login.
 * Follows rules.md §1: one component per file, clean composition.
 */
"use client";

import React, { useEffect, useState } from "react";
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

  // After a reload only the refresh token is restored (plus this tab's access token when it is still
  // valid). Get an access token BEFORE any page mounts, so no data query is sent without one.
  // ensureSession shares one refresh; a dead session logs out once. A TRANSIENT failure (rate limit,
  // 5xx, network) keeps the session, so retry with backoff instead of staying on the skeleton forever.
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    if (isLoading || !isAuthenticated || accessToken) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void ensureSession().then((token) => {
      if (cancelled || token) return;
      if (useAuthStore.getState().refreshToken) {
        const delay = Math.min(5000 * 2 ** retryTick, 30000);
        timer = setTimeout(() => setRetryTick((t) => t + 1), delay);
      }
    });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isLoading, isAuthenticated, accessToken, retryTick]);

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
