/**
 * @file PermissionsMobileView.tsx
 * @description Mobile (<768px) view for managing permissions per role.
 * Features a role selector dropdown, system role indicator, collapsible modules,
 * and vertical switches with 44px minimum touch targets.
 */

"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Lock, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import type { GroupedPermissionModule, PermissionCatalogueItem } from "../types";
import { isRoleEditable, countGranted } from "../permissionsRules";

export interface PermissionsMobileViewProps {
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
  onDuplicate?: (role: RoleResponseDto) => void;
  /** Role to select and briefly highlight (a freshly created role). */
  highlightRoleId?: string | null;
}

export function PermissionsMobileView({
  roles,
  modules,
  catalogue,
  hasPermission,
  getRoleKeys,
  togglePermission,
  toggleModuleForRole,
  onDuplicate,
  highlightRoleId,
}: PermissionsMobileViewProps) {
  const t = useTranslations("permissionAccess");
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    roles[0]?.id ?? ""
  );
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});

  // Adopt a newly highlighted role during render (avoids setState-in-effect).
  const [seenHighlight, setSeenHighlight] = useState<string | null>(null);
  if (highlightRoleId && highlightRoleId !== seenHighlight && roles.some((r) => r.id === highlightRoleId)) {
    setSeenHighlight(highlightRoleId);
    setSelectedRoleId(highlightRoleId);
  }
  useEffect(() => {
    if (highlightRoleId) document.getElementById("mobile-role-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [highlightRoleId]);

  const selectedRole = useMemo(() => {
    return roles.find((r) => r.id === selectedRoleId) ?? roles[0];
  }, [roles, selectedRoleId]);

  const toggleModuleCollapse = (moduleName: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleName]: !prev[moduleName],
    }));
  };

  if (!selectedRole) {
    return (
      <div className="md:hidden text-center text-muted-foreground p-6">
        No roles available.
      </div>
    );
  }

  const editable = isRoleEditable(selectedRole);
  const roleGrantedCount = countGranted(
    getRoleKeys(selectedRole),
    catalogue.map((p) => p.key)
  );

  return (
    <div className="md:hidden flex flex-col gap-4">
      {/* Role Picker Card */}
      <div
        id="mobile-role-card"
        className={`rounded-lg border bg-card p-4 space-y-3 shadow-xs transition-colors ${
          selectedRole.id === highlightRoleId ? "border-primary ring-2 ring-primary" : "border-border"
        }`}
      >
        <label
          htmlFor="mobile-role-select"
          className="text-xs font-semibold text-foreground uppercase tracking-wider block"
        >
          Select role to configure
        </label>

        <div className="flex items-center gap-2">
          <select
            id="mobile-role-select"
            value={selectedRole.id}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            className="flex-1 h-11 px-3 rounded-lg border border-input bg-background text-sm font-medium focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Select role to configure"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.isSystemRole ? "(System)" : "(Custom)"}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/60 text-xs">
          <div className="flex items-center gap-1.5">
            {!editable ? (
              <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium bg-muted text-muted-foreground border border-border text-[11px]">
                <Lock className="size-3" />
                <span>{t("systemRoleHint")}</span>
              </span>
            ) : (
              <Badge variant="outline" className="text-[11px] h-5 font-normal">
                Custom role (editable)
              </Badge>
            )}
          </div>
          <span className="font-mono text-muted-foreground font-medium">
            {roleGrantedCount} of {catalogue.length} granted
          </span>
        </div>
        {!editable && onDuplicate && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full gap-2"
            aria-label={t("duplicateAria", { role: selectedRole.name })}
            onClick={() => onDuplicate(selectedRole)}
          >
            <Copy className="size-4" aria-hidden="true" />
            {t("duplicateAndEdit")}
          </Button>
        )}
      </div>

      {/* Permissions List Grouped by Module */}
      <div className="space-y-3 pb-24">
        {modules.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6 text-center text-xs text-muted-foreground">
            No permissions matching search query.
          </div>
        ) : (
          modules.map((mod) => {
            const isCollapsed = Boolean(collapsedModules[mod.module]);
            const moduleKeys = mod.permissions.map((p) => p.key);
            const grantedInModule = countGranted(
              getRoleKeys(selectedRole),
              moduleKeys
            );
            const allGranted = grantedInModule === moduleKeys.length;

            return (
              <div
                key={mod.module}
                className="rounded-lg border border-border bg-card overflow-hidden shadow-xs"
              >
                {/* Module Section Header */}
                <div className="p-3 bg-muted/30 border-b border-border flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleModuleCollapse(mod.module)}
                    className="flex items-center gap-2 font-semibold text-sm text-foreground text-left flex-1 min-h-[44px] py-1"
                    aria-expanded={!isCollapsed}
                    aria-label={`Toggle ${mod.title} section`}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span>{mod.title}</span>
                    <span className="text-xs font-normal text-muted-foreground font-mono">
                      ({grantedInModule} of {moduleKeys.length})
                    </span>
                  </button>

                  {editable && (
                    <button
                      type="button"
                      onClick={() =>
                        toggleModuleForRole(selectedRole, moduleKeys, !allGranted)
                      }
                      className="min-h-[44px] px-3 py-1 rounded text-xs text-primary font-medium hover:bg-primary/10 transition-colors"
                      aria-label={`${allGranted ? "Revoke" : "Grant"} all ${mod.title} permissions for ${selectedRole.name}`}
                    >
                      {allGranted ? "Revoke all" : "Grant all"}
                    </button>
                  )}
                </div>

                {/* Permissions List */}
                {!isCollapsed && (
                  <div className="divide-y divide-border">
                    {mod.permissions.map((perm) => {
                      const checked = hasPermission(selectedRole, perm.key);

                      return (
                        <div
                          key={perm.key}
                          className="p-3 px-4 flex items-center justify-between gap-3 min-h-[44px]"
                        >
                          <div className="flex-1 pr-2">
                            <span className="font-mono text-xs font-medium text-foreground block">
                              {perm.key}
                            </span>
                            {perm.description ? (
                              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                                {perm.description}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-center min-h-[44px] min-w-[44px]">
                            <Switch
                              checked={checked}
                              disabled={!editable}
                              onCheckedChange={() =>
                                togglePermission(selectedRole, perm.key)
                              }
                              aria-label={`Grant ${perm.key} to ${selectedRole.name}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
