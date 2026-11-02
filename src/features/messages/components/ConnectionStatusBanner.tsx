/**
 * @file ConnectionStatusBanner.tsx
 * @description Subtle offline/reconnecting status banner for Messages view (Milestone F5a).
 * Displays unobtrusively when realtime socket is connecting, reconnecting, or disconnected.
 * Tokens only, responsive from 360px to 2560px without horizontal scroll.
 */
"use client";

import React from "react";
import { Loader2, WifiOff } from "lucide-react";
import { RealtimeConnectionStatus } from "../types";
import { cn } from "@/lib/utils";

export interface ConnectionStatusBannerProps {
  status: RealtimeConnectionStatus;
  className?: string;
}

export function ConnectionStatusBanner({
  status,
  className,
}: ConnectionStatusBannerProps) {
  if (status === "connected") {
    return null;
  }

  const isReconnecting = status === "reconnecting" || status === "connecting";

  return (
    <aside
      aria-live="polite"
      data-slot="connection-status-banner"
      data-testid="connection-status-banner"
      className={cn(
        "w-full px-3 py-1.5 border-b text-[11px] font-medium flex items-center justify-between select-none transition-all",
        isReconnecting
          ? "bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/20"
          : "bg-destructive/10 text-destructive border-destructive/20",
        className
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isReconnecting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-amber-600 dark:text-amber-400" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 shrink-0 text-destructive" />
        )}
        <span className="truncate">
          {isReconnecting
            ? "Reconnecting to live chat..."
            : "Offline — messages will synchronize automatically when connection is restored."}
        </span>
      </div>

      <span className="text-[10px] opacity-75 shrink-0 ml-2 hidden sm:inline">
        {isReconnecting ? "Auto-retrying" : "Safety polling active"}
      </span>
    </aside>
  );
}
