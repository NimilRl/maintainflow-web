/**
 * @file targetOptions.ts
 * @description Pure helpers that turn users and roles into picker options for escalation rules, and ids
 * back into readable names. A saved rule can point at a user or role that is not in the loaded list
 * (deleted, suspended, or beyond the first page); that id is kept as an "Unavailable" option so editing
 * the rule never silently drops its target.
 */
import type { EntityOption } from "@/components/shared/EntityCombobox";

export interface UserLike {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export interface RoleLike {
  id: string;
  name: string;
  description?: string;
  isSystemRole?: boolean;
}

const shortId = (id: string) => id.slice(0, 8);

function userName(u: UserLike): string {
  const full = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();
  return full || u.email || shortId(u.id);
}

function withSelectedFallback(
  options: EntityOption[],
  selectedId: string | null | undefined,
  unavailableName: string
): EntityOption[] {
  const id = selectedId?.trim();
  if (!id || options.some((o) => o.id === id)) return options;
  return [{ id, name: unavailableName, subtitle: shortId(id) }, ...options];
}

export function buildUserOptions(
  users: readonly UserLike[],
  selectedId?: string | null
): EntityOption[] {
  const options = users.map((u) => ({
    id: u.id,
    name: userName(u),
    subtitle: u.email && userName(u) !== u.email ? u.email : undefined,
  }));
  return withSelectedFallback(options, selectedId, "Unavailable user");
}

export function buildRoleOptions(
  roles: readonly RoleLike[],
  selectedId?: string | null
): EntityOption[] {
  const options = roles.map((r) => ({
    id: r.id,
    name: r.name,
    subtitle: r.isSystemRole === undefined ? undefined : r.isSystemRole ? "System" : "Custom",
  }));
  return withSelectedFallback(options, selectedId, "Unavailable role");
}

/** Readable label for a target id; falls back to the short id while the list is loading. */
export function targetLabel(options: readonly EntityOption[], id: string | null | undefined): string {
  if (!id) return "";
  return options.find((o) => o.id === id)?.name ?? shortId(id);
}
