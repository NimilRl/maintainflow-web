/**
 * @file navPermissions.test.ts
 * @description getNavItemsForSection with an effective permission set: a KNOWN set without the item's key
 * hides it; an UNKNOWN set (null/undefined) leaves the role check alone.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getNavItemsForSection, NAV_ITEMS } from "../navConfig";

const original = process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
beforeEach(() => {
  process.env.NEXT_PUBLIC_MESSAGES_ENABLED = "true";
});
afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
  else process.env.NEXT_PUBLIC_MESSAGES_ENABLED = original;
});

const ids = (perms?: ReadonlySet<string> | null, role: "technician" | "admin" = "technician") =>
  getNavItemsForSection("work", role, perms).map((i) => i.id);

describe("nav item permission", () => {
  it("messages declares messages.read", () => {
    expect(NAV_ITEMS.find((i) => i.id === "messages")?.permission).toBe("messages.read");
  });

  it("hides Messages when the set is known and lacks messages.read", () => {
    expect(ids(new Set(["work_orders.read"]))).not.toContain("messages");
    expect(ids(new Set())).not.toContain("messages");
  });

  it("keeps Messages when the set is known and has messages.read", () => {
    expect(ids(new Set(["messages.read"]))).toContain("messages");
  });

  it("keeps Messages by role when the set is unknown (null or not passed)", () => {
    expect(ids(null)).toContain("messages");
    expect(ids(undefined)).toContain("messages");
  });

  it("does not hide items that declare no permission, even with an empty known set", () => {
    expect(ids(new Set())).toContain("work-orders");
  });

  it("still applies the role check on top", () => {
    const withPerm = new Set(["messages.read"]);
    const all = (role: "technician" | "admin") =>
      NAV_ITEMS.filter((i) => i.roles.includes(role) === false).map((i) => i.id);
    for (const id of all("technician")) {
      expect(getNavItemsForSection("work", "technician", withPerm).map((i) => i.id)).not.toContain(id);
    }
  });

  it("the flag still wins: Messages stays hidden when the flag is off even if the permission is held", () => {
    delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
    expect(ids(new Set(["messages.read"]))).not.toContain("messages");
  });
});
