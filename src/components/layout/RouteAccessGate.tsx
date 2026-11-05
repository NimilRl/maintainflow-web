/**
 * @file RouteAccessGate.tsx
 * @description One central route gate driven by navConfig. The nav item that owns the current path
 * (longest href prefix) names the permission; when the effective list is KNOWN and lacks it, a no-access
 * screen replaces the page so the page's queries never mount. Until /auth/me settles a gated path shows a
 * skeleton (same as MessagesAccessGate); an UNKNOWN list renders the page, the server stays the authority.
 * Messages keeps its own gate and screen. Permissions are read from the per-site /auth/me query, so a
 * facility switch or a refreshed /auth/me re-evaluates here with nothing cached.
 */
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { PageShell } from "@/components/shared";
import { LoadingState } from "@/components/states/LoadingState";
import { NoAccess } from "@/components/states/NoAccess";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { getNavItemForPath } from "./navConfig";

export type RouteAccess = "allowed" | "loading" | "denied";

/** Pure decision used by the gate. */
export function getRouteAccess(
  pathname: string,
  keys: ReadonlySet<string> | null,
  ready: boolean
): RouteAccess {
  const item = getNavItemForPath(pathname);
  // Messages has its own gate and no-access screen.
  if (!item?.permission || item.id === "messages") return "allowed";
  if (!ready) return "loading";
  return keys && !keys.has(item.permission) ? "denied" : "allowed";
}

export function RouteAccessGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { keys, ready } = useEffectivePermissions();
  const access = getRouteAccess(pathname, keys, ready);

  if (access === "loading") {
    return (
      <PageShell>
        <LoadingState rows={4} />
      </PageShell>
    );
  }
  if (access === "denied") {
    return (
      <NoAccess
        title={ACCESS_COPY.route.noAccessTitle}
        description={ACCESS_COPY.route.noAccessDescription}
      />
    );
  }
  return <>{children}</>;
}

export default RouteAccessGate;
