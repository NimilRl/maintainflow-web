/** Two server-filtered cursor streams; totals come only from server metadata.
 * Uses the existing generated audit endpoint and shared refresh/mutator.
 */
"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { auditLogControllerFindAll } from "@/lib/api/generated/audit-logs/audit-logs";
import { unwrapArray } from "@/lib/api/unwrap";
import { useAuthStore } from "@/stores/authStore";
import { canManagePermissions } from "@/lib/permissions";
import type { AuditLogEntry } from "@/features/audit/hooks/useAuditLogs";

export interface PermissionAuditEntry extends AuditLogEntry {
  details?: Record<string, unknown>;
  diff?: Record<string, unknown>;
  user?: AuditLogEntry["user"] & { name?: string };
}
interface AuditEnvelope {
  data?: PermissionAuditEntry[] | { data?: PermissionAuditEntry[]; total?: number; nextCursor?: string | null; hasNextPage?: boolean };
  meta?: { total?: number; cursor?: string | null };
}
export function readHistoryPage(response: unknown) {
  const envelope = response && typeof response === "object" ? response as AuditEnvelope : undefined;
  const nested = envelope?.data && !Array.isArray(envelope.data) ? envelope.data : undefined;
  return {
    entries: unwrapArray<PermissionAuditEntry>(response),
    total: envelope?.meta?.total ?? nested?.total,
    nextCursor: nested?.hasNextPage === false ? undefined : nested?.nextCursor ?? envelope?.meta?.cursor ?? undefined,
  };
}
function useHistoryStream(entityType: "role" | "permission_override", enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ["permission-history", entityType],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => readHistoryPage(await auditLogControllerFindAll({ entityType, cursor: pageParam, limit: 25 }, { signal })),
    getNextPageParam: (last, _pages, lastCursor, cursors) => last.nextCursor && last.nextCursor !== lastCursor && !cursors.includes(last.nextCursor) ? last.nextCursor : undefined,
    enabled,
  });
}
export function usePermissionHistory() {
  const user = useAuthStore((state) => state.user);
  const enabled = canManagePermissions({ role: user?.role ?? "operator" });
  const roles = useHistoryStream("role", enabled);
  const overrides = useHistoryStream("permission_override", enabled);
  const entries = [...(roles.data?.pages.flatMap((page) => page.entries) ?? []), ...(overrides.data?.pages.flatMap((page) => page.entries) ?? [])];
  const unique = [...new Map(entries.map((entry) => [entry.id, entry])).values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const roleTotal = roles.data?.pages.at(-1)?.total;
  const overrideTotal = overrides.data?.pages.at(-1)?.total;
  return {
    entries: unique,
    total: roleTotal === undefined || overrideTotal === undefined ? undefined : roleTotal + overrideTotal,
    isLoading: roles.isLoading || overrides.isLoading,
    isError: roles.isError || overrides.isError,
    isFetching: roles.isFetching || overrides.isFetching,
    hasNextPage: roles.hasNextPage || overrides.hasNextPage,
    refetch: () => Promise.allSettled([roles.refetch(), overrides.refetch()]),
    loadMore: () => Promise.allSettled([...(roles.hasNextPage ? [roles.fetchNextPage()] : []), ...(overrides.hasNextPage ? [overrides.fetchNextPage()] : [])]),
  };
}
