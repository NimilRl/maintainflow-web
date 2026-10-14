"use client";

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
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export function useAuditLogs(params?: AuditLogControllerFindAllParams) {
  const query = useAuditLogControllerFindAll(params);
  const logList = normaliseList<AuditLogEntry>(query.data);

  return {
    logs: logList.items,
    total: logList.total,
    page: logList.page,
    pageSize: logList.pageSize,
    hasNextPage: logList.hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useAuditLogs;
