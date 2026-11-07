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
  const isPrivileged = ["admin", "owner", "manager"].includes(userRole);
  const isAdmin = ["admin", "owner"].includes(userRole);

  // Determine initial perspective based on user permissions
  const getInitialPerspective = (): "admin" | "manager" | "technician" => {
    if (isAdmin) return "admin";
    if (userRole === "manager") return "manager";
    return "technician";
  };

  const [activePerspective, setActivePerspective] = useState<"admin" | "manager" | "technician">(
    getInitialPerspective
  );

  // Strict role guard: non-privileged users cannot access admin or manager perspectives
  const effectivePerspective: "admin" | "manager" | "technician" = (() => {
    if (!isPrivileged) return "technician";
    if (activePerspective === "admin" && !isAdmin) return "manager";
    return activePerspective;
  })();

  // Synchronize state if user or role transitions
  useEffect(() => {
    if (!isPrivileged && activePerspective !== "technician") {
      setActivePerspective("technician");
    } else if (!isAdmin && activePerspective === "admin") {
      setActivePerspective("manager");
    }
  }, [isPrivileged, isAdmin, activePerspective]);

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
    switch (effectivePerspective) {
      case "admin":
        return "Executive Operations Center";
      case "manager":
        return "Maintenance & Planning Performance";
      case "technician":
        return "My tasks (technician view)";
    }
  };

  const getPerspectiveDescription = () => {
    switch (effectivePerspective) {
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
          activePerspective={effectivePerspective}
          onPerspectiveChange={setActivePerspective}
          onRefresh={handleRefresh}
          isRefreshing={refreshMutation.isPending}
        />

        {effectivePerspective === "admin" && isAdmin && <AdminDashboardView filters={filters} />}
        {effectivePerspective === "manager" && isPrivileged && <ManagerDashboardView filters={filters} />}
        {effectivePerspective === "technician" && <TechnicianDashboardView />}
      </div>
    </PageShell>
  );
}

