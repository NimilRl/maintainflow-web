// @vitest-environment jsdom
/**
 * A transient refresh failure (rate limit / 5xx / network) keeps the session, so the guard must keep
 * retrying with backoff instead of sitting on the skeleton forever. A dead session still redirects.
 */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { useAuthStore } from "@/stores/authStore";

const replace = vi.hoisted(() => vi.fn());
const ensureSession = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/api/client", () => ({ ensureSession }));
vi.mock("@/components/states/LoadingState", () => ({ LoadingState: () => <div data-testid="skeleton" /> }));

import { AuthGuard } from "../components/AuthGuard";

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: null,
    refreshToken: "rt-1",
    userId: "u1",
    isAuthenticated: true,
    isLoading: false,
    initAuth: () => undefined,
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("AuthGuard retry on transient refresh failure", () => {
  it("retries with backoff (5s, then 10s) while the session is kept", async () => {
    ensureSession.mockResolvedValue(null); // transient failure: refresh token still present
    render(<AuthGuard>child</AuthGuard>);
    await flush();
    expect(ensureSession).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(4_999); });
    expect(ensureSession).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    await flush();
    expect(ensureSession).toHaveBeenCalledTimes(2);

    await act(async () => { await vi.advanceTimersByTimeAsync(9_999); });
    expect(ensureSession).toHaveBeenCalledTimes(2);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    await flush();
    expect(ensureSession).toHaveBeenCalledTimes(3);
    expect(replace).not.toHaveBeenCalled(); // never bounced to /login
  });

  it("stops retrying once a token arrives and shows the page", async () => {
    ensureSession.mockImplementationOnce(async () => null).mockImplementationOnce(async () => {
      useAuthStore.setState({ accessToken: "at-new" });
      return "at-new";
    });
    const { getByText } = render(<AuthGuard>child</AuthGuard>);
    await flush();
    await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    await flush();
    expect(getByText("child")).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(ensureSession).toHaveBeenCalledTimes(2);
  });

  it("does not retry when the session is dead (logged out): redirects to /login", async () => {
    ensureSession.mockImplementation(async () => {
      useAuthStore.setState({ refreshToken: null, isAuthenticated: false });
      return null;
    });
    render(<AuthGuard>child</AuthGuard>);
    await flush();
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(ensureSession).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
