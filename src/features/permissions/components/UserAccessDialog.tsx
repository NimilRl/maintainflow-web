/**
 * @file UserAccessDialog.tsx
 * @description Dialog allowing owners/admins to view and configure site/facility roles for a teammate.
 * Displays all tenant sites, stages role modifications locally, prevents self-lockout on active facility,
 * disables edits for suspended users, and triggers a confirmation review before applying.
 * Adheres strictly to rules.md: 44px min targets, accessible tokens, sentence case, zero 'any'.
 */

"use client";

import React, { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ShieldAlert,
  AlertTriangle,
  Building2,
  Check,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
} from "@/components/ui/select";
import { UserAvatar } from "@/features/users/components/UserAvatar";
import {
  buildAccessChanges,
  mapAccessError,
  canEditOwnRow,
  sortRolesSystemFirst,
  type RoleLookupItem,
  type SiteLookupItem,
} from "../permissionsPeopleRules";
import { UserAccessReviewDialog } from "./UserAccessReviewDialog";
import {
  usersControllerGrantSiteAccess,
  usersControllerRevokeSiteAccess,
  getUsersControllerFindAllQueryKey,
} from "@/lib/api/generated/users/users";
import type { User } from "@/features/users/types";

function computeInitialStagedRoles(
  user: User,
  sites: readonly SiteLookupItem[]
): Record<string, string> {
  const initial: Record<string, string> = {};
  const existingMap = new Map<string, string>();

  if (user.siteAccess) {
    for (const item of user.siteAccess) {
      if (item.siteId) {
        const rId = item.roleId || item.role?.id || "";
        if (rId) existingMap.set(item.siteId, rId);
      }
    }
  }

  for (const site of sites) {
    initial[site.id] = existingMap.get(site.id) || "none";
  }

  return initial;
}

interface UserAccessFormProps {
  user: User;
  currentUserId: string | null | undefined;
  activeSiteId: string | null | undefined;
  sites: readonly SiteLookupItem[];
  roles: readonly RoleLookupItem[];
  onCancel: () => void;
  onSuccess?: () => void;
}

