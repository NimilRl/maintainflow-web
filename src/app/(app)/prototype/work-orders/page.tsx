/**
 * @file page.tsx
 * @description Manufacturing Work Order Prototype Listing Page.
 * Route: /prototype/work-orders
 * Protected, isolated mock CRUD experience for manufacturing organizations.
 */
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { isPast, parseISO, isToday, addDays } from "date-fns";
import { PageShell, PageHeader } from "@/components/shared";
import {
  usePrototypeStore,
  DemoModeBadge,
  WorkOrderSummaryCards,
  WorkOrderFilterBar,
  type WorkOrderFilterState,
  WorkOrdersTable,
} from "@/features/work-orders-prototype";

export default function PrototypeWorkOrdersPage() {
  const router = useRouter();
  const { workOrders, init } = usePrototypeStore();

  useEffect(() => {
    init();
  }, [init]);

  // Summary Card Filter vs Granular FilterBar State
  const [summaryFilter, setSummaryFilter] = useState<
    "all" | "open" | "in_progress" | "overdue" | "completed" | "critical"
  >("all");

  const [filters, setFilters] = useState<WorkOrderFilterState>({
    search: "",
    status: "all",
    priority: "all",
    workType: "all",
    technicianId: "all",
    assetId: "all",
    location: "all",
    dateFilter: "all",
  });

  const handleFilterChange = (key: keyof WorkOrderFilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setSummaryFilter("all");
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      status: "all",
      priority: "all",
      workType: "all",
      technicianId: "all",
      assetId: "all",
      location: "all",
      dateFilter: "all",
    });
    setSummaryFilter("all");
  };

  const handleSummarySelect = (
    key: "all" | "open" | "in_progress" | "overdue" | "completed" | "critical"
  ) => {
    setSummaryFilter(key);
    // synchronize filter bar if appropriate
    if (key === "open") {
      setFilters((prev) => ({ ...prev, status: "open", priority: "all" }));
    } else if (key === "in_progress") {
      setFilters((prev) => ({ ...prev, status: "in_progress", priority: "all" }));
    } else if (key === "completed") {
      setFilters((prev) => ({ ...prev, status: "closed", priority: "all" }));
    } else if (key === "critical") {
      setFilters((prev) => ({ ...prev, priority: "critical", status: "all" }));
    } else if (key === "overdue") {
      setFilters((prev) => ({ ...prev, dateFilter: "overdue", status: "all", priority: "all" }));
    } else {
      handleResetFilters();
    }
  };

  // Filtered dataset
  const filteredWorkOrders = useMemo(() => {
    return workOrders.filter((wo) => {
      // 1. Search filter
      if (filters.search.trim()) {
        const query = filters.search.toLowerCase();
        const matchNumber = wo.woNumber.toLowerCase().includes(query);
        const matchTitle = wo.title.toLowerCase().includes(query);
        const matchAsset = wo.assetName.toLowerCase().includes(query);
        const matchProblem = wo.failureAnalysis?.problemCode?.toLowerCase().includes(query);
        const matchTech = wo.assignedTechnicians.some((t) =>
          t.name.toLowerCase().includes(query)
        );
        if (!matchNumber && !matchTitle && !matchAsset && !matchProblem && !matchTech) {
          return false;
        }
      }

      // 2. Status filter
      if (filters.status !== "all" && wo.status !== filters.status) {
        return false;
      }

      // 3. Priority filter
      if (filters.priority !== "all" && wo.priority !== filters.priority) {
        return false;
      }

      // 4. Work Type filter
      if (filters.workType !== "all" && wo.workType !== filters.workType) {
        return false;
      }

      // 5. Technician filter
      if (
        filters.technicianId !== "all" &&
        !wo.assignedTechnicianIds.includes(filters.technicianId)
      ) {
        return false;
      }

      // 6. Asset filter
      if (filters.assetId !== "all" && wo.assetId !== filters.assetId) {
        return false;
      }

      // 7. Location filter
      if (filters.location !== "all" && wo.location !== filters.location) {
        return false;
      }

      // 8. Date filter
      if (filters.dateFilter !== "all") {
        try {
          const dueDate = parseISO(wo.dueDate);
          if (filters.dateFilter === "today") {
            if (!isToday(dueDate)) return false;
          } else if (filters.dateFilter === "next_7_days") {
            const nextWeek = addDays(new Date(), 7);
            if (dueDate > nextWeek || isPast(dueDate)) return false;
          } else if (filters.dateFilter === "overdue") {
            if (wo.status === "closed" || wo.status === "cancelled" || !isPast(dueDate)) {
              return false;
            }
          }
        } catch {
          // invalid date
        }
      }

      return true;
    });
  }, [workOrders, filters]);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status !== "all" ||
      filters.priority !== "all" ||
      filters.workType !== "all" ||
      filters.technicianId !== "all" ||
      filters.assetId !== "all" ||
      filters.location !== "all" ||
      filters.dateFilter !== "all" ||
      summaryFilter !== "all"
  );

  return (
    <PageShell className="space-y-4">
      {/* Demo Mode Badge */}
      <DemoModeBadge />

      {/* Header */}
      <PageHeader
        title="Manufacturing Work Orders Preview"
        subtitle="Industrial CMMS Work Order Management, downtime analysis, safety LOTO, and quality reviews"
        primaryAction={{
          label: "New Work Order",
          onClick: () => router.push("/prototype/work-orders/new"),
        }}
      />

      {/* Summary Cards */}
      <WorkOrderSummaryCards
        workOrders={workOrders}
        activeFilter={summaryFilter}
        onSelectFilter={handleSummarySelect}
      />

      {/* Filter Bar */}
      <WorkOrderFilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        totalFiltered={filteredWorkOrders.length}
      />

      {/* Data Table */}
      <WorkOrdersTable workOrders={filteredWorkOrders} />
    </PageShell>
  );
}
