import { describe, it, expect } from "vitest";
import { deriveRole } from "../hooks/useLogin";

describe("deriveRole", () => {
  it("reads system-role-admin from roleId when role object is absent (live login shape)", () => {
    expect(deriveRole([{ siteId: "s1", roleId: "system-role-admin" }] as never)).toBe("admin");
  });
  it("prefers the role slug when present", () => {
    expect(
      deriveRole([{ siteId: "s1", roleId: "x", role: { slug: "manager" } }] as never)
    ).toBe("manager");
  });
  it("picks the most permissive role across sites", () => {
    expect(
      deriveRole([
        { siteId: "s1", roleId: "system-role-technician" },
        { siteId: "s2", roleId: "system-role-manager" },
      ] as never)
    ).toBe("manager");
  });
  it("falls back to technician when nothing matches or no access", () => {
    expect(deriveRole([] as never)).toBe("technician");
    expect(deriveRole([{ siteId: "s1", roleId: "custom-uuid" }] as never)).toBe("technician");
  });

  // Deep's branch expected "owner" here; main keeps "admin" (the login payload does not say who
  // created the org, and every UI gate treats owner and admin the same).
  it("derives 'admin' when siteAccess contains system-role-admin", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-admin",
        site: { id: "site-1", name: "Main Site" },
      },
    ];
    expect(deriveRole(siteAccess)).toBe("admin");
  });

  it("derives 'owner' when siteAccess contains role slug with owner", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        role: { id: "r1", name: "Owner", slug: "organization-owner" },
      },
    ];
    expect(deriveRole(siteAccess)).toBe("owner");
  });

  it("derives 'technician' when siteAccess contains system-role-technician", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-technician",
        site: { id: "site-1", name: "Main Site" },
      },
    ];
    expect(deriveRole(siteAccess)).toBe("technician");
  });

  it("derives 'manager' when siteAccess contains system-role-manager", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-manager",
      },
    ];
    expect(deriveRole(siteAccess)).toBe("manager");
  });

  it("derives 'requester' when siteAccess contains system-role-requester", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-requester",
      },
    ];
    expect(deriveRole(siteAccess)).toBe("requester");
  });

  it("derives 'operator' when siteAccess contains system-role-viewer", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-viewer",
      },
    ];
    expect(deriveRole(siteAccess)).toBe("operator");
  });

  it("defaults to 'technician' when siteAccess is empty or undefined", () => {
    expect(deriveRole([])).toBe("technician");
    expect(deriveRole(undefined)).toBe("technician");
  });
});
