"use client";

import React, { Suspense, useState, useMemo } from "react";
import { Users, Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageShell, PageHeader, Toolbar, EmptyState, DataTable, ColumnDef } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { useTeams } from "@/features/teams/hooks/useTeams";
import { TeamForm } from "@/features/teams/components/TeamForm";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Team } from "@/features/teams/hooks/useTeams";
import type { CreateTeamDto, UpdateTeamDto } from "@/lib/api/generated/model";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";

function TeamsContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? "viewer" as never });

  const { teams, isLoading, isError, error, refetch, createTeam, isCreating, updateTeam, isUpdating, deleteTeam, isDeleting } =
    useTeams();

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Team | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<Team | null>(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      search
        ? teams.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))
        : teams,
    [teams, search]
  );

  async function handleCreate(dto: CreateTeamDto | UpdateTeamDto) {
    await createTeam(dto as CreateTeamDto);
    setCreateOpen(false);
  }

  async function handleUpdate(dto: CreateTeamDto | UpdateTeamDto) {
    if (!editTarget) return;
    await updateTeam(editTarget.id, dto as UpdateTeamDto);
    setEditTarget(null);
  }

  const columns = useMemo<ColumnDef<Team>[]>(
    () => [
      {
        id: "name",
        header: "Team name",
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium text-foreground">{row.name}</span>
          </div>
        ),
      },
      {
        id: "members",
        header: "Members",
        cell: (row) => {
          const count = Array.isArray(row.members) ? row.members.length : 0;
          return (
            <span className="text-xs text-muted-foreground">
              {count} {count === 1 ? "member" : "members"}
            </span>
          );
        },
      },
    ],
    []
  );

  return (
    <PageShell>
      {/* Header */}
      <PageHeader
        title="Teams"
        subtitle="Organise people into teams for work order assignment."
        primaryAction={
          canManage
            ? {
                label: "New team",
                onClick: () => setCreateOpen(true),
              }
            : undefined
        }
      />

      {/* Toolbar Search */}
      <Toolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search teams…"
        hasActiveFilters={Boolean(search)}
        onResetAll={() => setSearch("")}
      />

      {/* States */}
      {isError ? (
        <ErrorState
          title="Failed to load teams"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : !isLoading && teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams yet"
          description={
            canManage
              ? "Create a team to organise technicians for work order assignment."
              : "No teams have been created yet."
          }
          actionLabel={canManage ? "New team" : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : !isLoading && filtered.length === 0 ? (
        <EmptyState
          isFiltered
          title="No results"
          description="No teams match your search keyword. Try a different search term."
          actionLabel="Clear filters"
          onAction={() => setSearch("")}
        />
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(team) => team.id}
          actions={(row) =>
            canManage ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={`Edit ${row.name}`}
                  onClick={() => setEditTarget(row)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-danger hover:text-danger cursor-pointer"
                  aria-label={`Delete ${row.name}`}
                  onClick={() => setDeletingTeam(row)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null
          }
        />
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New team</DialogTitle>
            <DialogDescription>Create a new team to assign to work orders.</DialogDescription>
          </DialogHeader>
          <TeamForm
            onSubmit={handleCreate}
            onCancel={() => setCreateOpen(false)}
            isSubmitting={isCreating}
            submitLabel="Create team"
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(v) => !v && setEditTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit team</DialogTitle>
            <DialogDescription>Update team name.</DialogDescription>
          </DialogHeader>
          <TeamForm
            defaultValues={{ name: editTarget?.name ?? "" }}
            onSubmit={handleUpdate}
            onCancel={() => setEditTarget(null)}
            isSubmitting={isUpdating}
            submitLabel="Save changes"
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTeam)}
        onOpenChange={(open) => {
          if (!open) setDeletingTeam(null);
        }}
        title="Delete Team"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingTeam?.name}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete team"
        onConfirm={async () => {
          if (deletingTeam) {
            await deleteTeam(deletingTeam.id);
            setDeletingTeam(null);
          }
        }}
        isLoading={isDeleting}
      />
    </PageShell>
  );
}

export default function TeamsPage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-16 w-full" />
        </PageShell>
      }
    >
      <TeamsContent />
    </Suspense>
  );
}
