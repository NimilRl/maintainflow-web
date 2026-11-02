/**
 * @file types.ts
 * @description Type definitions for MaintainFlow permissions matrix feature.
 * Encapsulates catalogue items, grouped modules, diffs, and drafts.
 */

import type { RoleResponseDto } from "@/lib/api/generated/model";

export interface PermissionCatalogueItem {
  id: string;
  key: string;
  description: string;
  module: string;
}

export interface GroupedPermissionModule {
  module: string;
  title: string;
  permissions: PermissionCatalogueItem[];
}

export interface PermissionDiff {
  granted: string[];
  revoked: string[];
}

export type RoleDrafts = Record<string, string[]>;

export interface RolePermissionsMatrixState {
  roles: RoleResponseDto[];
  catalogue: PermissionCatalogueItem[];
  modules: GroupedPermissionModule[];
  drafts: RoleDrafts;
  searchQuery: string;
  isSaving: boolean;
}
