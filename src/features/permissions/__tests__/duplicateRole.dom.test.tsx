// @vitest-environment jsdom
/** Duplicate-system-role flow: payload builder, default name, and role-gated button. */
import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import { buildDuplicatePayload, defaultDuplicateName, extractCreatedRoleId } from "../permissionsRules";
import { PermissionsMatrixTable } from "../components/PermissionsMatrixTable";
import { DuplicateRoleDialog } from "../components/DuplicateRoleDialog";
import en from "@/i18n/messages/en.json";

const perm = (key: string) => ({ roleId: "r", permissionId: key, permission: { id: key, key, description: "" } });
const viewer = { id: "v", name: "Viewer", isSystemRole: true, rolePermissions: [perm("b.read"), perm("a.read")] } as unknown as RoleResponseDto;
const custom = { id: "c", name: "Mine", isSystemRole: false, rolePermissions: [] } as unknown as RoleResponseDto;
const wrap = (ui: React.ReactElement) => render(<NextIntlClientProvider locale="en" messages={en} timeZone="UTC">{ui}</NextIntlClientProvider>);
afterEach(cleanup);

describe("duplicate payload", () => {
  it("copies sorted keys and trims the name", () => {
    expect(buildDuplicatePayload(viewer, "  My Viewer  ")).toEqual({ name: "My Viewer", permissionKeys: ["a.read", "b.read"] });
  });
  it("rejects an empty name", () => {
    expect(buildDuplicatePayload(viewer, "   ")).toBeNull();
  });
  it("defaults the name to '<role> (copy)'", () => {
    expect(defaultDuplicateName(viewer)).toBe("Viewer (copy)");
  });
  it("finds the created id in any envelope", () => {
    expect(extractCreatedRoleId({ data: { id: "x" } })).toBe("x");
    expect(extractCreatedRoleId({ id: "y" })).toBe("y");
    expect(extractCreatedRoleId(undefined)).toBeUndefined();
  });
});

describe("matrix button", () => {
  const props = { roles: [viewer, custom], modules: [], catalogue: [], hasPermission: () => false, getRoleKeys: () => [], togglePermission: vi.fn(), toggleModuleForRole: vi.fn() };
  it("is hidden without a duplicate handler (no roles.manage)", () => {
    wrap(<PermissionsMatrixTable {...props} />);
    expect(screen.queryByText("Duplicate & edit")).toBeNull();
  });
  it("shows on system columns only and fires the handler", () => {
    const onDuplicate = vi.fn();
    wrap(<PermissionsMatrixTable {...props} onDuplicate={onDuplicate} />);
    const buttons = screen.getAllByText("Duplicate & edit");
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(onDuplicate).toHaveBeenCalledWith(viewer);
  });
});

describe("dialog", () => {
  it("prefills the name, creates, and closes", async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined); const onClose = vi.fn();
    wrap(<DuplicateRoleDialog role={viewer} onClose={onClose} onCreate={onCreate} />);
    const input = screen.getByLabelText("New role name") as HTMLInputElement;
    expect(input.value).toBe("Viewer (copy)");
    fireEvent.click(screen.getByRole("button", { name: "Create copy" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onCreate).toHaveBeenCalledWith({ name: "Viewer (copy)", permissionKeys: ["a.read", "b.read"] });
  });
  it("keeps the dialog open and shows the server message on error", async () => {
    const onClose = vi.fn();
    wrap(<DuplicateRoleDialog role={viewer} onClose={onClose} onCreate={vi.fn().mockRejectedValue(new Error("Role name already exists"))} />);
    fireEvent.click(screen.getByRole("button", { name: "Create copy" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Role name already exists");
    expect(onClose).not.toHaveBeenCalled();
  });
});
