/**
 * @file permissionsPeopleRules.test.ts
 * @description Unit tests for People Access pure business rules and helper functions.
 * Validates diff calculation, safety checks for active facility self-lockout,
 * suspended user protection, friendly error translation, and role sorting.
 */

import { describe, it, expect } from "vitest";
import {
  buildAccessChanges,
  mapAccessError,
  canEditOwnRow,
  sortRolesSystemFirst,
} from "../permissionsPeopleRules";

describe("permissionsPeopleRules", () => {
  const mockSites = [
    { id: "site-1", name: "Detroit Plant" },
    { id: "site-2", name: "Chicago Warehouse" },
    { id: "site-3", name: "Austin Labs" },
  ];

  const mockRoles = [
    { id: "role-admin", name: "Administrator", isSystemRole: true },
    { id: "role-tech", name: "Technician", isSystemRole: true },
    { id: "role-custom-lead", name: "Shift Lead", isSystemRole: false },
    { id: "role-viewer", name: "Viewer", isSystemRole: true },
  ];

  describe("buildAccessChanges", () => {
    it("detects new role grants for sites previously without access", () => {
      const currentAccess: never[] = [];
      const desiredBySite = {
        "site-1": "role-admin",
      };

      const result = buildAccessChanges(currentAccess, desiredBySite, mockSites, mockRoles);

      expect(result.hasChanges).toBe(true);
      expect(result.grants).toHaveLength(1);
      expect(result.revokes).toHaveLength(0);
      expect(result.grants[0]).toEqual({
        siteId: "site-1",
        roleId: "role-admin",
        siteName: "Detroit Plant",
        roleName: "Administrator",
        type: "grant",
      });
    });

    it("detects role updates when changing an existing site's role", () => {
      const currentAccess = [
        {
          siteId: "site-1",
          roleId: "role-tech",
          site: { id: "site-1", name: "Detroit Plant" },
          role: { id: "role-tech", name: "Technician" },
        },
      ];
      const desiredBySite = {
        "site-1": "role-admin",
      };

      const result = buildAccessChanges(currentAccess, desiredBySite, mockSites, mockRoles);

      expect(result.hasChanges).toBe(true);
      expect(result.grants).toHaveLength(1);
      expect(result.revokes).toHaveLength(0);
      expect(result.grants[0]).toEqual({
        siteId: "site-1",
        roleId: "role-admin",
        siteName: "Detroit Plant",
        roleName: "Administrator",
        oldRoleName: "Technician",
        type: "update",
      });
    });

    it("detects revocation when a role is set to 'none' or empty", () => {
      const currentAccess = [
        {
          siteId: "site-2",
          roleId: "role-tech",
          site: { id: "site-2", name: "Chicago Warehouse" },
          role: { id: "role-tech", name: "Technician" },
        },
      ];
      const desiredBySite = {
        "site-2": "none",
      };

      const result = buildAccessChanges(currentAccess, desiredBySite, mockSites, mockRoles);

      expect(result.hasChanges).toBe(true);
      expect(result.grants).toHaveLength(0);
      expect(result.revokes).toHaveLength(1);
      expect(result.revokes[0]).toEqual({
        siteId: "site-2",
        siteName: "Chicago Warehouse",
        oldRoleName: "Technician",
        type: "revoke",
      });
    });

    it("ignores sites where desired role matches the current role", () => {
      const currentAccess = [
        {
          siteId: "site-1",
          roleId: "role-admin",
          site: { id: "site-1", name: "Detroit Plant" },
          role: { id: "role-admin", name: "Administrator" },
        },
      ];
      const desiredBySite = {
        "site-1": "role-admin",
        "site-3": "none",
      };

      const result = buildAccessChanges(currentAccess, desiredBySite, mockSites, mockRoles);

      expect(result.hasChanges).toBe(false);
      expect(result.grants).toHaveLength(0);
      expect(result.revokes).toHaveLength(0);
      expect(result.changes).toHaveLength(0);
    });

    it("correctly handles mixed batches with grants, updates, revokes, and unchanged sites", () => {
      const currentAccess = [
        {
          siteId: "site-1",
          roleId: "role-tech",
          site: { id: "site-1", name: "Detroit Plant" },
          role: { id: "role-tech", name: "Technician" },
        },
        {
          siteId: "site-2",
          roleId: "role-viewer",
          site: { id: "site-2", name: "Chicago Warehouse" },
          role: { id: "role-viewer", name: "Viewer" },
        },
      ];

      const desiredBySite = {
        "site-1": "role-admin", // update
        "site-2": "none", // revoke
        "site-3": "role-custom-lead", // grant
      };

      const result = buildAccessChanges(currentAccess, desiredBySite, mockSites, mockRoles);

      expect(result.hasChanges).toBe(true);
      expect(result.grants).toHaveLength(2);
      expect(result.revokes).toHaveLength(1);
      expect(result.changes).toHaveLength(3);

      const updateChange = result.grants.find((g) => g.siteId === "site-1");
      expect(updateChange?.type).toBe("update");
      expect(updateChange?.roleName).toBe("Administrator");
      expect(updateChange?.oldRoleName).toBe("Technician");

      const grantChange = result.grants.find((g) => g.siteId === "site-3");
      expect(grantChange?.type).toBe("grant");
      expect(grantChange?.roleName).toBe("Shift Lead");

      const revokeChange = result.revokes.find((r) => r.siteId === "site-2");
      expect(revokeChange?.type).toBe("revoke");
      expect(revokeChange?.oldRoleName).toBe("Viewer");
    });

    it("falls back to truncation IDs when site or role is not in lookup tables", () => {
      const currentAccess = [
        {
          siteId: "unknown-site-123456",
          roleId: "unknown-role-789012",
        },
      ];
      const desiredBySite = {
        "unknown-site-123456": "new-role-999999",
      };

      const result = buildAccessChanges(currentAccess, desiredBySite);

      expect(result.grants[0].siteName).toBe("Site unknown-");
      expect(result.grants[0].roleName).toBe("Role new-role");
      expect(result.grants[0].oldRoleName).toBe("Role unknown-");
    });
  });

  describe("mapAccessError", () => {
    it("translates ERR_LAST_ROLE_MANAGER error codes into user-friendly message", () => {
      expect(mapAccessError("ERR_LAST_ROLE_MANAGER")).toBe(
        "The organisation must keep at least one active user who can manage roles"
      );

      expect(
        mapAccessError({
          code: "ERR_LAST_ROLE_MANAGER",
        })
      ).toBe("The organisation must keep at least one active user who can manage roles");

      expect(
        mapAccessError({
          response: {
            status: 409,
            data: { message: "Conflict: last role manager in organization cannot be removed" },
          },
        })
      ).toBe("The organisation must keep at least one active user who can manage roles");
    });

    it("translates ERR_ROLE_ASSIGN_FORBIDDEN error codes into user-friendly message", () => {
      expect(mapAccessError("ERR_ROLE_ASSIGN_FORBIDDEN")).toBe(
        "You can't assign a role that has permissions you don't have"
      );

      expect(
        mapAccessError({
          code: "ERR_ROLE_ASSIGN_FORBIDDEN",
        })
      ).toBe("You can't assign a role that has permissions you don't have");

      expect(
        mapAccessError({
          response: {
            status: 403,
            data: { message: "Forbidden: role contains permissions you don't have" },
          },
        })
      ).toBe("You can't assign a role that has permissions you don't have");
    });

    it("handles 403 status code generically (not as a role-assignment error)", () => {
      expect(
        mapAccessError({
          response: {
            status: 403,
          },
        })
      ).toBe("You don't have permission to do this");
    });

    it("maps the role-editing guard codes", () => {
      expect(mapAccessError({ code: "ERR_PERMISSION_GRANT_FORBIDDEN", status: 403 })).toBe(
        "You can't grant permissions that you don't hold yourself"
      );
      expect(mapAccessError({ code: "ERR_CANNOT_EDIT_OWN_ROLE", status: 403 })).toBe(
        "You can't edit or delete a role that is assigned to you"
      );
      expect(mapAccessError({ code: "ERR_SYSTEM_ROLE_IMMUTABLE", status: 400 })).toBe(
        "System roles can't be changed"
      );
    });

    it("handles 404 status code", () => {
      expect(
        mapAccessError({
          response: {
            status: 404,
          },
        })
      ).toBe("The requested user or facility could not be found.");
    });

    it("extracts custom API error message strings", () => {
      expect(
        mapAccessError({
          response: {
            data: { message: "Site has been archived and cannot accept new users" },
          },
        })
      ).toBe("Site has been archived and cannot accept new users");
    });

    it("returns safe fallback when error is unknown or empty", () => {
      expect(mapAccessError(null)).toBe("Failed to update site access. Please try again.");
      expect(mapAccessError({})).toBe("Failed to update site access. Please try again.");
    });
  });

  describe("canEditOwnRow", () => {
    it("disallows modifying suspended users with clear explanation", () => {
      const result = canEditOwnRow(
        "admin-user",
        "suspended-user",
        "site-1",
        "site-1",
        "suspended"
      );

      expect(result.allowed).toBe(false);
      expect(result.canRevoke).toBe(false);
      expect(result.reason).toContain("Suspended users cannot be modified");
    });

    it("prevents logged-in user from revoking access to their ACTIVE facility", () => {
      // General check returns canRevoke: false
      const general = canEditOwnRow(
        "user-1",
        "user-1",
        "site-active",
        "site-active",
        "active"
      );
      expect(general.allowed).toBe(true);
      expect(general.canRevoke).toBe(false);
      expect(general.revokeReason).toBe(
        "You cannot revoke your own access to the active facility."
      );

      // Specific revoke action returns allowed: false
      const revokeAction = canEditOwnRow(
        "user-1",
        "user-1",
        "site-active",
        "site-active",
        "active",
        "revoke"
      );
      expect(revokeAction.allowed).toBe(false);
      expect(revokeAction.reason).toBe(
        "You cannot revoke your own access to the active facility."
      );
    });

    it("allows logged-in user to revoke access to a NON-active facility", () => {
      const result = canEditOwnRow(
        "user-1",
        "user-1",
        "site-other",
        "site-active",
        "active",
        "revoke"
      );
      expect(result.allowed).toBe(true);
      expect(result.canRevoke).toBe(true);
    });

    it("allows modifying other active teammates without restriction", () => {
      const result = canEditOwnRow(
        "user-1",
        "user-2",
        "site-active",
        "site-active",
        "active",
        "revoke"
      );
      expect(result.allowed).toBe(true);
      expect(result.canRevoke).toBe(true);
    });
  });

  describe("sortRolesSystemFirst", () => {
    it("sorts system roles first, then custom roles, with alphabetical secondary sort", () => {
      const roles = [
        { id: "custom-2", name: "Z Maintenance Specialist", isSystemRole: false },
        { id: "sys-viewer", name: "Viewer", isSystemRole: true },
        { id: "custom-1", name: "A Plant Electrician", isSystemRole: false },
        { id: "sys-admin", name: "Admin", isSystemRole: true },
      ];

      const sorted = sortRolesSystemFirst(roles);

      expect(sorted.map((r) => r.name)).toEqual([
        "Admin",
        "Viewer",
        "A Plant Electrician",
        "Z Maintenance Specialist",
      ]);
    });
  });
});
