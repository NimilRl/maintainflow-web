// @vitest-environment jsdom
/** Rendered editor states and save review with only the API bridge mocked. */
import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UserOverridesDialog } from "../components/UserOverridesDialog";
import { useAuthStore } from "@/stores/authStore";
import * as api from "../api/overridesApi";
import en from "@/i18n/messages/en.json";
vi.mock("../api/overridesApi", () => ({ useUserOverrides: vi.fn(), useEffectivePermissions: vi.fn(), useSaveUserOverrides: vi.fn() }));
const save = vi.fn();
const retry = vi.fn();
const target = { id: "tech", firstName: "Tech", lastName: "Y", email: "tech@example.test", status: "active" };
const server: api.UserOverrides = { userId: "tech", overrides: [] };
const effective: api.EffectivePermissions = { userId: "tech", siteId: "s", roleId: "r", roleName: "Technician", permissions: [{ key: "work_orders.create", granted: true, source: "role" }, { key: "assets.read", granted: false, source: "none" }] };
function query<T>(data: T | undefined, options = {}) { return { data, isLoading: false, isError: false, refetch: retry, ...options }; }
function mount(props = {}) {
  const onOpenChange = vi.fn(); const onCount = vi.fn();
  const view = render(<NextIntlClientProvider locale="en" messages={en} timeZone="UTC"><UserOverridesDialog open onOpenChange={onOpenChange} user={target} siteId="s" onCount={onCount} {...props} /></NextIntlClientProvider>);
  return { ...view, onOpenChange, onCount };
}
async function choose(state: string) {
  const actor = userEvent.setup();
  await actor.click(screen.getByRole("combobox", { name: "Custom access for Work orders: create" }));
  await actor.click(await screen.findByRole("option", { name: state }));
}
beforeEach(() => {
  vi.clearAllMocks(); vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", "true");
  useAuthStore.setState({ userId: "admin", user: { id: "admin", email: "admin@example.test", firstName: "Admin", lastName: "X", role: "admin" } });
  vi.mocked(api.useUserOverrides).mockReturnValue(query(server) as unknown as ReturnType<typeof api.useUserOverrides>);
  vi.mocked(api.useEffectivePermissions).mockReturnValue(query(effective) as unknown as ReturnType<typeof api.useEffectivePermissions>);
  vi.mocked(api.useSaveUserOverrides).mockReturnValue({ mutateAsync: save, isPending: false } as unknown as unknown as ReturnType<typeof api.useSaveUserOverrides>);
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
describe("custom access dialog", () => {
  it.each(["false", "", "TRUE"])("flag %s renders nothing and mounts no API hooks", (flag) => {
    vi.stubEnv("NEXT_PUBLIC_PERMISSION_OVERRIDES_ENABLED", flag);
    const { container } = mount(); expect(container.textContent).toBe("");
    expect(api.useUserOverrides).not.toHaveBeenCalled(); expect(api.useEffectivePermissions).not.toHaveBeenCalled(); expect(api.useSaveUserOverrides).not.toHaveBeenCalled();
  });
  it("does not mount hooks for a non-admin or a closed dialog", () => {
    useAuthStore.setState({ user: { id: "tech", firstName: "T", lastName: "Y", email: "t@test", role: "technician" } });
    mount(); expect(api.useUserOverrides).not.toHaveBeenCalled();
    cleanup(); useAuthStore.setState({ user: { id: "admin", firstName: "A", lastName: "X", email: "a@test", role: "admin" } });
    mount({ open: false }); expect(api.useUserOverrides).not.toHaveBeenCalled();
  });
  it("shows loading and partial read failure with retry, never an editable partial form", () => {
    vi.mocked(api.useUserOverrides).mockReturnValue(query(undefined, { isLoading: true }) as unknown as ReturnType<typeof api.useUserOverrides>);
    const { unmount } = mount(); expect(screen.getByRole("status").textContent).toContain("Loading"); unmount();
    vi.mocked(api.useUserOverrides).mockReturnValue(query(server) as unknown as ReturnType<typeof api.useUserOverrides>);
    vi.mocked(api.useEffectivePermissions).mockReturnValue(query(undefined, { isError: true }) as unknown as ReturnType<typeof api.useEffectivePermissions>);
    mount(); expect(screen.getByRole("alert").textContent).toContain("Could not load all access data");
    expect(screen.queryByRole("combobox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" })); expect(retry).toHaveBeenCalledTimes(2); expect(save).not.toHaveBeenCalled();
  });
  it("shows empty catalogue, search empty and custom filter states", async () => {
    vi.mocked(api.useEffectivePermissions).mockReturnValue(query({ ...effective, permissions: [] }) as unknown as ReturnType<typeof api.useEffectivePermissions>);
    const { unmount } = mount(); expect(screen.getByRole("status").textContent).toBe("No permissions are available."); unmount();
    vi.mocked(api.useEffectivePermissions).mockReturnValue(query(effective) as unknown as ReturnType<typeof api.useEffectivePermissions>);
    mount(); fireEvent.change(screen.getByRole("textbox", { name: "Search permissions" }), { target: { value: "unmatched" } });
    expect(screen.getByRole("status").textContent).toBe("No matching permissions.");
    fireEvent.change(screen.getByRole("textbox", { name: "Search permissions" }), { target: { value: "" } });
    fireEvent.click(screen.getByRole("checkbox")); expect(screen.getByRole("status").textContent).toBe("No matching permissions.");
  });
  it("disables own and suspended controls with a rendered explanation", () => {
    const { unmount } = mount({ user: { ...target, id: "admin" } });
    expect(screen.getByRole("status").textContent).toBe(en.permissionAccess.ownDisabled);
    expect((screen.getAllByRole("combobox")[0] as HTMLButtonElement).disabled).toBe(true); unmount();
    mount({ user: { ...target, status: "suspended" } }); expect(screen.getByRole("status").textContent).toBe(en.permissionAccess.suspendedDisabled);
  });
  it("shows saved access/source labels and lazy count; reviews before saving a complete replacement", async () => {
    save.mockResolvedValue({ userId: "tech", overrides: [{ permissionKey: "work_orders.create", effect: "deny" }] });
    const view = mount(); expect(view.onCount).toHaveBeenCalledWith("tech", 0);
    expect(screen.getByText(/From role · Access granted/).textContent).toContain("From role");
    await choose("Deny");
    fireEvent.change(screen.getByRole("textbox", { name: /Reason for Work orders/ }), { target: { value: "Safety" } });
    fireEvent.click(screen.getByRole("button", { name: "Review changes" }));
    const dialog = await screen.findByRole("dialog", { name: "Review changes" });
    expect(within(dialog).getByText("Work orders: create: Deny").textContent).toContain("Deny"); expect(save).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Save custom access" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Custom access saved."));
    expect(save).toHaveBeenCalledWith([{ permissionKey: "work_orders.create", effect: "deny", reason: "Safety" }]);
    expect(view.onCount).toHaveBeenLastCalledWith("tech", 1);
  });
  it.each([
    [409, "ERR_LAST_ROLE_MANAGER", en.permissionAccess.errors.lastManager],
    [403, "ERR_PERMISSION_GRANT_FORBIDDEN", en.permissionAccess.errors.grantForbidden],
    [403, "ERR_CANNOT_EDIT_OWN_OVERRIDES", en.permissionAccess.errors.ownForbidden],
    [403, "ERR_OVERRIDE_TARGET_FORBIDDEN", en.permissionAccess.errors.targetForbidden],
    [400, "ERR_UNKNOWN_PERMISSION", en.permissionAccess.errors.unknownPermission],
    [500, "INTERNAL", en.permissionAccess.errors.saveFailed],
  ])("retains draft on %s %s with friendly copy", async (status, code, message) => {
    save.mockRejectedValue({ status, code }); mount(); await choose("Allow");
    fireEvent.click(screen.getByRole("button", { name: "Review changes" }));
    fireEvent.click(screen.getByRole("button", { name: "Save custom access" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(message));
    expect(screen.getByRole("dialog", { name: "Review changes" }).textContent).not.toContain(code);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("combobox", { name: "Custom access for Work orders: create" }).textContent).toContain("Allow");
  });
  it("clears with [] and guards closing and browser unload while dirty", async () => {
    vi.mocked(api.useUserOverrides).mockReturnValue(query({ ...server, overrides: [{ permissionKey: "work_orders.create", effect: "allow", reason: null, updatedAt: "now", updatedBy: null }] }) as unknown as ReturnType<typeof api.useUserOverrides>);
    const view = mount(); await choose("Inherit");
    const event = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(event); expect(event.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Close" })); expect(view.onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("Discard your unsaved");
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    fireEvent.click(screen.getByRole("button", { name: "Review changes" }));
    expect(screen.getByText("Work orders: create: return to role access").textContent).toContain("return to role access");
    save.mockResolvedValue(server); fireEvent.click(screen.getByRole("button", { name: "Save custom access" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith([]));
  });
  it("explicit discard closes and clean close needs no guard", async () => {
    const view = mount(); fireEvent.click(screen.getByRole("button", { name: "Close" })); expect(view.onOpenChange).toHaveBeenCalledWith(false);
    view.onOpenChange.mockClear(); await choose("Deny"); fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" })); expect(view.onOpenChange).toHaveBeenCalledWith(false);
  });
});
