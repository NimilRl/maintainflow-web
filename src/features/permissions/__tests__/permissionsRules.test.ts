/**
 * @file permissionsRules.test.ts
 * @description Unit tests for permissionsRules pure helpers and permissions access checks.
 */

import { describe, it, expect } from "vitest";
import {
  humanizeModuleName,
  getPermissionModule,
  groupPermissionsByModule,
  buildCatalogue,
  diffRolePermissions,
  buildUpdatePayload,
  isRoleEditable,
  countGranted,
  wouldLoseRolesAccess,
} from "../permissionsRules";
import { canManagePermissions } from "@/lib/permissions";
import type { RoleResponseDto } from "@/lib/api/generated/model";

describe("permissionsRules", () => {
  describe("humanizeModuleName", () => {
    it("humanizes snake_case module names", () => {
      expect(humanizeModuleName("work_orders")).toBe("Work orders");
      expect(humanizeModuleName("audit_log")).toBe("Audit log");
      expect(humanizeModuleName("preventive_maintenance")).toBe("Preventive maintenance");
    });

    it("humanizes general module names", () => {
      expect(humanizeModuleName("assets")).toBe("Assets");
      expect(humanizeModuleName("users")).toBe("Users");
    });

    it("handles empty strings", () => {
      expect(humanizeModuleName("")).toBe("");
    });
  });

  describe("getPermissionModule", () => {
    it("extracts module before the first dot", () => {
      expect(getPermissionModule("work_orders.read")).toBe("work_orders");
      expect(getPermissionModule("assets.create")).toBe("assets");
      expect(getPermissionModule("roles.permissions.manage")).toBe("roles");
    });

    it("falls back to full key if no dot exists", () => {
      expect(getPermissionModule("all_access")).toBe("all_access");
      expect(getPermissionModule("")).toBe("general");
    });
  });

  describe("groupPermissionsByModule", () => {
    it("groups and sorts permissions by module", () => {
      const perms = [
        "work_orders.view",
        "assets.view",
        "work_orders.create",
        "assets.delete",
      ];
      const grouped = groupPermissionsByModule(perms);

      expect(grouped).toHaveLength(2);
      expect(grouped[0].module).toBe("assets");
      expect(grouped[0].title).toBe("Assets");
      expect(grouped[0].permissions.map((p) => p.key)).toEqual([
        "assets.delete",
        "assets.view",
      ]);

      expect(grouped[1].module).toBe("work_orders");
      expect(grouped[1].title).toBe("Work orders");
      expect(grouped[1].permissions.map((p) => p.key)).toEqual([
        "work_orders.create",
        "work_orders.view",
      ]);
    });
  });

  describe("buildCatalogue", () => {
    it("builds unified distinct permission list from all roles", () => {
      const roles: RoleResponseDto[] = [
        {
          id: "r1",
          name: "Admin",
          isSystemRole: true,
          rolePermissions: [
            {
              permission: {
                id: "p1",
                key: "work_orders.view",
                description: "View work orders",
              },
            },
            {
              permission: {
                id: "p2",
                key: "work_orders.create",
                description: "Create work orders",
              },
            },
          ],
        },
        {
          id: "r2",
          name: "Technician",
          isSystemRole: true,
          rolePermissions: [
            {
              permission: {
                id: "p1",
                key: "work_orders.view",
                description: "View work orders",
              },
            },
            {
              permission: {
                id: "p3",
                key: "assets.view",
                description: "View assets",
              },
            },
          ],
        },
      ];

      const catalogue = buildCatalogue(roles);
      expect(catalogue).toHaveLength(3);
      expect(catalogue.map((c) => c.key)).toEqual([
        "assets.view",
        "work_orders.create",
        "work_orders.view",
      ]);
      expect(catalogue.find((c) => c.key === "assets.view")?.module).toBe("assets");
    });
  });

  describe("diffRolePermissions", () => {
    it("accurately identifies granted and revoked keys", () => {
      const original = ["assets.view", "work_orders.view", "work_orders.create"];
      const draft = ["assets.view", "work_orders.view", "assets.create"];

      const diff = diffRolePermissions(original, draft);
      expect(diff.granted).toEqual(["assets.create"]);
      expect(diff.revoked).toEqual(["work_orders.create"]);
    });

    it("returns empty arrays when unchanged", () => {
      const original = ["assets.view"];
      const draft = ["assets.view"];
      const diff = diffRolePermissions(original, draft);
      expect(diff.granted).toEqual([]);
      expect(diff.revoked).toEqual([]);
    });
  });

  describe("buildUpdatePayload", () => {
    it("sorts and dedupes permission keys", () => {
      const draft = ["work_orders.view", "assets.view", "assets.view", "audit.view"];
      const payload = buildUpdatePayload(draft);
      expect(payload).toEqual({
        permissionKeys: ["assets.view", "audit.view", "work_orders.view"],
      });
    });
  });

  describe("isRoleEditable", () => {
    it("returns false for system roles", () => {
      expect(isRoleEditable({ isSystemRole: true })).toBe(false);
    });

    it("returns true for custom roles", () => {
      expect(isRoleEditable({ isSystemRole: false })).toBe(true);
    });

    it("returns false for null/undefined", () => {
      expect(isRoleEditable(null)).toBe(false);
      expect(isRoleEditable(undefined)).toBe(false);
    });
  });

  describe("countGranted", () => {
    it("counts granted permissions from role", () => {
      const role: RoleResponseDto = {
        id: "r1",
        name: "Custom Manager",
        isSystemRole: false,
        rolePermissions: [
          { permission: { id: "p1", key: "wo.view", description: "" } },
          { permission: { id: "p2", key: "wo.edit", description: "" } },
        ],
      };

      expect(countGranted(role, ["wo.view", "wo.edit", "wo.delete"])).toBe(2);
      expect(countGranted(role, ["wo.delete"])).toBe(0);
    });

    it("counts granted permissions from string array", () => {
      const granted = ["wo.view", "assets.view"];
      expect(countGranted(granted, ["wo.view", "wo.create", "assets.view"])).toBe(2);
    });
  });

  describe("wouldLoseRolesAccess", () => {
    it("detects when custom role drops all its roles.* permissions", () => {
      const original = ["work_orders.view", "roles.read", "roles.update"];
      const draftWithRoles = ["work_orders.view", "roles.read"];
      const draftWithoutRoles = ["work_orders.view"];

      expect(wouldLoseRolesAccess(original, draftWithRoles)).toBe(false);
      expect(wouldLoseRolesAccess(original, draftWithoutRoles)).toBe(true);
    });

    it("returns false if role never had roles.* permissions", () => {
      const original = ["work_orders.view"];
      const draft = ["assets.view"];
      expect(wouldLoseRolesAccess(original, draft)).toBe(false);
    });
  });

  describe("canManagePermissions", () => {
    it("permits owner and admin", () => {
      expect(canManagePermissions({ role: "owner" })).toBe(true);
      expect(canManagePermissions({ role: "admin" })).toBe(true);
    });

    it("restricts manager, technician, requester, operator", () => {
      expect(canManagePermissions({ role: "manager" })).toBe(false);
      expect(canManagePermissions({ role: "technician" })).toBe(false);
      expect(canManagePermissions({ role: "requester" })).toBe(false);
      expect(canManagePermissions({ role: "operator" })).toBe(false);
    });
  });
});
