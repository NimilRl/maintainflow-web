// @vitest-environment jsdom
/** Rendered history states, access gating, partial failures, plain-language details and pagination. */
import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PermissionsHistoryTab } from "../components/PermissionsHistoryTab";
import { usePermissionHistory } from "../hooks/usePermissionHistory";
import { useAuthStore } from "@/stores/authStore";
import en from "@/i18n/messages/en.json";
vi.mock("../hooks/usePermissionHistory", () => ({ usePermissionHistory: vi.fn() }));
vi.mock("@/lib/api/generated/users/users", () => ({ useUsersControllerFindAll: () => ({ data: { data: [{ id: "tech", firstName: "Tech", lastName: "Y" }] } }) }));
vi.mock("@/features/roles/hooks/useRoles", () => ({ useRoles: () => ({ roles: [{ id: "r", name: "Technician" }] }) }));
const retry = vi.fn(); const more = vi.fn();
const base = { entries: [], total: 0, isLoading: false, isError: false, isFetching: false, hasNextPage: false, refetch: retry, loadMore: more };
const entry = { id: "e", action: "override.updated", entityType: "permission_override", entityId: "tech", createdAt: "2026-11-02T12:00:00Z", user: { name: "Admin X" }, details: { before: [], after: [{ permissionKey: "work_orders.create", effect: "deny", reason: "Safety" }] } };
function mount() { return render(<NextIntlClientProvider locale="en" messages={en} timeZone="UTC"><PermissionsHistoryTab /></NextIntlClientProvider>); }
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: { id: "admin", firstName: "Admin", lastName: "X", email: "a@test", role: "admin" } });
  vi.mocked(usePermissionHistory).mockReturnValue(base);
});
afterEach(cleanup);
describe("permissions history", () => {
  it("does not mount history for non-admins", () => {
    useAuthStore.setState({ user: null }); mount();
    expect(screen.getByRole("status").textContent).toContain("Only owners and administrators"); expect(usePermissionHistory).not.toHaveBeenCalled();
  });
  it("renders loading", () => {
    vi.mocked(usePermissionHistory).mockReturnValue({ ...base, isLoading: true }); mount(); expect(screen.getByRole("status").textContent).toContain("Loading permissions history");
  });
  it("renders empty", () => { mount(); expect(screen.getByRole("status").textContent).toBe("No permission changes recorded yet."); });
  it("renders error and retry, never a false empty", () => {
    vi.mocked(usePermissionHistory).mockReturnValue({ ...base, isError: true }); mount(); expect(screen.getByRole("alert").textContent).toContain("Some history could not be loaded");
    expect(screen.queryByText("No permission changes recorded yet.")).toBeNull(); fireEvent.click(screen.getByRole("button", { name: "Retry" })); expect(retry).toHaveBeenCalled();
  });
  it("renders both types with honest totals, expandable plain-language details and load more", () => {
    vi.mocked(usePermissionHistory).mockReturnValue({ ...base, entries: [entry, { ...entry, id: "role", entityType: "role", entityId: "r", action: "role.updated", details: { before: { permissionKeys: [] }, after: { permissionKeys: ["assets.read"] } } }], total: 101, hasNextPage: true });
    mount(); expect(screen.getByRole("status").textContent).toBe("2 of 101 permission changes loaded");
    expect(screen.getAllByText("Admin X blocked Work orders: create for Tech Y")[0].textContent).toContain("blocked");
    expect(screen.getByText("Admin X changed Technician").textContent).toContain("Technician");
    expect(screen.getByText("Admin X allowed Assets: view for Technician").textContent).toContain("Assets: view");
    fireEvent.click(screen.getAllByText("View details")[0]); expect(screen.getByText("Reason: Safety").textContent).toBe("Reason: Safety");
    fireEvent.click(screen.getByRole("button", { name: "Load more" })); expect(more).toHaveBeenCalled();
  });
  it("keeps partial results with an error and does not invent missing totals", () => {
    vi.mocked(usePermissionHistory).mockReturnValue({ ...base, entries: [entry], total: undefined, isError: true }); mount();
    expect(screen.getByRole("alert").textContent).toContain("Some history"); expect(screen.getByRole("status").textContent).toBe("1 permission changes loaded");
  });
});
