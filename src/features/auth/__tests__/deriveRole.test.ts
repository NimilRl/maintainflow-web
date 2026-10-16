import { describe, it, expect } from "vitest";
import { deriveRole } from "../hooks/useLogin";

describe("deriveRole", () => {
  it("derives 'owner' when siteAccess contains system-role-admin", () => {
    const siteAccess = [
      {
        siteId: "site-1",
        roleId: "system-role-admin",
        site: { id: "site-1", name: "Main Site" },
      },
    ];
    expect(deriveRole(siteAccess)).toBe("owner");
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
