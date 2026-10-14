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
});