function UserAccessForm({
  user,
  currentUserId,
  activeSiteId,
  sites,
  roles,
  onCancel,
  onSuccess,
}: UserAccessFormProps) {
  const queryClient = useQueryClient();

  // Local staged roles initialized once per mount (reset by key on parent)
  const [stagedRoles, setStagedRoles] = useState<Record<string, string>>(() =>
    computeInitialStagedRoles(user, sites)
  );
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const fullName = useMemo(() => {
    return `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email;
  }, [user]);

  const isSuspended = useMemo(() => {
    return (user.status || "").toLowerCase().trim() === "suspended";
  }, [user]);

  const isSelf = useMemo(() => {
    return Boolean(currentUserId && user.id && currentUserId === user.id);
  }, [currentUserId, user]);

  const sortedRoles = useMemo(() => {
    return sortRolesSystemFirst(roles);
  }, [roles]);

  const systemRoles = useMemo(() => {
    return sortedRoles.filter((r) => r.isSystemRole);
  }, [sortedRoles]);

  const customRoles = useMemo(() => {
    return sortedRoles.filter((r) => !r.isSystemRole);
  }, [sortedRoles]);

  // Diff between user's initial site access and staged changes
  const accessDiff = useMemo(() => {
    return buildAccessChanges(user.siteAccess, stagedRoles, sites, roles);
  }, [user, stagedRoles, sites, roles]);

  const handleRoleChange = (siteId: string, newRoleId: string) => {
    if (isSuspended) return;

    // Safety rule check: never allow revoking own access to active facility
    if (isSelf && siteId === activeSiteId && newRoleId === "none") {
      toast.error("You cannot revoke your own access to the active facility.");
      return;
    }

    setStagedRoles((prev) => ({
      ...prev,
      [siteId]: newRoleId,
    }));
  };

  const handleApplyChanges = async () => {
    setIsApplying(true);
    setApplyError(null);

    const { grants, revokes } = accessDiff;

    // Apply each change on its own so one failure does not hide what already succeeded.
    const failures: string[] = [];
    let succeeded = 0;

    const run = async (siteName: string, action: () => Promise<unknown>) => {
      try {
        await action();
        succeeded += 1;
      } catch (err: unknown) {
        failures.push(`${siteName}: ${mapAccessError(err)}`);
      }
    };

    for (const grant of grants) {
      await run(grant.siteName, () =>
        usersControllerGrantSiteAccess(user.id, {
          siteId: grant.siteId,
          roleId: grant.roleId,
        })
      );
    }
    for (const revoke of revokes) {
      await run(revoke.siteName, () => usersControllerRevokeSiteAccess(user.id, revoke.siteId));
    }

    // Always refresh: some changes may have been applied even when others failed.
    await queryClient.invalidateQueries({
      queryKey: getUsersControllerFindAllQueryKey(),
    });
    setIsApplying(false);

    if (failures.length === 0) {
      toast.success("Facility access updated successfully");
      setReviewOpen(false);
      onCancel();
      onSuccess?.();
      return;
    }

    const message =
      succeeded > 0
        ? `${succeeded} change(s) applied, ${failures.length} failed. ${failures.join(" ")}`
        : failures.join(" ");
    setApplyError(message);
    toast.error(message);
    setReviewOpen(false);
  };

  return (
    <>
      <DialogHeader className="p-6 pb-3 border-b border-border/80">
        <div className="flex items-center gap-3">
          <UserAvatar
            firstName={user.firstName}
            lastName={user.lastName}
            email={user.email}
            avatarUrl={user.avatarUrl}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <DialogTitle className="text-base font-semibold truncate">
                Access for {fullName}
              </DialogTitle>
              {isSelf && (
                <Badge variant="outline" className="text-[10px] bg-muted">
                  You
                </Badge>
              )}
              {isSuspended && (
                <Badge variant="destructive" className="text-[10px]">
                  Suspended
                </Badge>
              )}
            </div>
            <DialogDescription className="text-xs text-muted-foreground truncate">
              {user.email}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Warning banner: Changing own access */}
        {isSelf && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400"
          >
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">You are changing your own access.</span>
              <p className="mt-0.5 text-[11px] opacity-90">
                To prevent accidental self-lockout, your access to the currently active facility cannot be revoked.
              </p>
            </div>
          </div>
        )}

        {/* Warning banner: Suspended user */}
        {isSuspended && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive"
          >
            <ShieldAlert className="size-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Suspended teammate — viewing access only.</span>
              <p className="mt-0.5 text-[11px] opacity-90">
                This user is suspended and cannot be granted or revoked facility permissions. Reactivate this user first to make changes.
              </p>
            </div>
          </div>
        )}

        {/* Facilities table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium px-1">
            <span>Facilities ({sites.length})</span>
            <span>Assigned role</span>
          </div>

          {sites.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
              No facilities configured in this organisation.
            </div>
          ) : (
            <div className="divide-y divide-border/60 rounded-lg border border-border bg-card/60 overflow-hidden">
              {sites.map((site) => {
                const isActive = site.id === activeSiteId;
                const selectedRole = stagedRoles[site.id] || "none";
                const rowRule = canEditOwnRow(
                  currentUserId,
                  user.id,
                  site.id,
                  activeSiteId,
                  user.status
                );

                return (
                  <div
                    key={site.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Building2 className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="font-medium text-foreground truncate block">
                          {site.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] text-primary font-mono font-medium">
                            Active facility
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="sm:w-56 shrink-0">
                      <Select
                        value={selectedRole}
                        onValueChange={(val) => {
                          if (val !== null) handleRoleChange(site.id, val);
                        }}
                        disabled={!rowRule.allowed || isSuspended}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label={`Role at ${site.name}`}
                          className="h-8 w-full text-xs cursor-pointer justify-between"
                        >
                          <SelectValue placeholder="Select a role">
                            {(value: string | null) =>
                              !value || value === "none"
                                ? "No access"
                                : (roles.find((r) => r.id === value)?.name ?? "Unknown role")
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="end" className="min-w-[200px]">
                          {/* Option: No access */}
                          <SelectItem
                            value="none"
                            disabled={!rowRule.canRevoke}
                            className="text-xs text-muted-foreground cursor-pointer"
                          >
                            <span>No access</span>
                          </SelectItem>

                          {/* System Roles */}
                          {systemRoles.length > 0 && (
                            <SelectGroup>
                              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                                System roles
                              </div>
                              {systemRoles.map((role) => (
                                <SelectItem
                                  key={role.id}
                                  value={role.id}
                                  className="text-xs cursor-pointer"
                                >
                                  {role.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          )}

                          {/* Custom Roles */}
                          {customRoles.length > 0 && (
                            <SelectGroup>
                              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                                Custom roles
                              </div>
                              {customRoles.map((role) => (
                                <SelectItem
                                  key={role.id}
                                  value={role.id}
                                  className="text-xs cursor-pointer"
                                >
                                  {role.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          )}
                        </SelectContent>
                      </Select>
                      {!rowRule.canRevoke && (
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                          Cannot revoke active facility access
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <DialogFooter className="p-4 border-t border-border bg-muted/20 flex flex-row items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {accessDiff.hasChanges ? (
            <span className="text-foreground font-medium">
              {accessDiff.changes.length} pending change{accessDiff.changes.length === 1 ? "" : "s"}
            </span>
          ) : (
            "No unsaved changes"
          )}
        </span>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isApplying}
            onClick={onCancel}
            className="min-h-[44px] px-4 text-xs cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={!accessDiff.hasChanges || isSuspended || isApplying}
            onClick={() => setReviewOpen(true)}
            className="min-h-[44px] px-4 text-xs gap-1.5 cursor-pointer"
          >
            <Check className="size-4" />
            <span>Review changes ({accessDiff.changes.length})</span>
          </Button>
        </div>
      </DialogFooter>

      {/* Review Dialog */}
      <UserAccessReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        userName={fullName}
        changes={accessDiff.changes}
        onConfirm={handleApplyChanges}
        isApplying={isApplying}
        error={applyError}
      />
    </>
  );
}

export interface UserAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  currentUserId: string | null | undefined;
  activeSiteId: string | null | undefined;
  sites: readonly SiteLookupItem[];
  roles: readonly RoleLookupItem[];
  onSuccess?: () => void;
}

export function UserAccessDialog({
  open,
  onOpenChange,
  user,
  currentUserId,
  activeSiteId,
  sites,
  roles,
  onSuccess,
}: UserAccessDialogProps) {
  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <UserAccessForm
          key={`${user.id}-${open}`}
          user={user}
          currentUserId={currentUserId}
          activeSiteId={activeSiteId}
          sites={sites}
          roles={roles}
          onCancel={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  );
}

export default UserAccessDialog;
