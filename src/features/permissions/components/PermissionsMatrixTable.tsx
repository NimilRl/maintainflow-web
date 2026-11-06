/**
 * @file PermissionsMatrixTable.tsx
 * @description Desktop grid table displaying permissions matrix.
 * Rows = permissions grouped by collapsible module headers.
 * Columns = roles (system roles first, read-only with lock icon).
 * Features sticky top header, sticky left column, per-column totals footer, and WCAG AA aria-labels.
 */

"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Lock, ChevronDown, ChevronRight, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import type { GroupedPermissionModule, PermissionCatalogueItem } from "../types";
import { isRoleEditable, countGranted } from "../permissionsRules";

export interface PermissionsMatrixTableProps {
  roles: RoleResponseDto[];
  modules: GroupedPermissionModule[];
  catalogue: PermissionCatalogueItem[];
  hasPermission: (role: RoleResponseDto, permissionKey: string) => boolean;
  getRoleKeys: (role: RoleResponseDto) => string[];
  togglePermission: (role: RoleResponseDto, permissionKey: string) => void;
  toggleModuleForRole: (
    role: RoleResponseDto,
    moduleKeys: string[],
    grantAll: boolean
  ) => void;
  /** Present only when the user may create roles; adds "Duplicate & edit" to system columns. */
  onDuplicate?: (role: RoleResponseDto) => void;
  /** Column to scroll into view and briefly highlight (a freshly created role). */
  highlightRoleId?: string | null;
}

