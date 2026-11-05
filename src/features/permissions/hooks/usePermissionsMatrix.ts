/**
 * @file usePermissionsMatrix.ts
 * @description State management and query orchestration for the Permissions Matrix.
 * Handles role ordering (system first), permission catalogue building,
 * local draft state per role, diff tracking, sequential saving, and unsaved changes warnings.
 */

"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { useAuthStore } from "@/stores/authStore";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import {
  buildCatalogue,
  groupPermissionsByModule,
  diffRolePermissions,
  buildUpdatePayload,
  isRoleEditable,
  wouldLoseRolesAccess,
} from "../permissionsRules";
import type {
  PermissionCatalogueItem,
  GroupedPermissionModule,
  PermissionDiff,
  RoleDrafts,
} from "../types";

export interface RoleDiffItem {
  role: RoleResponseDto;
  diff: PermissionDiff;
  wouldLoseAccess: boolean;
  draftKeys: string[];
}

export function usePermissionsMatrix() {
  const { roles, isLoading, isError, error, refetch, updateRole, isUpdating, createRole } = useRoles();
  const { user } = useAuthStore();

  const [drafts, setDrafts] = useState<RoleDrafts>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // System roles first, then custom roles sorted by name
  const sortedRoles = useMemo(() => {
    return [...roles].sort((a, b) => {
      if (a.isSystemRole && !b.isSystemRole) return -1;
      if (!a.isSystemRole && b.isSystemRole) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [roles]);

  // Unified catalogue across all roles
  const catalogue = useMemo<PermissionCatalogueItem[]>(() => {
    return buildCatalogue(sortedRoles);
  }, [sortedRoles]);

  // Grouped modules
  const allModules = useMemo<GroupedPermissionModule[]>(() => {
    return groupPermissionsByModule(catalogue);
  }, [catalogue]);

  // Filtered modules by search query
  const filteredModules = useMemo<GroupedPermissionModule[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allModules;

    const filtered: GroupedPermissionModule[] = [];
    for (const mod of allModules) {
      const matchingPerms = mod.permissions.filter(
        (p) =>
          p.key.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          mod.title.toLowerCase().includes(q)
      );
      if (matchingPerms.length > 0) {
        filtered.push({
          ...mod,
          permissions: matchingPerms,
        });
      }
    }
    return filtered;
  }, [allModules, searchQuery]);

  // Get active permission keys for a given role (draft if modified, otherwise original)
  const getRoleKeys = useCallback(
    (role: RoleResponseDto): string[] => {
      if (drafts[role.id]) {
        return drafts[role.id];
      }
      return (
        role.rolePermissions
          ?.map((rp) => rp?.permission?.key)
          .filter((k): k is string => Boolean(k)) ?? []
      );
    },
    [drafts]
  );

  // Check if a role has a given permission
  const hasPermission = useCallback(
    (role: RoleResponseDto, permissionKey: string): boolean => {
      const keys = getRoleKeys(role);
      return keys.includes(permissionKey);
    },
    [getRoleKeys]
  );

  // Toggle permission for a role
  const togglePermission = useCallback(
    (role: RoleResponseDto, permissionKey: string) => {
      if (!isRoleEditable(role)) return;

      const currentKeys = getRoleKeys(role);
      const originalKeys =
        role.rolePermissions
          ?.map((rp) => rp?.permission?.key)
          .filter((k): k is string => Boolean(k)) ?? [];

      let nextKeys: string[];
      if (currentKeys.includes(permissionKey)) {
        nextKeys = currentKeys.filter((k) => k !== permissionKey);
      } else {
        nextKeys = [...currentKeys, permissionKey];
      }

      // Check if nextKeys match originalKeys
      const origSorted = [...originalKeys].sort();
      const nextSorted = [...nextKeys].sort();
      const isUnchanged =
        origSorted.length === nextSorted.length &&
        origSorted.every((v, i) => v === nextSorted[i]);

      setDrafts((prev) => {
        const copy = { ...prev };
        if (isUnchanged) {
          delete copy[role.id];
        } else {
          copy[role.id] = nextKeys;
        }
        return copy;
      });
    },
    [getRoleKeys]
  );

  // Toggle all permissions in a module for a role
  const toggleModuleForRole = useCallback(
    (role: RoleResponseDto, moduleKeys: string[], grantAll: boolean) => {
      if (!isRoleEditable(role)) return;

      const currentKeys = new Set(getRoleKeys(role));
      const originalKeys =
        role.rolePermissions
          ?.map((rp) => rp?.permission?.key)
          .filter((k): k is string => Boolean(k)) ?? [];

      if (grantAll) {
        for (const k of moduleKeys) currentKeys.add(k);
      } else {
        for (const k of moduleKeys) currentKeys.delete(k);
      }

      const nextKeys = Array.from(currentKeys);
      const origSorted = [...originalKeys].sort();
      const nextSorted = [...nextKeys].sort();
      const isUnchanged =
        origSorted.length === nextSorted.length &&
        origSorted.every((v, i) => v === nextSorted[i]);

      setDrafts((prev) => {
        const copy = { ...prev };
        if (isUnchanged) {
          delete copy[role.id];
        } else {
          copy[role.id] = nextKeys;
        }
        return copy;
      });
    },
    [getRoleKeys]
  );

  // Calculate detailed diffs for all modified roles
  const roleDiffs = useMemo<RoleDiffItem[]>(() => {
    const items: RoleDiffItem[] = [];

    for (const [roleId, draftKeys] of Object.entries(drafts)) {
      const role = sortedRoles.find((r) => r.id === roleId);
      if (!role || !isRoleEditable(role)) continue;

      const originalKeys =
        role.rolePermissions
          ?.map((rp) => rp?.permission?.key)
          .filter((k): k is string => Boolean(k)) ?? [];

      const diff = diffRolePermissions(originalKeys, draftKeys);
      if (diff.granted.length === 0 && diff.revoked.length === 0) continue;

      // Check if this custom role matches the current user's role and would lose roles.* access
      const isCurrentUserRole = user?.role === role.name.toLowerCase();
      const wouldLoseAccess = isCurrentUserRole && wouldLoseRolesAccess(originalKeys, draftKeys);

      items.push({
        role,
        diff,
        wouldLoseAccess,
        draftKeys,
      });
    }

    return items;
  }, [drafts, sortedRoles, user?.role]);

  // Total unsaved changes count (total granted + total revoked across all roles)
  const totalUnsavedChanges = useMemo(() => {
    return roleDiffs.reduce(
      (sum, item) => sum + item.diff.granted.length + item.diff.revoked.length,
      0
    );
  }, [roleDiffs]);

  // Discard all changes
  const discardChanges = useCallback(() => {
    setDrafts({});
    setReviewDialogOpen(false);
  }, []);

  // Save changes sequentially
  const saveChanges = useCallback(async () => {
    if (roleDiffs.length === 0) return;
    setIsSaving(true);

    const succeededRoleIds: string[] = [];
    const failedRoleNames: string[] = [];

    for (const item of roleDiffs) {
      try {
        const payload = buildUpdatePayload(item.draftKeys);
        await updateRole(item.role.id, payload);
        succeededRoleIds.push(item.role.id);
      } catch {
        failedRoleNames.push(item.role.name);
      }
    }

    setIsSaving(false);

    // Prune succeeded roles from drafts
    setDrafts((prev) => {
      const copy = { ...prev };
      for (const id of succeededRoleIds) {
        delete copy[id];
      }
      return copy;
    });

    if (failedRoleNames.length === 0) {
      toast.success("Permissions updated successfully");
      setReviewDialogOpen(false);
    } else {
      toast.error(
        `Failed to update permissions for: ${failedRoleNames.join(", ")}. Unsaved changes retained.`
      );
    }
  }, [roleDiffs, updateRole]);

  // Warn on navigation or tab close if unsaved changes exist
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (totalUnsavedChanges > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [totalUnsavedChanges]);

  return {
    roles: sortedRoles,
    createRole,
    catalogue,
    modules: filteredModules,
    allModules,
    searchQuery,
    setSearchQuery,
    drafts,
    hasPermission,
    getRoleKeys,
    togglePermission,
    toggleModuleForRole,
    roleDiffs,
    totalUnsavedChanges,
    reviewDialogOpen,
    setReviewDialogOpen,
    discardChanges,
    saveChanges,
    isLoading,
    isSaving: isSaving || isUpdating,
    isError,
    error,
    refetch,
  };
}
