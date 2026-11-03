/**
 * @file permissionsPeopleRules.ts
 * @description Pure helper functions and business rules for the People Access tab.
 * Implements change detection, friendly error mapping, role ordering,
 * and safety guardrails (self-lockout prevention on active facility, suspended user restrictions).
 * Strictly typed, zero 'any'.
 */

export interface MinimalSiteAccessItem {
  userId?: string;
  siteId: string;
  roleId: string;
  site?: { id?: string; name?: string };
  role?: { id?: string; name?: string; isSystemRole?: boolean };
}

export interface SiteLookupItem {
  id: string;
  name: string;
}

export interface RoleLookupItem {
  id: string;
  name: string;
  isSystemRole?: boolean;
}

export interface SiteGrantChange {
  siteId: string;
  roleId: string;
  siteName: string;
  roleName: string;
  oldRoleName?: string;
  type: "grant" | "update";
}

export interface SiteRevokeChange {
  siteId: string;
  siteName: string;
  oldRoleName?: string;
  type: "revoke";
}

export type SiteAccessChange = SiteGrantChange | SiteRevokeChange;

export interface AccessChangesResult {
  grants: SiteGrantChange[];
  revokes: SiteRevokeChange[];
  changes: SiteAccessChange[];
  hasChanges: boolean;
}

/**
 * Computes the diff between a user's current site access and the staged desired roles.
 * Returns atomic grants (new access or role updates) and revokes ("No access").
 */
export function buildAccessChanges(
  currentSiteAccess: readonly MinimalSiteAccessItem[] | undefined | null,
  desiredBySite: Record<string, string | "none" | null | undefined>,
  sitesLookup?: readonly SiteLookupItem[] | Record<string, string>,
  rolesLookup?: readonly RoleLookupItem[] | Record<string, string>
): AccessChangesResult {
  const currentAccessMap = new Map<string, MinimalSiteAccessItem>();
  if (currentSiteAccess) {
    for (const item of currentSiteAccess) {
      if (item && item.siteId) {
        currentAccessMap.set(item.siteId, item);
      }
    }
  }

  // Helper to resolve site name
  const getSiteName = (siteId: string): string => {
    if (Array.isArray(sitesLookup)) {
      const match = sitesLookup.find((s) => s.id === siteId);
      if (match?.name) return match.name;
    } else if (sitesLookup && typeof sitesLookup === "object") {
      const name = (sitesLookup as Record<string, string>)[siteId];
      if (name) return name;
    }
    const current = currentAccessMap.get(siteId);
    if (current?.site?.name) return current.site.name;
    return `Site ${siteId.slice(0, 8)}`;
  };

  // Helper to resolve role name
  const getRoleName = (roleId?: string): string => {
    if (!roleId || roleId === "none") return "No access";
    if (Array.isArray(rolesLookup)) {
      const match = rolesLookup.find((r) => r.id === roleId);
      if (match?.name) return match.name;
    } else if (rolesLookup && typeof rolesLookup === "object") {
      const name = (rolesLookup as Record<string, string>)[roleId];
      if (name) return name;
    }
    // Check if any current access record has this role name
    for (const item of currentAccessMap.values()) {
      if (item.roleId === roleId && item.role?.name) return item.role.name;
    }
    return `Role ${roleId.slice(0, 8)}`;
  };

  const grants: SiteGrantChange[] = [];
  const revokes: SiteRevokeChange[] = [];

  for (const [siteId, rawDesired] of Object.entries(desiredBySite)) {
    const desired = rawDesired?.trim() || "";
    const isNone = !desired || desired === "none";
    const current = currentAccessMap.get(siteId);
    const currentRoleId = current?.roleId || current?.role?.id || "";
    const siteName = getSiteName(siteId);
    const oldRoleName = currentRoleId ? (current?.role?.name || getRoleName(currentRoleId)) : undefined;

    if (isNone) {
      if (currentRoleId) {
        // Was granted, now revoked
        revokes.push({
          siteId,
          siteName,
          oldRoleName,
          type: "revoke",
        });
      }
    } else {
      // User desired a specific role
      if (!currentRoleId) {
        // Brand new grant
        grants.push({
          siteId,
          roleId: desired,
          siteName,
          roleName: getRoleName(desired),
          type: "grant",
        });
      } else if (currentRoleId !== desired) {
        // Role changed (update/upsert)
        grants.push({
          siteId,
          roleId: desired,
          siteName,
          roleName: getRoleName(desired),
          oldRoleName,
          type: "update",
        });
      }
    }
  }

  const changes: SiteAccessChange[] = [...grants, ...revokes];

  return {
    grants,
    revokes,
    changes,
    hasChanges: changes.length > 0,
  };
}

