"use client";

import React, { Suspense, useState, useMemo } from "react";
import Link from "next/link";
import { ShieldCheck, Plus, Pencil, Trash2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { PageShell, PageHeader, Toolbar, EmptyState, DataTable, ColumnDef, ToolbarFilterConfig } from "@/components/shared";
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

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      if (typeFilter === "system" && !role.isSystemRole) return false;
      if (typeFilter === "custom" && role.isSystemRole) return false;
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        return (
          role.name.toLowerCase().includes(q) ||
          role.rolePermissions.some(
            (p) =>
              p.permission.key.toLowerCase().includes(q) ||
              p.permission.description.toLowerCase().includes(q)
          )
        );
      }
      return true;
    });
  }, [roles, typeFilter, searchQuery]);

  const filterConfigs: ToolbarFilterConfig[] = [
    {
      id: "type",
      label: "Type",
      value: typeFilter,
      onChange: setTypeFilter,
      options: [
        { label: "All types", value: "all" },
        { label: "System", value: "system" },
        { label: "Custom", value: "custom" },
      ],
    },
  ];

  const columns = useMemo<ColumnDef<RoleResponseDto>[]>(
    () => [
      {
        id: "name",
        header: "Role name",
        sortable: true,
        cell: (role) => (
          <div className="flex items-center gap-2">
            {role.isSystemRole ? (
              <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
            )}
            <span className="font-medium text-foreground">{role.name}</span>
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        cell: (role) => (
          <Badge
            variant={role.isSystemRole ? "secondary" : "outline"}
            className="text-[10px] h-4 font-normal"
          >
            {role.isSystemRole ? "System" : "Custom"}
          </Badge>
        ),
      },
      {
        id: "permissions",
        header: "Permissions",
        cell: (role) => (
          <span className="text-xs text-muted-foreground">
            {role.rolePermissions.length} permission{role.rolePermissions.length !== 1 ? "s" : ""}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <PageShell>
      <PageHeader
        title="Roles"
        subtitle="System roles are read-only. Custom roles can be created and edited."
        actions={
          <Link
            href="/permissions"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ShieldCheck className="h-4 w-4 mr-1.5" />
            Open permissions matrix
          </Link>
        }
        primaryAction={
          canManage
            ? {
                label: "New role",
                onClick: handleOpenCreate,
              }
            : undefined
        }
      />

      {/* Toolbar */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search roles by name or permission…"
        filters={filterConfigs}
        hasActiveFilters={Boolean(searchQuery || typeFilter !== "all")}
        onResetAll={() => {
          setSearchQuery("");
          setTypeFilter("all");
        }}
      />

      {isError ? (
        <ErrorState
          title="Failed to load roles"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : !isLoading && roles.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No roles defined"
          description="Create custom roles for your organisation."
          actionLabel={canManage ? "New role" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : !isLoading && filteredRoles.length === 0 ? (
        <EmptyState
          isFiltered
          title="No results"
          description="No roles match your search or filter criteria."
          actionLabel="Clear filters"
          onAction={() => {
            setSearchQuery("");
            setTypeFilter("all");
          }}
        />
      ) : (
        <DataTable
          data={filteredRoles}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(role) => role.id}
          actions={(role) =>
            canManage && !role.isSystemRole ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={`Edit ${role.name}`}
                  onClick={() => handleOpenEdit(role)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-danger hover:text-danger"
                  aria-label={`Delete ${role.name}`}
                  onClick={() => handleDelete(role)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null
          }
        />
      )}

      <RoleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        role={editingRole}
        onSubmit={handleSubmit}
        isSubmitting={isCreating || isUpdating}
      />
    </PageShell>
  );
}

export default function RolesPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-2">
          <Skeleton className="h-8 w-40" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full rounded-lg" />)}
        </PageShell>
      }
    >
      <RolesContent />
    </Suspense>
  );
}
