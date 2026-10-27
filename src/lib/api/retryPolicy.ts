/**
 * @file retryPolicy.ts
 * @description React Query retry rule. A 401/403/404 will not change on a blind retry (the client already
 * refreshed the token once for a 401), so retrying only adds failing requests. Everything else gets one retry.
 */
import { ApiError } from "./client";

const NO_RETRY_STATUSES = [401, 403, 404];

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY_STATUSES.includes(error.status)) return false;
  return failureCount < 1;
}