/**
 * Maps raw backend errors or HTTP codes to user-friendly explanation strings.
 * Adheres strictly to backend contracts:
 * - ERR_LAST_ROLE_MANAGER (409) -> "The organisation must keep at least one active user who can manage roles"
 * - ERR_ROLE_ASSIGN_FORBIDDEN (403) -> "You can't assign a role that has permissions you don't have"
 */
export function mapAccessError(errorOrCode: unknown): string {
  if (!errorOrCode) {
    return "Failed to update site access. Please try again.";
  }

  let codeStr = "";
  let messageStr = "";
  let statusNum = 0;

  if (typeof errorOrCode === "string") {
    codeStr = errorOrCode;
    messageStr = errorOrCode;
  } else if (typeof errorOrCode === "object" && errorOrCode !== null) {
    const errObj = errorOrCode as Record<string, unknown>;
    const response = errObj.response as Record<string, unknown> | undefined;
    const data = (response?.data ?? errObj.data) as Record<string, unknown> | undefined;

    codeStr = String(data?.code ?? errObj.code ?? "");
    messageStr = String(data?.message ?? errObj.message ?? "");
    statusNum = Number(response?.status ?? errObj.status ?? 0);
  }

  const combined = `${codeStr} ${messageStr}`.toUpperCase();

  if (
    combined.includes("ERR_LAST_ROLE_MANAGER") ||
    (statusNum === 409 && combined.includes("LAST ROLE MANAGER"))
  ) {
    return "The organisation must keep at least one active user who can manage roles";
  }

  if (
    combined.includes("ERR_ROLE_ASSIGN_FORBIDDEN") ||
    combined.includes("PERMISSIONS YOU DON'T HAVE")
  ) {
    return "You can't assign a role that has permissions you don't have";
  }

  if (combined.includes("ERR_PERMISSION_GRANT_FORBIDDEN")) {
    return "You can't grant permissions that you don't hold yourself";
  }

  if (combined.includes("ERR_CANNOT_EDIT_OWN_ROLE")) {
    return "You can't edit or delete a role that is assigned to you";
  }

  if (combined.includes("ERR_SYSTEM_ROLE_IMMUTABLE")) {
    return "System roles can't be changed";
  }

  if (statusNum === 403) {
    return "You don't have permission to do this";
  }

  if (statusNum === 404) {
    return "The requested user or facility could not be found.";
  }

  if (messageStr && !messageStr.startsWith("[object") && messageStr !== "undefined") {
    return messageStr;
  }

  return "Failed to update site access. Please try again.";
}

export interface AccessRowEditRule {
  allowed: boolean;
  reason?: string;
  canRevoke: boolean;
  revokeReason?: string;
}

/**
 * Checks safety rules for editing a user's site access row:
 * 1. Suspended users cannot be edited.
 * 2. Self-lockout prevention: Users can NEVER revoke their own access to the ACTIVE facility.
 */
export function canEditOwnRow(
  currentUserId: string | undefined | null,
  targetUserId: string,
  siteId: string,
  activeSiteId: string | null | undefined,
  targetStatus: string | undefined | null,
  action?: "edit" | "revoke" | string
): AccessRowEditRule {
  const isSuspended = (targetStatus || "").toLowerCase().trim() === "suspended";
  if (isSuspended) {
    return {
      allowed: false,
      reason: "Suspended users cannot be modified. Reactivate the user first.",
      canRevoke: false,
      revokeReason: "Suspended users cannot be modified.",
    };
  }

  const isSelf = Boolean(currentUserId && targetUserId && currentUserId === targetUserId);
  if (isSelf && action === "overrides") {
    return { allowed: false, reason: "You cannot change your own custom access.", canRevoke: false };
  }
  const isActiveSite = Boolean(siteId && activeSiteId && siteId === activeSiteId);

  if (isSelf && isActiveSite) {
    if (action === "revoke") {
      return {
        allowed: false,
        reason: "You cannot revoke your own access to the active facility.",
        canRevoke: false,
        revokeReason: "You cannot revoke your own access to the active facility.",
      };
    }
    return {
      allowed: true,
      canRevoke: false,
      revokeReason: "You cannot revoke your own access to the active facility.",
    };
  }

  return {
    allowed: true,
    canRevoke: true,
  };
}

/**
 * Sorts roles placing system roles first (e.g. Owner, Admin, Technician, Viewer),
 * then custom roles alphabetically by name.
 */
export function sortRolesSystemFirst<T extends { isSystemRole?: boolean; name: string }>(
  roles: readonly T[]
): T[] {
  return [...roles].sort((a, b) => {
    const aSys = Boolean(a.isSystemRole);
    const bSys = Boolean(b.isSystemRole);
    if (aSys && !bSys) return -1;
    if (!aSys && bSys) return 1;
    return a.name.localeCompare(b.name);
  });
}
