/**
 * @file useTodayContext.ts
 * @description Who and where for the Today page: role, view (full / mine / redirect),
 * user id, active site id, site name and site time zone, plus a clock that ticks
 * every minute so "today" rolls over at site midnight without a reload.
 * Role gating is cosmetic; the server enforces permissions.
 */
"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import { resolveSafeTimezone } from "@/features/maintenance-plans/tzHelpers";
import type { TodayView } from "../types";

/** Maps a role to the Today view. Missing role = full, matching the rest of the app. */
export function resolveTodayView(role: string): TodayView {
  if (role === "technician") return "mine";
  if (role === "requester" || role === "operator") return "redirect";
  return "full";
}

export function useTodayContext() {
  const user = useAuthStore((s) => s.user);
  const userId = useAuthStore((s) => s.userId);
  const activeSiteId = useSiteStore((s) => s.activeSiteId);
  const sites = useSiteStore((s) => s.sites);
  const rawZone = useSiteStore((s) => s.getActiveSiteTimezone());

  // Stored role is a free string (e.g. "viewer" is not in AuthUser's union).
  const role = String(user?.role ?? "admin").toLowerCase();
  const view = resolveTodayView(role);
  const site = sites.find((s) => s.id === activeSiteId);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return {
    role,
    view,
    userId: user?.id ?? userId ?? null,
    siteId: activeSiteId,
    siteName: site?.name ?? null,
    siteZone: resolveSafeTimezone(rawZone),
    now,
  };
}
