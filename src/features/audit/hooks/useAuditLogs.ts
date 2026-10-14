"use client";

import { useMemo } from "react";
import {
  useAuditLogControllerFindAll,
} from "@/lib/api/generated/audit-logs/audit-logs";
import { normaliseList } from "@/lib/api/unwrap";
import type { AuditLogControllerFindAllParams } from "@/lib/api/generated/model";

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId?: string;
  userEmail?: string;
  user?: { id?: string; firstName?: string; lastName?: string; email?: string };
  metadata?: Record<string, unknown>;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  createdAt: string;
}

export function useAuditLogs(params?: AuditLogControllerFindAllParams) {
  const query = useAuditLogControllerFindAll(params);
  const logList = normaliseList<AuditLogEntry>(query.data);

  // Unpack nested backend response: { data: { data: AuditLogEntry[], nextCursor, hasNextPage } }
  const raw = query.data as
    | {
        data?: {
          data?: AuditLogEntry[];
          nextCursor?: string | null;
          hasNextPage?: boolean;
          total?: number;
        };
      }
    | undefined;

  const rawData = raw?.data;
  const items = useMemo(() => {
    const rawItems = rawData?.data && Array.isArray(rawData.data) ? rawData.data : logList.items;
    return rawItems.map((item) => ({
      ...item,
      userEmail: item.userEmail || item.user?.email,
    }));
  }, [rawData?.data, logList.items]);

  const hasNextPage =
    typeof rawData?.hasNextPage === "boolean" ? rawData.hasNextPage : logList.hasNextPage;

  return {
    logs: items,
    total: rawData?.total ?? logList.total,
    page: logList.page,
    pageSize: logList.pageSize,
    nextCursor: rawData?.nextCursor ?? null,
    hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useAuditLogs;
