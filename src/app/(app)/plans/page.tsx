/**
 * @file page.tsx
 * @description Planned Maintenance (PM) schedules management screen.
 * Implements:
 * - 4 states: loading skeleton, error state with retry, empty state, success data table
 * - FilterBar with live search and status/frequency filter chips
 * - Full CRUD & Toggle actions: Create, Edit, Toggle on/off, Delete
 * - Details drawer with schedule overview, next 5 runs projection, and generated work orders tab
 * - Role-based cosmetic gating (Admin & Manager manage, Technician read-only, Requester informational)
 * Follows rules.md: design tokens only, sentence case, no any.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, CalendarCheck, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterConfig } from "@/components/shared/FilterBar";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { useAuthStore } from "@/stores/authStore";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useUsers } from "@/features/users/hooks/useUsers";
import {
  useMaintenancePlans,
  MaintenancePlansTable,
  PlanFormDialog,
  PlanDetailsDrawer,
  DeletePlanDialog,
  type MaintenancePlan,
  type CreatePlanInput,
  type UpdatePlanInput,
} from "@/features/maintenance-plans";
import { formatScheduleSummary } from "@/features/maintenance-plans/scheduleSummary";
import type { EntityOption } from "@/components/shared/EntityCombobox";

export default function PlannedMaintenancePage() {
  const user = useAuthStore((state) => state.user);
  const role = user?.role || "admin";
  const canManage = role === "owner" || role === "admin" || role === "manager";
  const isRequester = role === "requester";

  const {
    plans,
    isLoading: isPlansLoading,
    isError,
    error,
    refetch,
    createPlan,
    updatePlan,
    togglePlan,
    deletePlan,
    isCreating,
    isUpdating,
    isToggling,
    isDeleting,
  } = useMaintenancePlans();

  const { assets } = useAssets();
  const { users } = useUsers();

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [frequencyFilter, setFrequencyFilter] = useState("all");

  // Dialog and drawer state
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MaintenancePlan | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<MaintenancePlan | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<MaintenancePlan | null>(null);

  // Map assets and users for entity combobox pickers
  const assetOptions: EntityOption[] = useMemo(() => {
    return assets.map((a) => ({
      id: a.id,
      name: a.name,
      subtitle: a.assetTag ? `#${a.assetTag}` : undefined,
    }));
  }, [assets]);

  const userOptions: EntityOption[] = useMemo(() => {
    return users.map((u) => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`.trim(),
      subtitle: u.email,
    }));
  }, [users]);

  // Client-side search and filters
  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      // Status filter (active vs paused)
      if (statusFilter === "active" && !plan.isActive) return false;
      if (statusFilter === "paused" && plan.isActive) return false;

      // Frequency filter
      if (frequencyFilter !== "all") {
        const unit = plan.schedule?.unit;
        if (unit) {
          if (frequencyFilter === "daily" && unit !== "day") return false;
          if (frequencyFilter === "weekly" && unit !== "week") return false;
          if (frequencyFilter === "monthly" && unit !== "month") return false;
          if (frequencyFilter === "custom" && unit !== "hour" && unit !== "year") return false;
        } else if (plan.frequency !== frequencyFilter) {
          return false;
        }
      }

      // Search query across title, description, asset, assignee, and schedule summary
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = plan.title.toLowerCase().includes(q);
        const matchesDesc = Boolean(plan.description?.toLowerCase().includes(q));
        const matchesAsset = Boolean(plan.asset?.name.toLowerCase().includes(q));
        const matchesAssignee = Boolean(
          plan.assignee &&
            `${plan.assignee.firstName} ${plan.assignee.lastName}`
              .toLowerCase()
              .includes(q)
        );
        const matchesSchedule = Boolean(
          plan.schedule &&
            formatScheduleSummary(plan.schedule, { compact: true })
              .toLowerCase()
              .includes(q)
        );
        return (
          matchesTitle ||
          matchesDesc ||
          matchesAsset ||
          matchesAssignee ||
          matchesSchedule
        );
      }

      return true;
    });
  }, [plans, statusFilter, frequencyFilter, searchQuery]);

  const filterConfigs: FilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "All statuses", value: "all" },
        { label: "Active", value: "active" },
        { label: "Paused", value: "paused" },
      ],
    },
    {
      id: "frequency",
      label: "Frequency",
      value: frequencyFilter,
      onChange: setFrequencyFilter,
      options: [
        { label: "All frequencies", value: "all" },
        { label: "Daily", value: "daily" },
        { label: "Weekly", value: "weekly" },
        { label: "Monthly", value: "monthly" },
        { label: "Custom", value: "custom" },
      ],
    },
  ];

  // Actions
  const handleOpenCreate = () => {
    setEditingPlan(null);
    setFormDialogOpen(true);
  };

  const handleOpenEdit = (plan: MaintenancePlan) => {
    setEditingPlan(plan);
    setFormDialogOpen(true);
  };

  const handleOpenDelete = (plan: MaintenancePlan) => {
    setPlanToDelete(plan);
    setDeleteDialogOpen(true);
  };

  const handleRowClick = (plan: MaintenancePlan) => {
    setSelectedPlan(plan);
    setDrawerOpen(true);
  };

  const handleFormSubmit = async (data: CreatePlanInput | UpdatePlanInput) => {
    if (editingPlan) {
      await updatePlan(editingPlan.id, data as UpdatePlanInput);
      // Keep selected plan updated in drawer if open
      setSelectedPlan((prev) => (prev?.id === editingPlan.id ? { ...prev, ...data } as MaintenancePlan : prev));
    } else {
      await createPlan(data as CreatePlanInput);
    }
  };

  const handleToggle = async (plan: MaintenancePlan) => {
    await togglePlan(plan.id, plan);
    setSelectedPlan((prev) => (prev?.id === plan.id ? { ...prev, isActive: !prev.isActive } : prev));
  };

  const handleConfirmDelete = async () => {
    if (!planToDelete) return;
    await deletePlan(planToDelete.id);
    if (selectedPlan?.id === planToDelete.id) {
      setDrawerOpen(false);
      setSelectedPlan(null);
    }
    setDeleteDialogOpen(false);
    setPlanToDelete(null);
  };

  // Informational gate for requesters
  if (isRequester) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-3 min-h-[400px]">
        <CalendarCheck className="size-10 text-muted-foreground" />
        <h2 className="text-base font-semibold text-foreground">Access restricted</h2>
        <p className="text-xs text-muted-foreground max-w-sm">
          Planned maintenance schedules are restricted to full users and maintenance managers.
          Please contact your facility administrator if you need access.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Planned maintenance
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automate recurring maintenance schedules that generate work orders automatically.
          </p>
        </div>

        {canManage && (
          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="gap-1.5 cursor-pointer font-medium"
            data-testid="new-plan-button"
          >
            <Plus className="size-4" />
            New plan
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search plans, equipment, assignees…"
        filters={filterConfigs}
        hasActiveFilters={Boolean(searchQuery || statusFilter !== "all" || frequencyFilter !== "all")}
        onResetAll={() => {
          setSearchQuery("");
          setStatusFilter("all");
          setFrequencyFilter("all");
        }}
      />

      {/* States Engine */}
      {isError ? (
        <ErrorState
          title="Failed to load maintenance plans"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve maintenance schedules from the server."
          }
          onRetry={refetch}
        />
      ) : !isPlansLoading && plans.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No maintenance plans yet"
          description="Create recurring preventive maintenance schedules to automatically generate work orders before equipment breaks down."
          actionLabel={canManage ? "New maintenance plan" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : !isPlansLoading && filteredPlans.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-lg border border-dashed border-border/80 bg-card">
          <FilterX className="size-8 text-muted-foreground/60 mb-2" />
          <h3 className="text-sm font-semibold text-foreground">No matching plans</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            No maintenance plans match your current search and filter criteria.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setFrequencyFilter("all");
            }}
            className="mt-4 text-xs cursor-pointer"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <MaintenancePlansTable
          plans={filteredPlans}
          isLoading={isPlansLoading}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
          onToggle={handleToggle}
          onRowClick={handleRowClick}
          canManage={canManage}
        />
      )}

      {/* Create / Edit Dialog */}
      <PlanFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        plan={editingPlan}
        onSubmit={handleFormSubmit}
        assets={assetOptions}
        users={userOptions}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Details Slide-Over Drawer */}
      <PlanDetailsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        plan={selectedPlan}
        onEdit={(p) => {
          setDrawerOpen(false);
          handleOpenEdit(p);
        }}
        onDelete={(p) => {
          setDrawerOpen(false);
          handleOpenDelete(p);
        }}
        onToggle={handleToggle}
        isToggling={isToggling}
        canManage={canManage}
      />

      {/* Delete Confirmation Dialog */}
      <DeletePlanDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        plan={planToDelete}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
