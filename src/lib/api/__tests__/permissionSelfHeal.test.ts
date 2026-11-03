/**
 * @file permissionSelfHeal.test.ts
 * @description A 403 "missing permission" from any query or mutation refetches ["auth","me"], at most once per
 * 30 seconds, with no toast of its own. Uses the real app QueryClient factory; the network is not involved.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ApiError, parseErrorResponse } from "../client";
import {
  createPermissionSelfHeal,
  isPermissionDenied,
  SELF_HEAL_WINDOW_MS,
} from "../permissionSelfHeal";

const toast = vi.hoisted(() => ({ error: vi.fn(), warning: vi.fn(), success: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { createAppQueryClient } from "../queryClient";

const denied = () => new ApiError(403, "Missing required permission: messages.read", null);

describe("isPermissionDenied", () => {
  it("matches 403 with either server wording", () => {
    expect(isPermissionDenied(new ApiError(403, "Missing required permission: x"))).toBe(true);
    expect(isPermissionDenied(new ApiError(403, "You do not have access to this site"))).toBe(true);
  });

  it("matches the server wording even when the code-mapped message replaced it", () => {
    const err = parseErrorResponse(
      403,
      JSON.stringify({ error: { code: "FORBIDDEN", message: "Missing required permission: messages.read" }, request_id: "r" })
    );
    expect(err.message).toBe("You do not have permission to perform this action.");
    expect(isPermissionDenied(err)).toBe(true);
  });

  it("does not match other 403s, other statuses or non-API errors", () => {
    expect(isPermissionDenied(new ApiError(403, "Forbidden"))).toBe(false);
    expect(isPermissionDenied(new ApiError(401, "Missing required permission: x"))).toBe(false);
    expect(isPermissionDenied(new ApiError(500, "Missing required permission: x"))).toBe(false);
    expect(isPermissionDenied(new Error("Missing required permission: x"))).toBe(false);
    expect(isPermissionDenied(null)).toBe(false);
  });
});

describe("createPermissionSelfHeal", () => {
  it("invalidates once, ignores repeats inside the window and runs again after it", () => {
    const invalidate = vi.fn();
    let t = 1_000_000;
    const onError = createPermissionSelfHeal(invalidate, () => t);
    onError(denied());
    onError(denied());
    t += SELF_HEAL_WINDOW_MS - 1;
    onError(denied());
    expect(invalidate).toHaveBeenCalledTimes(1);
    t += 1;
    onError(denied());
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it("does not start the window for errors it ignores", () => {
    const invalidate = vi.fn();
    const onError = createPermissionSelfHeal(invalidate, () => 5);
    onError(new ApiError(403, "Forbidden"));
    onError(new ApiError(500, "x"));
    expect(invalidate).not.toHaveBeenCalled();
    onError(denied());
    expect(invalidate).toHaveBeenCalledTimes(1);
  });
});

describe("app QueryClient wiring", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    toast.error.mockClear();
    toast.warning.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  const failing = (client: ReturnType<typeof createAppQueryClient>, key: unknown[], err: Error) =>
    client.fetchQuery({ queryKey: key, queryFn: () => Promise.reject(err), retry: false }).catch(() => undefined);

  it("a burst of denied queries invalidates [auth,me] exactly once, without a toast", async () => {
    const client = createAppQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    await Promise.all([
      failing(client, ["a"], denied()),
      failing(client, ["b"], denied()),
      failing(client, ["c"], denied()),
    ]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["auth", "me"] });
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();

    // 29s later: still throttled. 31s after the first: allowed again.
    vi.setSystemTime(new Date("2026-11-03T12:00:29Z"));
    await failing(client, ["d"], denied());
    expect(spy).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-11-03T12:00:31Z"));
    await failing(client, ["e"], denied());
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("ignores other failures and a failing /auth/me itself", async () => {
    const client = createAppQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    await failing(client, ["x"], new ApiError(403, "Forbidden"));
    await failing(client, ["y"], new ApiError(500, "Server"));
    await failing(client, ["auth", "me", "site-a"], denied());
    expect(spy).not.toHaveBeenCalled();
  });

  it("a denied mutation also invalidates, and keeps its existing toast", async () => {
    const client = createAppQueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    await client
      .getMutationCache()
      .build(client, { mutationFn: () => Promise.reject(denied()) })
      .execute(undefined)
      .catch(() => undefined);
    expect(spy).toHaveBeenCalledTimes(1);
    // existing behaviour (handleApiError 403 -> warning toast) is unchanged
    expect(toast.warning).toHaveBeenCalledTimes(1);
  });
});
