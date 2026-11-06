// @vitest-environment jsdom
/**
 * @file permissionRevoke.dom.test.ts
 * @description auth.revoked with a PERMISSION reason (Custom access deny, role change) must NOT sign the user
 * out. It stops the socket, blocks reconnects until the next login, and asks /auth/me to refetch so the nav
 * hides Messages. Token / account reasons still sign out.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MessagesRealtimeManager, isPermissionRevocation } from "../realtime";
import { useAuthStore } from "@/stores/authStore";
import { PERMISSIONS_CHANGED_EVENT } from "@/features/auth/effectivePermissions";

describe("isPermissionRevocation", () => {
  it("is true for the gateway permission reasons", () => {
    expect(isPermissionRevocation("Permission messages.read revoked or not granted")).toBe(true);
    expect(isPermissionRevocation("Permission messages.read revoked")).toBe(true);
  });

  it("is false for session / token / account reasons", () => {
    expect(isPermissionRevocation("Token expired")).toBe(false);
    expect(isPermissionRevocation("Token missing")).toBe(false);
    expect(isPermissionRevocation("Invalid token payload")).toBe(false);
    expect(isPermissionRevocation("User account suspended")).toBe(false);
    expect(isPermissionRevocation("User account suspended or not found")).toBe(false);
    expect(isPermissionRevocation(undefined)).toBe(false);
    expect(isPermissionRevocation("")).toBe(false);
  });
});

describe("handleAuthRevoked", () => {
  const logout = vi.fn();
  let manager: MessagesRealtimeManager;

  beforeEach(() => {
    logout.mockClear();
    useAuthStore.setState({ logout } as never);
    manager = new MessagesRealtimeManager();
    manager._resetForTesting();
  });

  it("permission reason: stays signed in, blocks reconnect, announces the change", () => {
    const heard = vi.fn();
    window.addEventListener(PERMISSIONS_CHANGED_EVENT, heard);

    manager._handleAuthRevokedForTesting({ reason: "Permission messages.read revoked or not granted" });

    expect(logout).not.toHaveBeenCalled();
    expect(manager._isPermissionDeniedForTesting()).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);

    // connect() must be a no-op while denied (no reconnect loop)
    manager.connect();
    expect(manager.getStatus()).toBe("disconnected");

    window.removeEventListener(PERMISSIONS_CHANGED_EVENT, heard);
  });
});
