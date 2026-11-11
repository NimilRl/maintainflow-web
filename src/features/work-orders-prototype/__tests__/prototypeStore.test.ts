/**
 * @file prototypeStore.test.ts
 * @description Comprehensive automated tests for Manufacturing Work Order Prototype store:
 * Verifies Create, Read, Update, Delete, Duplicate, Bulk actions, Status workflows,
 * Labor logs, Downtime logs, Parts allocation, and Supervisor Reviews.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { usePrototypeStore } from "../store/prototypeStore";
import type { CreatePrototypeWorkOrderInput } from "../types";

describe("Work Orders Prototype Store - Manufacturing CRUD", () => {
  beforeEach(() => {
    usePrototypeStore.getState().resetToDefaultData();
  });

  it("1. READ - initializes with at least 15 rich manufacturing work orders", () => {
    const { workOrders } = usePrototypeStore.getState();
    expect(workOrders.length).toBeGreaterThanOrEqual(15);

    const first = workOrders[0];
    expect(first.woNumber).toBeDefined();
    expect(first.title).toBeDefined();
    expect(first.assetName).toBeDefined();
    expect(first.status).toBeDefined();
  });

  it("2. CREATE - successfully creates a manufacturing work order with full specs", () => {
    const store = usePrototypeStore.getState();
    const initialCount = store.workOrders.length;

    const input: CreatePrototypeWorkOrderInput = {
      title: "Assembly Line 01 Robot Arm Weld Torch Gas Leak",
      description: "Shielding argon gas pressure drop causing porous spot welds on floor pan.",
      workType: "emergency",
      priority: "critical",
      urgency: "critical",
      category: "pneumatic",
      requestedBy: "Unit Leader Greg",
      department: "Body Welding",
      site: "Brampton Manufacturing Facility",
      location: "Plant 1 - Main Floor",
      productionLine: "Robotic Welding Cell 02",
      assetId: "asset-09",
      equipmentStatus: "stopped",
      productionImpact: "production_stopped",
      isProductionStopped: true,
      expectedDowntimeHours: 2.0,
      failureType: "Pneumatic Fitting Fracture",
      problemCode: "GAS-LEAK-WELD-09",
      failureDescription: "Quick-connect fitting cracked under high cycle articulation.",
      symptoms: ["Hissing sound at wrist joint", "Porosity defect on steel sheet"],
      isRecurring: false,
      dueDate: "2026-11-04T12:00:00Z",
      estimatedLaborHours: 1.5,
      assignedTechnicianIds: ["tech-1"],
      requiredSkills: ["LOTO Certified", "Pneumatics"],
      lotoRequired: true,
      permitRequired: "hot_work",
      ppeRequirements: ["Safety Glasses", "Steel Toe Boots"],
      hazardAssessment: "Argon asphyxiation risk in confined pit; 480V robot controller.",
      safetyInstructions: "Lock gas supply manifold and depressurize regulator.",
      parts: [
        {
          partNumber: "SNS-OMR-M12",
          partName: "Gas Flow Pressure Switch",
          quantity: 1,
          unitCost: 110.0,
          status: "required",
        },
      ],
    };

    const created = store.createWorkOrder(input);

    expect(created.id).toBeDefined();
    expect(created.woNumber).toMatch(/^WO-2026-0\d+/);
    expect(created.title).toBe(input.title);
    expect(created.status).toBe("assigned");
    expect(created.isProductionStopped).toBe(true);
    expect(created.parts.length).toBe(1);
    expect(created.estimatedMaterialCost).toBe(110.0);

    const afterCount = usePrototypeStore.getState().workOrders.length;
    expect(afterCount).toBe(initialCount + 1);
  });

  it("3. UPDATE - edits existing work order and logs activity history", () => {
    const store = usePrototypeStore.getState();
    const target = store.workOrders[0];

    const updated = store.updateWorkOrder(target.id, {
      title: "Updated Title for Maintenance",
      priority: "critical",
      expectedDowntimeHours: 6.0,
    });

    expect(updated).toBeDefined();
    expect(updated?.title).toBe("Updated Title for Maintenance");
    expect(updated?.priority).toBe("critical");
    expect(updated?.expectedDowntimeHours).toBe(6.0);

    // Verify activity history was preserved & appended
    expect(updated?.activityHistory.some((a) => a.type === "edited")).toBe(true);
  });

  it("4. DELETE - removes work order from store", () => {
    const store = usePrototypeStore.getState();
    const target = store.workOrders[0];
    const initialCount = store.workOrders.length;

    const result = store.deleteWorkOrder(target.id);
    expect(result).toBe(true);

    const found = store.getWorkOrder(target.id);
    expect(found).toBeUndefined();

    const currentCount = usePrototypeStore.getState().workOrders.length;
    expect(currentCount).toBe(initialCount - 1);
  });

  it("5. DUPLICATE - clones work order with new WO# and resets status to open", () => {
    const store = usePrototypeStore.getState();
    const original = store.workOrders[0];

    const duplicate = store.duplicateWorkOrder(original.id);
    expect(duplicate).toBeDefined();
    expect(duplicate?.id).not.toBe(original.id);
    expect(duplicate?.woNumber).not.toBe(original.woNumber);
    expect(duplicate?.title).toContain("(Copy)");
    expect(duplicate?.status).toBe("open");
  });

  it("6. STATUS WORKFLOW - executes realistic transitions: open -> in_progress -> on_hold -> completed -> closed", () => {
    const store = usePrototypeStore.getState();
    const target = store.workOrders.find((w) => w.status === "open") || store.workOrders[0];

    // Start work
    store.transitionStatus(target.id, "in_progress", {
      reason: "Technician began lockout",
      performedBy: "Marcus Vance",
    });
    let current = store.getWorkOrder(target.id);
    expect(current?.status).toBe("in_progress");
    expect(current?.equipmentStatus).toBe("under_maintenance");

    // Put on hold
    store.transitionStatus(target.id, "on_hold", {
      reason: "Waiting for replacement hydraulic cartridge valve",
      performedBy: "Marcus Vance",
    });
    current = store.getWorkOrder(target.id);
    expect(current?.status).toBe("on_hold");

    // Resume
    store.transitionStatus(target.id, "in_progress", {
      reason: "Valve delivered, resuming overhaul",
      performedBy: "Marcus Vance",
    });
    current = store.getWorkOrder(target.id);
    expect(current?.status).toBe("in_progress");

    // Complete work & submit for review
    store.transitionStatus(target.id, "completed_pending_review", {
      reason: "Repair done and 100-cycle test passed",
      performedBy: "Marcus Vance",
      completionData: {
        workPerformed: "Installed valve and torqued manifold bolts to 45 Nm.",
        problemResolved: true,
        resolutionNotes: "System holding 280 bar smoothly.",
        actualLaborHours: 3.5,
        actualDowntimeHours: 4.0,
        completionPhotosCount: 2,
        completedAt: new Date().toISOString(),
        completedBy: "Marcus Vance",
      },
    });
    current = store.getWorkOrder(target.id);
    expect(current?.status).toBe("completed_pending_review");
    expect(current?.completion?.problemResolved).toBe(true);

    // Supervisor approval & close
    store.submitSupervisorReview(target.id, {
      action: "approve",
      comments: "Quality inspected and verified. Ready for return to line service.",
      reviewerName: "Tom Bell",
    });
    current = store.getWorkOrder(target.id);
    expect(current?.status).toBe("closed");
    expect(current?.equipmentStatus).toBe("running");
  });

  it("7. LABOR & DOWNTIME TRACKING - records logs independently with accurate totals", () => {
    const store = usePrototypeStore.getState();
    const wo = store.workOrders[0];
    const initialLaborCount = wo.laborEntries.length;
    const initialDtCount = wo.downtimeEntries.length;

    // Add labor entry
    store.addLaborEntry(wo.id, {
      technicianId: "tech-1",
      technicianName: "Marcus Vance",
      date: "2026-11-03",
      startTime: "09:00",
      stopTime: "11:00",
      durationMinutes: 120,
      breakMinutes: 0,
      hourlyRate: 58,
      notes: "Alignment check",
    });

    // Add downtime entry
    store.addDowntimeEntry(wo.id, {
      startTime: "2026-11-03T09:00:00Z",
      endTime: "2026-11-03T11:00:00Z",
      durationMinutes: 120,
      reason: "Conveyor stopped during motor repair",
      productionImpact: "production_stopped",
      lossEstimatePerHour: 2800,
      totalLoss: 5600,
      loggedBy: "Plant Floor",
    });

    const updated = store.getWorkOrder(wo.id);
    expect(updated?.laborEntries.length).toBe(initialLaborCount + 1);
    expect(updated?.downtimeEntries.length).toBe(initialDtCount + 1);
    const lastLabor = updated?.laborEntries[updated.laborEntries.length - 1];
    expect(lastLabor?.laborCost).toBe(116);
  });

  it("8. BULK ACTIONS - supports bulk assignment and priority updates", () => {
    const store = usePrototypeStore.getState();
    const ids = [store.workOrders[0].id, store.workOrders[1].id];

    // Bulk assign
    store.bulkAssign(ids, ["tech-3", "tech-4"]);
    let wo1 = store.getWorkOrder(ids[0]);
    let wo2 = store.getWorkOrder(ids[1]);
    expect(wo1?.assignedTechnicianIds).toEqual(["tech-3", "tech-4"]);
    expect(wo2?.assignedTechnicianIds).toEqual(["tech-3", "tech-4"]);

    // Bulk priority
    store.bulkUpdatePriority(ids, "critical");
    wo1 = store.getWorkOrder(ids[0]);
    wo2 = store.getWorkOrder(ids[1]);
    expect(wo1?.priority).toBe("critical");
    expect(wo2?.priority).toBe("critical");
  });
});

