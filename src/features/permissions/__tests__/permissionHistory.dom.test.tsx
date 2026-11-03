// @vitest-environment jsdom
/** Generated endpoint integration: filters, totals, cursors, dedupe and partial failure. */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { auditLogControllerFindAll } from "@/lib/api/generated/audit-logs/audit-logs";
import { readHistoryPage, usePermissionHistory } from "../hooks/usePermissionHistory";
import { useAuthStore } from "@/stores/authStore";
vi.mock("@/lib/api/generated/audit-logs/audit-logs", () => ({ auditLogControllerFindAll: vi.fn() }));
const endpoint = vi.mocked(auditLogControllerFindAll);
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> };
}
beforeEach(() => { vi.clearAllMocks(); useAuthStore.setState({ user: { id: "a", firstName: "A", lastName: "X", email: "a@test", role: "admin" } }); });
afterEach(cleanup);
describe("permission history streams", () => {
  it("normalizes meta.total and both audit cursor shapes", () => {
    expect(readHistoryPage({ data: [], meta: { total: 123, cursor: "next" } })).toEqual({ entries: [], total: 123, nextCursor: "next" });
    expect(readHistoryPage({ data: { data: [], total: 9, nextCursor: "x", hasNextPage: false } })).toEqual({ entries: [], total: 9, nextCursor: undefined });
    expect(readHistoryPage(undefined).total).toBeUndefined();
  });
  it("uses two entity filters, merges by date and follows cursors while keeping server totals", async () => {
    endpoint.mockImplementation(async (params) => ({ data: params?.cursor ? [] : [{ id: params?.entityType, createdAt: params?.entityType === "role" ? "2026-11-01" : "2026-11-02" }], meta: { total: 60, cursor: params?.cursor ? null : `next-${params?.entityType}` } }) as unknown as Awaited<ReturnType<typeof auditLogControllerFindAll>>);
    const { result } = renderHook(() => usePermissionHistory(), setup());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.total).toBe(120); expect(result.current.entries.map((item) => item.id)).toEqual(["permission_override", "role"]);
    expect(endpoint).toHaveBeenCalledWith({ entityType: "role", cursor: undefined, limit: 25 }, expect.anything());
    expect(endpoint).toHaveBeenCalledWith({ entityType: "permission_override", cursor: undefined, limit: 25 }, expect.anything());
    await act(async () => { await result.current.loadMore(); });
    await waitFor(() => expect(result.current.hasNextPage).toBe(false)); expect(result.current.total).toBe(120);
  });
  it("reports a partial failure and leaves total unknown", async () => {
    endpoint.mockImplementation(async (params) => { if (params?.entityType === "role") throw new Error("down"); return { data: [], meta: { total: 0 } } as unknown as Awaited<ReturnType<typeof auditLogControllerFindAll>>; });
    const { result } = renderHook(() => usePermissionHistory(), setup()); await waitFor(() => expect(result.current.isError).toBe(true)); expect(result.current.total).toBeUndefined();
  });
  it("sends no history request for a non-admin", async () => {
    useAuthStore.setState({ user: null }); renderHook(() => usePermissionHistory(), setup()); await act(async () => {}); expect(endpoint).not.toHaveBeenCalled();
  });
});
