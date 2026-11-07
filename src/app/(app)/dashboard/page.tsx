"use client";

import React, { useState, useEffect } from "react";
import { LayoutDashboard } from "lucide-react";
import { PageShell, PageHeader } from "@/components/shared";
import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import {
  AdminDashboardView,
  ManagerDashboardView,
  TechnicianDashboardView,
  DashboardFilters,
  DashboardFilterState,
  useDashboardRefresh,
} from "@/features/dashboard";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { activeSiteId } = useSiteStore();
  const refreshMutation = useDashboardRefresh();

  const userRole = (user?.role || "technician").toLowerCase();

  // Determine initial perspective
  const getInitialPerspective = (): "admin" | "manager" | "technician" => {
    if (["admin", "owner"].includes(userRole)) return "admin";
    if (userRole === "manager") return "manager";
    return "technician";
  };

  const [activePerspective, setActivePerspective] = useState<"admin" | "manager" | "technician">(
    getInitialPerspective
  );

  const [filters, setFilters] = useState<DashboardFilterState>({
    siteId: activeSiteId || null,
    dateRange: "30d",
  });

  // Sync site from store if not overridden locally
  useEffect(() => {
    if (activeSiteId && !filters.siteId) {
      setFilters((prev) => ({ ...prev, siteId: activeSiteId }));
    }
  }, [activeSiteId, filters.siteId]);

  const handleFilterChange = (updated: Partial<DashboardFilterState>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
  };

  const handleRefresh = async () => {
    await refreshMutation.mutateAsync();
  };

  const getPerspectiveTitle = () => {
    switch (activePerspective) {
      case "admin":
        return "Executive Operations Center";
      case "manager":
        return "Maintenance & Planning Performance";
      case "technician":
        return "My Assigned Tasks & Equipment";
    }
  };

  const getPerspectiveDescription = () => {
    switch (activePerspective) {
      case "admin":
        return "Fleet health, maintenance costs, and organization-wide throughput velocity.";
      case "manager":
        return "MTTR, MTBF, PM compliance, resource distribution, and failure analysis.";
      case "technician":
        return "Prioritized task queue, 7-day velocity sparkline, and spare parts readiness.";
    }
  };

  return (
    <PageShell>
      <div className="space-y-6">
        <PageHeader
          title={getPerspectiveTitle()}
          description={getPerspectiveDescription()}
        />

        <DashboardFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          activePerspective={activePerspective}
          onPerspectiveChange={setActivePerspective}
          onRefresh={handleRefresh}
          isRefreshing={refreshMutation.isPending}
        />

        {activePerspective === "admin" && <AdminDashboardView filters={filters} />}
        {activePerspective === "manager" && <ManagerDashboardView filters={filters} />}
        {activePerspective === "technician" && <TechnicianDashboardView />}
      </div>
    </PageShell>
  );
}