export function PermissionsMatrixTable({
  roles,
  modules,
  catalogue,
  hasPermission,
  getRoleKeys,
  togglePermission,
  toggleModuleForRole,
  onDuplicate,
  highlightRoleId,
}: PermissionsMatrixTableProps) {
  const t = useTranslations("permissionAccess");
  useEffect(() => {
    if (!highlightRoleId) return;
    document
      .getElementById(`role-col-${highlightRoleId}`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [highlightRoleId, roles]);
  // Collapsed modules state (expanded by default)
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});

  const toggleModuleCollapse = (moduleName: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleName]: !prev[moduleName],
    }));
  };

  const totalPermissionsCount = catalogue.length;

  return (
    <div className="relative border border-border rounded-lg overflow-auto max-h-[72vh] scroll-thin bg-card text-card-foreground shadow-xs">
      <table className="w-full text-left text-sm border-separate border-spacing-0">
        {/* Sticky Table Header */}
        <thead className="sticky top-0 z-20 bg-muted/95 backdrop-blur-xs text-xs font-medium text-muted-foreground border-b border-border shadow-xs">
          <tr>
            {/* Sticky Top-Left Intersection Cell */}
            <th
              scope="col"
              className="sticky left-0 z-30 bg-muted/95 backdrop-blur-xs p-3.5 min-w-[280px] max-w-[340px] border-b border-r border-border font-semibold text-foreground"
            >
              <div className="flex items-center justify-between">
                <span>Permission ({totalPermissionsCount})</span>
              </div>
            </th>

            {/* Role Column Headers */}
            {roles.map((role) => {
              const editable = isRoleEditable(role);
              return (
                <th
                  key={role.id}
                  id={`role-col-${role.id}`}
                  scope="col"
                  className={`p-3 text-center min-w-[130px] border-b border-r border-border last:border-r-0 align-top ${
                    role.id === highlightRoleId ? "bg-primary/15 ring-2 ring-inset ring-primary transition-colors" : ""
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-1 font-semibold text-foreground text-xs text-center">
                      <span className="truncate max-w-[110px]" title={role.name}>
                        {role.name}
                      </span>
                    </div>

                    {!editable ? (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground border border-border cursor-help">
                              <Lock className="size-2.5" />
                              <span>System</span>
                            </span>
                          }
                        />
                        <TooltipContent side="top">
                          <span>{t("systemRoleHint")}</span>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Badge variant="outline" className="text-[10px] h-4 font-normal">
                        Custom
                      </Badge>
                    )}
                    {!editable && onDuplicate && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-1 h-auto min-h-8 gap-1 whitespace-normal px-2 py-1 text-[11px]"
                        aria-label={t("duplicateAria", { role: role.name })}
                        onClick={() => onDuplicate(role)}
                      >
                        <Copy className="size-3 shrink-0" aria-hidden="true" />
                        {t("duplicateAndEdit")}
                      </Button>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        {/* Table Body: Modules and Permission Rows */}
        <tbody className="divide-y divide-border">
          {modules.length === 0 ? (
            <tr>
              <td
                colSpan={roles.length + 1}
                className="p-8 text-center text-sm text-muted-foreground"
              >
                No matching permissions found.
              </td>
            </tr>
          ) : (
            modules.map((mod) => {
              const isCollapsed = Boolean(collapsedModules[mod.module]);
              const moduleKeys = mod.permissions.map((p) => p.key);

              return (
                <React.Fragment key={mod.module}>
                  {/* Collapsible Module Section Header */}
                  <tr className="bg-muted/40 hover:bg-muted/60 transition-colors font-medium">
                    <td
                      className="sticky left-0 z-10 bg-muted/80 backdrop-blur-xs p-2.5 px-3.5 border-r border-border"
                    >
                      <button
                        type="button"
                        onClick={() => toggleModuleCollapse(mod.module)}
                        className="flex items-center gap-2 w-full text-left font-semibold text-xs text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring rounded-sm py-1"
                        aria-expanded={!isCollapsed}
                        aria-label={`Toggle ${mod.title} section`}
                      >
                        {isCollapsed ? (
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <span>{mod.title}</span>
                        <span className="text-[11px] font-normal text-muted-foreground">
                          ({mod.permissions.length})
                        </span>
                      </button>
                    </td>

                    {/* Module Column Stats / Batch Toggle for Editable Roles */}
                    {roles.map((role) => {
                      const grantedInModule = countGranted(getRoleKeys(role), moduleKeys);
                      const editable = isRoleEditable(role);
                      const allGranted = grantedInModule === moduleKeys.length;

                      return (
                        <td
                          key={role.id}
                          className="p-2 text-center text-xs text-muted-foreground border-r border-border last:border-r-0"
                        >
                          {editable ? (
                            <button
                              type="button"
                              onClick={() =>
                                toggleModuleForRole(role, moduleKeys, !allGranted)
                              }
                              className="text-[11px] px-2 py-0.5 rounded hover:bg-accent hover:text-accent-foreground transition-colors font-mono"
                              title={
                                allGranted
                                  ? `Revoke all ${mod.title} from ${role.name}`
                                  : `Grant all ${mod.title} to ${role.name}`
                              }
                              aria-label={`${allGranted ? "Revoke" : "Grant"} all ${mod.title} permissions for ${role.name}`}
                            >
                              {grantedInModule} of {moduleKeys.length}
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono text-muted-foreground/80">
                              {grantedInModule} of {moduleKeys.length}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Permission Rows under this Module */}
                  {!isCollapsed &&
                    mod.permissions.map((perm) => (
                      <tr
                        key={perm.key}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        {/* Sticky Left Column: Permission Key & Description */}
                        <td className="sticky left-0 z-10 bg-card p-3 px-3.5 border-r border-border max-w-[340px]">
                          <div className="flex flex-col">
                            <span className="font-mono text-xs font-medium text-foreground">
                              {perm.key}
                            </span>
                            {perm.description ? (
                              <span className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                                {perm.description}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Role Checkbox Cells */}
                        {roles.map((role) => {
                          const checked = hasPermission(role, perm.key);
                          const editable = isRoleEditable(role);

                          return (
                            <td
                              key={role.id}
                              className="p-3 text-center border-r border-border last:border-r-0 align-middle"
                            >
                              <div className="flex items-center justify-center">
                                <Checkbox
                                  checked={checked}
                                  disabled={!editable}
                                  onCheckedChange={() =>
                                    togglePermission(role, perm.key)
                                  }
                                  aria-label={`Grant ${perm.key} to ${role.name}`}
                                  className={
                                    !editable
                                      ? "cursor-not-allowed opacity-60"
                                      : "cursor-pointer"
                                  }
                                />
                                <span className="sr-only">
                                  {checked ? "Granted" : "Not granted"}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </React.Fragment>
              );
            })
          )}
        </tbody>

        {/* Sticky Table Footer: Total Granted per Role */}
        <tfoot className="sticky bottom-0 z-20 bg-muted/95 backdrop-blur-xs font-semibold text-xs border-t-2 border-border shadow-xs">
          <tr>
            <td className="sticky left-0 z-30 bg-muted/95 backdrop-blur-xs p-3 px-3.5 border-r border-border text-foreground">
              Total granted
            </td>
            {roles.map((role) => {
              const totalGranted = countGranted(
                getRoleKeys(role),
                catalogue.map((p) => p.key)
              );
              return (
                <td
                  key={role.id}
                  className="p-3 text-center border-r border-border last:border-r-0 font-mono text-xs text-foreground"
                >
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Check className="size-3 text-primary shrink-0" />
                    <span>
                      {totalGranted} of {totalPermissionsCount}
                    </span>
                  </span>
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
