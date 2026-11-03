// @vitest-environment jsdom
/** Bridge tests exercise hook gating, shared mutator, full replacement and cache invalidation. */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { customInstance } from "@/lib/api/client";
import { getEffectivePermissions, getUserOverrides, overrideKeys, saveUserOverrides, useEffectivePermissions, useSaveUserOverrides, useUserOverrides } from "../api/overridesApi";
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...await importOriginal<typeof import("@/lib/api/client")>(), customInstance: vi.fn() }));
const request = vi.mocked(customInstance);
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "true"); });
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}
describe("override API bridge", () => {
  it("uses only the shared mutator and unwraps once", async () => {
    request.mockResolvedValue({ data: { userId: "u /", overrides: [] }, request_id: "r" });
    expect(await getUserOverrides("u /")).toEqual({ userId: "u /", overrides: [] });
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ url: "/api/v1/users/u%20%2F/permission-overrides" }));
    await getEffectivePermissions("u", "site");
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ url: "/api/v1/users/u/effective-permissions", params: { siteId: "site" } }));
    await saveUserOverrides("u", []);
    expect(request).toHaveBeenLastCalledWith({ url: "/api/v1/users/u/permission-overrides", method: "PUT", data: { overrides: [] } });
  });
  it("sends no request with flag false or missing scope", async () => {
    vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "false");
    renderHook(() => { useUserOverrides("u"); useEffectivePermissions("u", "s"); }, setup());
    await act(async () => {});
    expect(request).not.toHaveBeenCalled();
    vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "true");
    renderHook(() => { useUserOverrides("", false); useEffectivePermissions("u", ""); }, setup());
    expect(request).not.toHaveBeenCalled();
  });
  it("loads enabled queries and invalidates every user/effective cache after saving", async () => {
    const { client, wrapper } = setup();
    request.mockResolvedValue({ data: { userId: "u", overrides: [] } });
    const queries = renderHook(() => ({ overrides: useUserOverrides("u"), effective: useEffectivePermissions("u", "s") }), { wrapper });
    await waitFor(() => expect(queries.result.current.overrides.isSuccess).toBe(true));
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const mutation = renderHook(() => useSaveUserOverrides("u"), { wrapper });
    await act(async () => { await mutation.result.current.mutateAsync([]); });
    expect(client.getQueryData(overrideKeys.user("u"))).toEqual({ userId: "u", overrides: [] });
    for (const key of [["permission-overrides", "u"], ["effective-permissions", "u"], ["/api/v1/users"], ["/api/v1/users/u"], ["permission-history"]]) expect(invalidate).toHaveBeenCalledWith({ queryKey: key });
  });
  it("does not report a successful PUT as failed when invalidation partially fails", async () => {
    const { client, wrapper } = setup();
    request.mockResolvedValue({ data: { userId: "u", overrides: [] } });
    vi.spyOn(client, "invalidateQueries").mockRejectedValueOnce(new Error("refetch unavailable")).mockResolvedValue(undefined);
    const mutation = renderHook(() => useSaveUserOverrides("u"), { wrapper });
    await act(async () => { await mutation.result.current.mutateAsync([]); });
    await waitFor(() => expect(mutation.result.current.isSuccess).toBe(true));
    expect(client.getMutationCache().getAll()[0].options.meta).toEqual({ handledStatuses: "all" });
  });
  it("blocks mutation traffic too when the rollout flag is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "false");
    const mutation = renderHook(() => useSaveUserOverrides("u"), setup());
    await act(async () => { await expect(mutation.result.current.mutateAsync([])).rejects.toThrow("disabled"); });
    expect(request).not.toHaveBeenCalled();
  });
});
