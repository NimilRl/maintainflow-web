/**
 * @file todayQuery.ts
 * @description Shared TanStack Query settings for every Today block:
 * refetch on window focus and every 60 seconds while the tab is visible,
 * and keep the previous data during background refetch (no skeleton flash).
 */
import { keepPreviousData } from "@tanstack/react-query";

export const TODAY_REFETCH_MS = 60_000;

export const todayQueryOptions = {
  refetchOnWindowFocus: true,
  refetchInterval: TODAY_REFETCH_MS,
  // TanStack pauses interval refetch while the document is hidden.
  refetchIntervalInBackground: false,
  placeholderData: keepPreviousData,
  retry: 0,
} as const;

/** Root of every Today query key; keys always include siteId and role. */
export function todayKey(block: string, siteId: string | null, role: string, ...rest: unknown[]) {
  return ["today", block, siteId ?? "no-site", role, ...rest] as const;
}
