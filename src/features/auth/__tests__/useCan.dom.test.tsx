/**
 * @vitest-environment jsdom
 * @description useEffectivePermissions / useCan: unknown never decides, known allows or denies, and a
 * facility switch refetches for the new X-Site-Id. The network is mocked; no real API is used.
 */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffectivePermissions, useCan } from "../hooks/useCan";
import { useSiteStore } from "@/stores/siteStore";
import { installMeFetch, signIn, type MeReply } from "./meFetchStub";

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrap = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrap;
}

function setup(replies: Record<string, MeReply>) {
  const net = installMeFetch(replies);
  signIn("technician", "site-a");
  return net;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useCan: unknown", () => {
  it("is undefined and not ready while /auth/me is still loading", () => {
    setup({ "site-a": "pending" });
    const { result } = renderHook(() => ({ can: useCan("messages.read"), perms: useEffectivePermissions() }), { wrapper: wrapper() });
    expect(result.current.can).toBeUndefined();
    expect(result.current.perms.keys).toBeNull();
    expect(result.current.perms.ready).toBe(false);
  });

  it("is undefined (ready) when the server does not send activePermissions", async () => {
    setup({ "site-a": { status: 200 } });
    const { result } = renderHook(() => ({ can: useCan("messages.read"), perms: useEffectivePermissions() }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.perms.ready).toBe(true));
    expect(result.current.perms.keys).toBeNull();
    expect(result.current.can).toBeUndefined();
  });

  it("is undefined when the request fails", async () => {
    setup({ "site-a": { status: 500 } });
    const { result } = renderHook(() => ({ can: useCan("messages.read"), perms: useEffectivePermissions() }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.perms.ready).toBe(true));
    expect(result.current.can).toBeUndefined();
  });

  it("is undefined when activePermissions is not an array of strings", async () => {
    setup({ "site-a": { status: 200, activePermissions: { "messages.read": true } } });
    const { result } = renderHook(() => ({ can: useCan("messages.read"), perms: useEffectivePermissions() }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.perms.ready).toBe(true));
    expect(result.current.can).toBeUndefined();
  });

  it("is undefined when no facility is selected, even if the server sent a list", async () => {
    installMeFetch({ "": { status: 200, activePermissions: [] } });
    signIn("technician", null);
    const { result } = renderHook(() => ({ can: useCan("messages.read"), perms: useEffectivePermissions() }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.perms.ready).toBe(true));
    expect(result.current.can).toBeUndefined();
  });
});

describe("useCan: known", () => {
  it("returns true for a held key and false for a missing key", async () => {
    setup({ "site-a": { status: 200, activePermissions: ["work_orders.read", "messages.send"] } });
    const { result } = renderHook(
      () => ({ read: useCan("messages.read"), send: useCan("messages.send"), perms: useEffectivePermissions() }),
      { wrapper: wrapper() }
    );
    await waitFor(() => expect(result.current.perms.ready).toBe(true));
    expect(result.current.send).toBe(true);
    expect(result.current.read).toBe(false);
    expect(result.current.perms.keys?.has("work_orders.read")).toBe(true);
  });

  it("treats an empty list as known: every key is false", async () => {
    setup({ "site-a": { status: 200, activePermissions: [] } });
    const { result } = renderHook(() => useCan("messages.read"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current).toBe(false));
  });
});

describe("useCan: facility switch", () => {
  it("refetches with the new X-Site-Id and never shows the old facility's list for the new one", async () => {
    const net = setup({
      "site-a": { status: 200, activePermissions: ["messages.read"] },
      "site-b": { status: 200, activePermissions: [] },
    });
    const { result } = renderHook(() => useCan("messages.read"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current).toBe(true));

    act(() => useSiteStore.setState({ activeSiteId: "site-b" }));
    // The new key has no data yet: unknown (not site-a's "true") until site-b answers
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe(false));

    expect(net.meCalls().map((c) => c.siteId)).toEqual(["site-a", "site-b"]);
  });
});
