"use client";

import React, { Suspense, useState } from "react";
import { ShieldCheck, Plus, Pencil, Trash2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import type { RoleResponseDto } from "@/lib/api/generated/model";

/* ─── Schema ──────────────────────────────────────────────── */

const roleSchema = z.object({
  name: z.string().min(1, "Name required").max(100, "Max 100 characters"),
  description: z.string().max(500).optional(),
});

type RoleFormValues = z.infer<typeof roleSchema>;

/* ─── Role dialog ─────────────────────────────────────────── */

interface RoleDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  role: RoleResponseDto | null;
  onSubmit: (values: RoleFormValues) => Promise<void>;
  isSubmitting: boolean;
}

function RoleDialog({ open, onOpenChange, role, onSubmit, isSubmitting }: RoleDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: role?.name ?? "", description: "" },
    values: role ? { name: role.name, description: "" } : undefined,
  });

  async function handleSave(values: RoleFormValues) {
    await onSubmit(values);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{role ? "Edit role" : "New role"}</DialogTitle>
          <DialogDescription>
            {role ? "Update the custom role name." : "Create a custom role for this organisation."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Name <span className="text-danger">*</span></label>
            <Input
              {...register("name")}
              placeholder="e.g. Field Supervisor"
              className="h-9 text-sm"
              disabled={isSubmitting}
              maxLength={100}
            />
            {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Description</label>
            <Textarea
              {...register("description")}
              placeholder="What this role can do…"
              className="text-sm min-h-[60px] resize-none"
              disabled={isSubmitting}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : role ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function RolesContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const { roles, isLoading, isError, error, refetch, createRole, isCreating, updateRole, isUpdating, deleteRole } =
    useRoles();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleResponseDto | null>(null);

  const handleOpenCreate = () => {
    setEditingRole(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (role: RoleResponseDto) => {
    setEditingRole(role);
    setDialogOpen(true);
  };

  const handleSubmit = async (values: RoleFormValues) => {
    if (editingRole) {
      await updateRole(editingRole.id, { name: values.name });
    } else {
      await createRole({ name: values.name, description: values.description || undefined });
    }
    setDialogOpen(false);
  };

  const handleDelete = async (role: RoleResponseDto) => {
    if (!confirm(`Delete role "${role.name}"? This cannot be undone.`)) return;
    await deleteRole(role.id);
  };

  const systemRoles = roles.filter((r) => r.isSystemRole);
  const customRoles = roles.filter((r) => !r.isSystemRole);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Role management</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            System roles are read-only. Custom roles can be created and edited.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            New role
          </Button>
        )}
      </div>

      {isError ? (
        <ErrorState
          title="Failed to load roles"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full rounded-lg" />)}
        </div>
      ) : roles.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No roles defined"
          description="Create custom roles for your organisation."
          actionLabel={canManage ? "New role" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : (
        <div className="space-y-4">
          {systemRoles.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">System roles</h2>
              </div>
              <div className="divide-y divide-border/60 rounded-lg border border-border bg-card overflow-hidden">
                {systemRoles.map((role) => (
                  <div key={role.id} className="flex items-center gap-3 px-4 py-2.5">
                    <ShieldCheck className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{role.name}</p>
                        <Badge variant="secondary" className="text-[10px] h-4">System</Badge>
                      </div>
                      {role.rolePermissions.length > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {role.rolePermissions.length} permission{role.rolePermissions.length !== 1 ? "s" : ""}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {customRoles.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Custom roles</h2>
              </div>
              <div className="divide-y divide-border/60 rounded-lg border border-border bg-card overflow-hidden">
                {customRoles.map((role) => (
                  <div key={role.id} className="flex items-center gap-3 px-4 py-2.5">
                    <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{role.name}</p>
                      {role.rolePermissions.length > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {role.rolePermissions.length} permission{role.rolePermissions.length !== 1 ? "s" : ""}
                        </p>
                      )}
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handleOpenEdit(role)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-danger hover:text-danger"
                          onClick={() => handleDelete(role)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <RoleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        role={editingRole}
        onSubmit={handleSubmit}
        isSubmitting={isCreating || isUpdating}
      />
    </div>
  );
}

export default function RolesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-2 max-w-3xl mx-auto">
          <Skeleton className="h-8 w-40" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full rounded-lg" />)}
        </div>
      }
    >
      <RolesContent />
    </Suspense>
  );
}
