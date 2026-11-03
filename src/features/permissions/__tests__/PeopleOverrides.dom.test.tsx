// @vitest-environment jsdom
/** Row-action integration: flag gating, own-row explanation and no list fan-out. */
import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PeopleAccessTab } from "../components/PeopleAccessTab";
import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import en from "@/i18n/messages/en.json";
const hooks = vi.hoisted(() => ({ overrides: vi.fn(), effective: vi.fn() }));
vi.mock("../api/overridesApi", () => ({ useUserOverrides: hooks.overrides, useEffectivePermissions: hooks.effective, useSaveUserOverrides: () => ({ mutateAsync: vi.fn(), isPending: false }) }));
vi.mock("@/features/users/hooks/useUsers", () => ({ useUsers: () => ({ users: [{ id: "admin", firstName: "Admin", lastName: "X", email: "a@test", status: "active" }, { id: "tech", firstName: "Tech", lastName: "Y", email: "t@test", status: "active" }], total: 2, refetch: vi.fn() }) }));
vi.mock("@/features/roles/hooks/useRoles", () => ({ useRoles: () => ({ roles: [] }) }));
vi.mock("@/lib/api/generated/sites/sites", () => ({ useSitesControllerFindAll: () => ({ data: { data: [{ id: "s", name: "Test facility" }] } }) }));
vi.mock("../components/UserAccessDialog", () => ({ UserAccessDialog: () => null }));
beforeEach(() => {
  vi.clearAllMocks(); vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "true");
  useAuthStore.setState({ userId: "admin", user: { id: "admin", firstName: "Admin", lastName: "X", email: "a@test", role: "admin" } });
  useSiteStore.setState({ activeSiteId: "s", sites: [{ id: "s", name: "Test facility" }] });
  hooks.overrides.mockReturnValue({ data: { userId: "tech", overrides: [{ permissionKey: "a", effect: "deny" }] } });
  hooks.effective.mockReturnValue({ data: { permissions: [], roleName: "Tech" } });
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
function mount() { return render(<NextIntlClientProvider locale="en" messages={en} timeZone="UTC"><PeopleAccessTab /></NextIntlClientProvider>); }
describe("People custom access integration", () => {
  it("does not render override UI or call its hooks when off", () => {
    vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "false"); mount();
    expect(screen.queryByRole("button", { name: "Custom access" })).toBeNull(); expect(hooks.overrides).not.toHaveBeenCalled(); expect(hooks.effective).not.toHaveBeenCalled();
  });
  it("disables own row and lazily loads only the selected person and count", () => {
    mount(); expect(hooks.overrides).not.toHaveBeenCalled();
    const own = screen.getByText("Admin X").closest("tr")!;
    expect(own.textContent).toContain(en.permissionAccess.ownDisabled);
    expect((within(own).getByRole("button", { name: "Custom access" }) as HTMLButtonElement).disabled).toBe(true);
    const tech = screen.getByText("Tech Y").closest("tr")!;
    fireEvent.click(within(tech).getByRole("button", { name: "Custom access" }));
    expect(hooks.overrides.mock.calls.every(([id]) => id === "tech")).toBe(true);
    expect(tech.textContent).toContain("1 custom"); expect(own.textContent).not.toContain("custom1");
  });
});
