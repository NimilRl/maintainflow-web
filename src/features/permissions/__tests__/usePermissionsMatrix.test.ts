// @vitest-environment jsdom
/**
 * @file usePermissionsMatrix.test.ts
 * @description Hook tests for usePermissionsMatrix logic and state transitions.
 */

import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { usePermissionsMatrix } from "../hooks/usePermissionsMatrix";
import type { RoleResponseDto } from "@/lib/api/generated/model";

// Mock dependencies
const mockUpdateRole = vi.fn();
const mockRoles: RoleResponseDto[] = [
  {
    id: "r-custom",
    name: "Custom Tech",
    isSystemRole: false,
    rolePermissions: [
      { permission: { id: "p1", key: "work_orders.view", description: "View WO" } },
    ],
  },
  {
    id: "r-admin",
    name: "Admin",
    isSystemRole: true,
    rolePermissions: [
      { permission: { id: "p1", key: "work_orders.view", description: "View WO" } },
      { permission: { id: "p2", key: "work_orders.create", description: "Create WO" } },
      { permission: { id: "p3", key: "assets.view", description: "View Assets" } },
    ],
  },
];

vi.mock("@/features/roles/hooks/useRoles", () => ({
  useRoles: () => ({
    roles: mockRoles,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    updateRole: mockUpdateRole,
    isUpdating: false,
  }),
}));

vi.mock("@/stores/authStore", () => ({
  useAuthStore: () => ({
    user: { id: "u1", role: "admin" },
    isLoading: false,
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("usePermissionsMatrix", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sorts system roles first", () => {
    const { result } = renderHook(() => usePermissionsMatrix());
    expect(result.current.roles[0].isSystemRole).toBe(true);
    expect(result.current.roles[0].name).toBe("Admin");
    expect(result.current.roles[1].isSystemRole).toBe(false);
    expect(result.current.roles[1].name).toBe("Custom Tech");
  });

  it("extracts unique permission catalogue", () => {
    const { result } = renderHook(() => usePermissionsMatrix());
    expect(result.current.catalogue.map((c) => c.key)).toEqual([
      "assets.view",
      "work_orders.create",
      "work_orders.view",
    ]);
  });

  it("toggles permission for custom role and tracks unsaved changes", () => {
    const { result } = renderHook(() => usePermissionsMatrix());
    const customRole = result.current.roles[1];

    act(() => {
      result.current.togglePermission(customRole, "assets.view");
    });

    expect(result.current.totalUnsavedChanges).toBe(1);
    expect(result.current.hasPermission(customRole, "assets.view")).toBe(true);

    // Toggle back to original state
    act(() => {
      result.current.togglePermission(customRole, "assets.view");
    });

    expect(result.current.totalUnsavedChanges).toBe(0);
    expect(result.current.hasPermission(customRole, "assets.view")).toBe(false);
  });

  it("ignores toggling on system roles", () => {
    const { result } = renderHook(() => usePermissionsMatrix());
    const systemRole = result.current.roles[0];

    act(() => {
      result.current.togglePermission(systemRole, "assets.view");
    });

    expect(result.current.totalUnsavedChanges).toBe(0);
  });

  it("discards all unsaved drafts", () => {
    const { result } = renderHook(() => usePermissionsMatrix());
    const customRole = result.current.roles[1];

    act(() => {
      result.current.togglePermission(customRole, "assets.view");
    });
    expect(result.current.totalUnsavedChanges).toBe(1);

    act(() => {
      result.current.discardChanges();
    });
    expect(result.current.totalUnsavedChanges).toBe(0);
  });

  it("filters modules based on search query", () => {
    const { result } = renderHook(() => usePermissionsMatrix());

    act(() => {
      result.current.setSearchQuery("assets");
    });

    expect(result.current.modules).toHaveLength(1);
    expect(result.current.modules[0].module).toBe("assets");
  });
});
