/**
 * @file workspaceStorage.test.ts
 * @description Unit tests for multi-tenant workspace caching and retrieval.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  getKnownWorkspaces,
  saveKnownWorkspace,
  COMPANY_SLUG_KEY,
} from "../utils/workspaceStorage";

// Mock localStorage in Node environment
const storage = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, String(value)),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
};

// Set on global
Object.defineProperty(globalThis, "window", {
  value: { localStorage: mockLocalStorage },
  writable: true,
});
Object.defineProperty(globalThis, "localStorage", {
  value: mockLocalStorage,
  writable: true,
});

describe("workspaceStorage", () => {
  beforeEach(() => {
    mockLocalStorage.clear();
  });

  it("returns empty array when no workspaces are stored", () => {
    expect(getKnownWorkspaces("user@example.com")).toEqual([]);
  });

  it("saves and retrieves a known workspace for an email", () => {
    saveKnownWorkspace("user@example.com", {
      slug: "acme-corp",
      name: "Acme Corp",
    });

    const workspaces = getKnownWorkspaces("user@example.com");
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0]).toEqual({ slug: "acme-corp", name: "Acme Corp" });
    expect(mockLocalStorage.getItem(COMPANY_SLUG_KEY)).toBe("acme-corp");
  });

  it("normalizes email to lowercase and trims whitespace", () => {
    saveKnownWorkspace("  User.Test@Example.COM  ", {
      slug: "alpha-logistics",
      name: "Alpha Logistics",
    });

    const workspaces = getKnownWorkspaces("user.test@example.com");
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0].slug).toBe("alpha-logistics");
  });

  it("handles multiple workspaces for the same email without duplicating", () => {
    saveKnownWorkspace("user@example.com", {
      slug: "tenant-one",
      name: "Tenant One",
    });
    saveKnownWorkspace("user@example.com", {
      slug: "tenant-two",
      name: "Tenant Two",
    });
    // Re-saving tenant-one should move it to top and not duplicate
    saveKnownWorkspace("user@example.com", {
      slug: "tenant-one",
      name: "Tenant One Updated",
    });

    const workspaces = getKnownWorkspaces("user@example.com");
    expect(workspaces).toHaveLength(2);
    expect(workspaces[0].slug).toBe("tenant-one");
    expect(workspaces[0].name).toBe("Tenant One Updated");
    expect(workspaces[1].slug).toBe("tenant-two");
  });

  it("includes last company slug if not already present in list", () => {
    mockLocalStorage.setItem(COMPANY_SLUG_KEY, "fallback-slug");
    const workspaces = getKnownWorkspaces("newuser@example.com");
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0].slug).toBe("fallback-slug");
  });
});
