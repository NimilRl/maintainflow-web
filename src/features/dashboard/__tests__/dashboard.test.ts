import { describe, it, expect } from "vitest";
import { unwrapData } from "@/lib/api/unwrap";
import type { AdminDashboardResponse, ManagerDashboardResponse, TechnicianDashboardResponse } from "../types";

describe("Dashboard Data Contracts and Unwrapping", () => {
  it("unwraps AdminDashboardResponse from API envelope", () => {
    const rawEnvelope = {
      data: {
        kpis: {
          totalAssets: 45,
          openWorkOrders: 18,
          overduePercentage: 11.1,
          activeUsers: 8,
          totalMaintenanceCost: 14500.5,
          costTrendPercentage: -4.2,
        },
        createdVsCompleted: [
          { date: "2026-11-01", created: 5, completed: 4 },
          { date: "2026-11-02", created: 3, completed: 6 },
        ],
        workOrdersByType: [
          { month: "Oct 2026", corrective: 12, preventive: 8, emergency: 2, inspection: 1, other: 0 },
        ],
        assetStatus: [
          { status: "online", count: 40 },
          { status: "offline_unplanned", count: 5 },
        ],
        costBySite: [
          { siteId: "s-1", siteName: "Main Plant", totalCost: 10500 },
        ],
        recentActivity: [],
      } satisfies AdminDashboardResponse,
      request_id: "req-123",
    };

    const unwrapped = unwrapData<AdminDashboardResponse>(rawEnvelope);
    expect(unwrapped.kpis.totalAssets).toBe(45);
    expect(unwrapped.kpis.openWorkOrders).toBe(18);
    expect(unwrapped.createdVsCompleted).toHaveLength(2);
    expect(unwrapped.assetStatus).toHaveLength(2);
  });

  it("unwraps ManagerDashboardResponse correctly", () => {
    const rawEnvelope = {
      data: {
        kpis: {
          pmComplianceRate: 92.5,
          pmComplianceTarget: 90,
          mttrHours: 2.1,
          mtbfHours: 480,
          backlogCount: 22,
          slaBreachesCount: 3,
        },
        mttrMtbfTrend: [
          { period: "Nov 2026", mttrHours: 2.1, mtbfHours: 480 },
        ],
        topAssetsByDowntime: [
          { assetId: "ast-1", assetName: "Turbine A", downtimeHours: 14.5, incidentCount: 3 },
        ],
        topAssetsByCost: [
          { assetId: "ast-1", assetName: "Turbine A", totalCost: 5200 },
        ],
        technicianWorkload: [
          { userId: "u-1", name: "Sarah Tech", open: 4, inProgress: 2, completedThisWeek: 5 },
        ],
        failureHeatmap: [
          { dayOfWeek: 1, hourOfDay: 14, incidentCount: 4 },
        ],
        upcomingScheduledMaintenance: [],
        overdueWorkOrders: [],
      } satisfies ManagerDashboardResponse,
    };

    const unwrapped = unwrapData<ManagerDashboardResponse>(rawEnvelope);
    expect(unwrapped.kpis.pmComplianceRate).toBe(92.5);
    expect(unwrapped.kpis.mttrHours).toBe(2.1);
    expect(unwrapped.topAssetsByDowntime[0].assetName).toBe("Turbine A");
    expect(unwrapped.failureHeatmap[0].incidentCount).toBe(4);
  });

  it("unwraps TechnicianDashboardResponse correctly", () => {
    const rawEnvelope = {
      data: {
        kpis: {
          myOpenTasks: 4,
          dueToday: 2,
          overdue: 1,
          completedThisWeek: 7,
        },
        tasks: [
          {
            id: "wo-1",
            woNumber: "WO-991",
            title: "Replace hydraulic seals",
            priority: "high",
            status: "open",
            dueDate: "2026-11-06T18:00:00Z",
            assetName: "Hydraulic Press #2",
            locationName: "Bay 4",
            categoryName: "Hydraulics",
          },
        ],
        completedTrend: [
          { date: "2026-11-05", count: 3 },
          { date: "2026-11-06", count: 4 },
        ],
        upcomingPms: [],
        lowStockPartsForAssignedWork: [
          {
            partId: "p-1",
            partName: "O-Ring Seal 35mm",
            sku: "SEAL-35",
            quantityOnHand: 1,
            minimumQuantity: 5,
            workOrderId: "wo-1",
            workOrderNumber: "WO-991",
          },
        ],
      } satisfies TechnicianDashboardResponse,
    };

    const unwrapped = unwrapData<TechnicianDashboardResponse>(rawEnvelope);
    expect(unwrapped.kpis.myOpenTasks).toBe(4);
    expect(unwrapped.tasks[0].woNumber).toBe("WO-991");
    expect(unwrapped.lowStockPartsForAssignedWork[0].quantityOnHand).toBe(1);
    expect(unwrapped.lowStockPartsForAssignedWork[0].minimumQuantity).toBe(5);
  });
});

describe("Dashboard Role Guard Logic", () => {
  function computeEffectivePerspective(
    userRole: string,
    requestedPerspective: "admin" | "manager" | "technician"
  ): "admin" | "manager" | "technician" {
    const role = userRole.toLowerCase();
    const isPrivileged = ["admin", "owner", "manager"].includes(role);
    const isAdmin = ["admin", "owner"].includes(role);

    if (!isPrivileged) return "technician";
    if (requestedPerspective === "admin" && !isAdmin) return "manager";
    return requestedPerspective;
  }

  it("strictly redirects technician role to technician perspective", () => {
    expect(computeEffectivePerspective("technician", "admin")).toBe("technician");
    expect(computeEffectivePerspective("technician", "manager")).toBe("technician");
    expect(computeEffectivePerspective("technician", "technician")).toBe("technician");
  });

  it("prevents manager from accessing admin perspective and falls back to manager", () => {
    expect(computeEffectivePerspective("manager", "admin")).toBe("manager");
    expect(computeEffectivePerspective("manager", "manager")).toBe("manager");
    expect(computeEffectivePerspective("manager", "technician")).toBe("technician");
  });

  it("allows admin/owner full access to all perspectives", () => {
    expect(computeEffectivePerspective("admin", "admin")).toBe("admin");
    expect(computeEffectivePerspective("admin", "manager")).toBe("manager");
    expect(computeEffectivePerspective("admin", "technician")).toBe("technician");

    expect(computeEffectivePerspective("owner", "admin")).toBe("admin");
  });
});

