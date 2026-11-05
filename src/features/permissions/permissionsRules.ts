/**
 * @file permissionsRules.ts
 * @description Pure helper functions and business rules for the permissions matrix.
 * Handles module grouping, catalogue extraction, diffing, payload building,
 * editable role checks, and self-lockout warning detection.
 */

import type { RoleResponseDto } from "@/lib/api/generated/model";
import type {
  PermissionCatalogueItem,
  GroupedPermissionModule,
  PermissionDiff,
} from "./types";

/**
 * Humanizes module identifiers (e.g. "work_orders" -> "Work orders").
 */
export function humanizeModuleName(module: string): string {
  if (!module) return "";
  const overrides: Record<string, string> = {
    work_orders: "Work orders",
    preventive_maintenance: "Preventive maintenance",
    pm_plans: "PM plans",
    audit_log: "Audit log",
    purchase_orders: "Purchase orders",
    custom_fields: "Custom fields",
    escalation_rules: "Escalation rules",
  };

  const lower = module.toLowerCase();
  if (overrides[lower]) return overrides[lower];

  return module
    .split(/[-_]/)
    .filter(Boolean)
    .map((word, idx) => (idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
}

/**
 * Extracts the module name from a permission key (text before the first '.').
 */
export function getPermissionModule(key: string): string {
  if (!key) return "general";
  const dotIndex = key.indexOf(".");
  return dotIndex !== -1 ? key.slice(0, dotIndex) : key;
}

/**
 * Groups permissions or keys by module (text before the first '.').
 * Modules and permissions within each module are sorted alphabetically.
 */
export function groupPermissionsByModule(
  items: readonly (PermissionCatalogueItem | string)[]
): GroupedPermissionModule[] {
  const map = new Map<string, PermissionCatalogueItem[]>();

  for (const item of items) {
    const perm: PermissionCatalogueItem =
      typeof item === "string"
        ? {
            id: item,
            key: item,
            description: "",
            module: getPermissionModule(item),
          }
        : {
            ...item,
            module: item.module || getPermissionModule(item.key),
          };

    const modKey = perm.module;
    const existing = map.get(modKey);
    if (existing) {
      existing.push(perm);
    } else {
      map.set(modKey, [perm]);
    }
  }

  const result: GroupedPermissionModule[] = [];
  for (const [module, perms] of map.entries()) {
    result.push({
      module,
      title: humanizeModuleName(module),
      permissions: [...perms].sort((a, b) => a.key.localeCompare(b.key)),
    });
  }

  return result.sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Builds the unified permission catalogue from all roles' rolePermissions.
 * Sorted by key alphabetically.
 */
export function buildCatalogue(
  roles: readonly RoleResponseDto[]
): PermissionCatalogueItem[] {
  const map = new Map<string, PermissionCatalogueItem>();

  for (const role of roles) {
    if (!role.rolePermissions) continue;
    for (const rp of role.rolePermissions) {
      if (!rp?.permission?.key) continue;
      const perm = rp.permission;
      if (!map.has(perm.key)) {
        map.set(perm.key, {
          id: perm.id,
          key: perm.key,
          description: perm.description || "",
          module: getPermissionModule(perm.key),
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Computes granted and revoked keys between original and draft permissions.
 */
export function diffRolePermissions(
  original: readonly string[],
  draft: readonly string[]
): PermissionDiff {
  const originalSet = new Set(original);
  const draftSet = new Set(draft);

  const granted: string[] = [];
  const revoked: string[] = [];

  for (const key of draftSet) {
    if (!originalSet.has(key)) {
      granted.push(key);
    }
  }

  for (const key of originalSet) {
    if (!draftSet.has(key)) {
      revoked.push(key);
    }
  }

  return {
    granted: granted.sort(),
    revoked: revoked.sort(),
  };
}

/**
 * Builds the payload for PATCH /roles/{id}.
 * Returns permissionKeys sorted alphabetically.
 */
export function buildUpdatePayload(draft: readonly string[]): {
  permissionKeys: string[];
} {
  return {
    permissionKeys: Array.from(new Set(draft)).sort(),
  };
}

/**
 * Checks whether a role can be edited. System roles are strictly read-only.
 */
export function isRoleEditable(
  role: RoleResponseDto | { isSystemRole?: boolean } | null | undefined
): boolean {
  if (!role) return false;
  return !role.isSystemRole;
}

/**
 * Helper to extract granted permission keys from a role or string array.
 */
export function getRolePermissionKeys(
  roleOrKeys: RoleResponseDto | readonly string[] | Set<string>
): Set<string> {
  if (roleOrKeys instanceof Set) return roleOrKeys;
  if (Array.isArray(roleOrKeys)) return new Set(roleOrKeys);
  const keys = new Set<string>();
  if (roleOrKeys && "rolePermissions" in roleOrKeys && Array.isArray(roleOrKeys.rolePermissions)) {
    for (const rp of roleOrKeys.rolePermissions) {
      if (rp?.permission?.key) {
        keys.add(rp.permission.key);
      }
    }
  }
  return keys;
}

/**
 * Counts how many of the specified keys are granted in the role.
 */
export function countGranted(
  roleOrPermissions: RoleResponseDto | readonly string[] | Set<string>,
  keys: readonly string[]
): number {
  const grantedSet = getRolePermissionKeys(roleOrPermissions);
  let count = 0;
  for (const key of keys) {
    if (grantedSet.has(key)) count++;
  }
  return count;
}

/**
 * Checks if a draft for a custom role removes its own roles permissions,
 * which would cause the user to lose access to the permissions page.
 */
export function wouldLoseRolesAccess(
  originalKeys: readonly string[],
  draftKeys: readonly string[]
): boolean {
  const originalHadRoles = originalKeys.some((k) => k.startsWith("roles."));
  if (!originalHadRoles) return false;
  const draftHasRoles = draftKeys.some((k) => k.startsWith("roles."));
  return !draftHasRoles;
}

/** Same limit as the Roles page name field. */
export const ROLE_NAME_MAX_LENGTH = 100;

/** Prefilled name for a duplicated role, clamped to the name limit. */
export function defaultDuplicateName(role: Pick<RoleResponseDto, "name">): string {
  return `${role.name} (copy)`.slice(0, ROLE_NAME_MAX_LENGTH);
}

/** Create-role payload copying a role's current grants; null when the name is blank. */
export function buildDuplicatePayload(
  role: RoleResponseDto,
  name: string
): { name: string; permissionKeys: string[] } | null {
  const trimmed = name.trim().slice(0, ROLE_NAME_MAX_LENGTH);
  if (!trimmed) return null;
  return { name: trimmed, permissionKeys: Array.from(getRolePermissionKeys(role)).sort() };
}

/** Pulls the new role id out of whichever envelope the create call returns. */
export function extractCreatedRoleId(result: unknown): string | undefined {
  let cur: unknown = result;
  for (let i = 0; i < 3 && cur && typeof cur === "object"; i++) {
    const rec = cur as { id?: unknown; data?: unknown };
    if (typeof rec.id === "string") return rec.id;
    cur = rec.data;
  }
  return undefined;
}
