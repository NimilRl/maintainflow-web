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
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { useTeams } from "@/features/teams/hooks/useTeams";
import { TeamForm } from "@/features/teams/components/TeamForm";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Team } from "@/features/teams/hooks/useTeams";
import type { CreateTeamDto, UpdateTeamDto } from "@/lib/api/generated/model";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";

function TeamsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((n) => (
        <Skeleton key={n} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  );
}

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

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Teams</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organise people into teams for work order assignment.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New team
          </Button>
        )}
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search teams…"
        className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />

      {/* States */}
      {isError ? (
        <ErrorState
          title="Failed to load teams"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <TeamsSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? "No teams match your search" : "No teams yet"}
          description={
            search
              ? "Try a different search term."
              : canManage
              ? "Create a team to organise technicians for work order assignment."
              : "No teams have been created yet."
          }
          actionLabel={canManage && !search ? "Create team" : undefined}
          onAction={canManage && !search ? () => setCreateOpen(true) : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((team) => (
            <div
              key={team.id}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 group"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-semibold truncate">{team.name}</p>
                <p className="text-xs text-muted-foreground">
                  {Array.isArray(team.members) ? team.members.length : 0} member
                  {(Array.isArray(team.members) ? team.members.length : 0) !== 1 ? "s" : ""}
                </p>
              </div>
              {canManage && (
                <div className="flex gap-1 opacity-70 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Edit ${team.name}`}
                    onClick={() => setEditTarget(team)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-danger hover:text-danger cursor-pointer"
                    aria-label={`Delete ${team.name}`}
                    onClick={() => setDeletingTeam(team)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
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
    </div>
  );
}

export default function TeamsPage() {
  return (
    <Suspense fallback={<div className="space-y-2 max-w-4xl mx-auto"><Skeleton className="h-8 w-48" /><Skeleton className="h-9 w-full" /><Skeleton className="h-16 w-full" /></div>}>
      <TeamsContent />
    </Suspense>
  );
}
