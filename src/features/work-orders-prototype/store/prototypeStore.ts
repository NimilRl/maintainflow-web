/**
 * @file prototypeStore.ts
 * @description Isolated Zustand store for the Manufacturing Work Order Prototype.
 * Persists to localStorage ('maintainflow_wo_prototype_v1') and provides full CRUD,
 * status transitions, labor tracking, downtime tracking, checklists, and supervisor reviews.
 */

import { create } from "zustand";
import {
  type PrototypeWorkOrder,
  type PrototypeWorkOrderStatus,
  type PrototypePriority,
  type CreatePrototypeWorkOrderInput,
  type PrototypeLaborEntry,
  type PrototypeDowntimeEntry,
  type PrototypePartItem,
  type PrototypeChecklistItem,
  type PrototypeCompletionDetails,
} from "../types";
import {
  INITIAL_MOCK_WORK_ORDERS,
  MOCK_ASSETS,
  MOCK_TECHNICIANS,
} from "../mock-data";

const LOCAL_STORAGE_KEY = "maintainflow_wo_prototype_v1";

interface PrototypeState {
  workOrders: PrototypeWorkOrder[];
  isHydrated: boolean;

  // Read
  getWorkOrder: (id: string) => PrototypeWorkOrder | undefined;

  // Create
  createWorkOrder: (input: CreatePrototypeWorkOrderInput) => PrototypeWorkOrder;

  // Update
  updateWorkOrder: (
    id: string,
    input: Partial<CreatePrototypeWorkOrderInput>
  ) => PrototypeWorkOrder | undefined;

  // Delete
  deleteWorkOrder: (id: string) => boolean;

  // Duplicate
  duplicateWorkOrder: (id: string) => PrototypeWorkOrder | undefined;

  // Bulk actions
  bulkAssign: (ids: string[], technicianIds: string[]) => void;
  bulkUpdatePriority: (ids: string[], priority: PrototypePriority) => void;
  bulkDelete: (ids: string[]) => void;

  // Status transitions
  transitionStatus: (
    id: string,
    newStatus: PrototypeWorkOrderStatus,
    options?: {
      reason?: string;
      performedBy?: string;
      completionData?: PrototypeCompletionDetails;
    }
  ) => void;

  // Labor & Downtime
  addLaborEntry: (
    id: string,
    entry: Omit<PrototypeLaborEntry, "id" | "laborCost">
  ) => void;
  addDowntimeEntry: (
    id: string,
    entry: Omit<PrototypeDowntimeEntry, "id">
  ) => void;

  // Parts
  addPart: (
    id: string,
    part: Omit<PrototypePartItem, "id" | "totalCost">
  ) => void;
  updatePartStatus: (
    id: string,
    partId: string,
    newStatus: PrototypePartItem["status"]
  ) => void;

  // Procedures & Checklist
  updateChecklistItem: (
    id: string,
    itemId: string,
    update: Partial<PrototypeChecklistItem>
  ) => void;
  signOffProcedure: (id: string, signedBy: string) => void;

  // Safety
  signOffSafety: (id: string, signedBy: string) => void;

  // Comments
  addComment: (
    id: string,
    message: string,
    authorName?: string,
    authorRole?: string
  ) => void;

  // Supervisor Review
  submitSupervisorReview: (
    id: string,
    review: {
      action: "approve" | "reject" | "request_info" | "reopen";
      reason?: string;
      comments?: string;
      reviewerName?: string;
    }
  ) => void;

  // Reset & Export
  resetToDefaultData: () => void;
  exportCsv: (filteredIds?: string[]) => void;
  init: () => void;
}

function loadInitialWorkOrders(): PrototypeWorkOrder[] {
  if (typeof window === "undefined") {
    return INITIAL_MOCK_WORK_ORDERS;
  }
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("Failed to load prototype work orders from localStorage", err);
  }
  return INITIAL_MOCK_WORK_ORDERS;
}

function persistWorkOrders(workOrders: PrototypeWorkOrder[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(workOrders));
  } catch (err) {
    console.error("Failed to persist prototype work orders to localStorage", err);
  }
}

export const usePrototypeStore = create<PrototypeState>((set, get) => ({
  workOrders: INITIAL_MOCK_WORK_ORDERS,
  isHydrated: false,

  init: () => {
    const loaded = loadInitialWorkOrders();
    set({ workOrders: loaded, isHydrated: true });
  },

  getWorkOrder: (id: string) => {
    return get().workOrders.find((wo) => wo.id === id);
  },

  createWorkOrder: (input: CreatePrototypeWorkOrderInput) => {
    const asset = MOCK_ASSETS.find((a) => a.id === input.assetId);
    const assignedTechs = MOCK_TECHNICIANS.filter((t) =>
      input.assignedTechnicianIds.includes(t.id)
    );

    const nextIndex = get().workOrders.length + 101;
    const woNumber = `WO-2026-0${nextIndex}`;
    const id = `wo-${Date.now()}`;
    const now = new Date().toISOString();

    const parts: PrototypePartItem[] = (input.parts || []).map((p, idx) => ({
      ...p,
      id: `part-${Date.now()}-${idx}`,
      totalCost: p.quantity * p.unitCost,
    }));

    const calculatedMaterialCost = parts.reduce((sum, p) => sum + p.totalCost, 0);

    const newWorkOrder: PrototypeWorkOrder = {
      id,
      woNumber,
      title: input.title,
      description: input.description,
      workType: input.workType,
      priority: input.priority,
      urgency: input.urgency,
      category: input.category,
      status: input.assignedTechnicianIds.length > 0 ? "assigned" : "open",
      requestedBy: input.requestedBy || "Current User",
      department: input.department || "Operations",
      createdDate: now,
      site: input.site || "Brampton Manufacturing Facility",
      location: input.location || asset?.location || "Plant 1 - Main Floor",
      productionLine: input.productionLine || asset?.productionLine || "Assembly Line 01",
      assetId: input.assetId,
      assetName: asset?.name || "Equipment Unit",
      assetNumber: asset?.assetNumber || "EQ-GEN-001",
      equipmentStatus: input.equipmentStatus,
      productionImpact: input.productionImpact,
      isProductionStopped: input.isProductionStopped,
      expectedDowntimeHours: Number(input.expectedDowntimeHours) || 0,
      assetCriticality: asset?.criticality || "medium",
      assetDetails: asset
        ? {
            manufacturer: asset.manufacturer,
            model: asset.model,
            serialNumber: asset.serialNumber,
            location: asset.location,
            criticality: asset.criticality,
          }
        : undefined,
      failureAnalysis: {
        failureType: input.failureType,
        problemCode: input.problemCode,
        failureDescription: input.failureDescription,
        symptoms: input.symptoms || [],
        previousFailureReference: input.previousFailureReference,
        isRecurring: input.isRecurring,
      },
      requestedDate: input.requestedDate || now,
      scheduledStart: input.scheduledStart,
      scheduledEnd: input.scheduledEnd,
      dueDate: input.dueDate || now,
      estimatedLaborHours: Number(input.estimatedLaborHours) || 1,
      assignedTechnicianIds: input.assignedTechnicianIds || [],
      assignedTechnicians: assignedTechs,
      requiredSkills: input.requiredSkills || [],
      safety: {
        lotoRequired: input.lotoRequired,
        lotoStatus: input.lotoRequired ? "active" : "not_required",
        permitRequired: input.permitRequired,
        ppeRequirements: input.ppeRequirements || [],
        hazardAssessment: input.hazardAssessment || "Standard shop hazards apply.",
        safetyInstructions: input.safetyInstructions || "Follow general plant safety rules.",
        safetySignedOff: false,
      },
      repairInstructions: input.repairInstructions,
      maintenanceNotes: input.maintenanceNotes,
      laborEntries: [],
      downtimeEntries: [],
      parts,
      contractorsVendors: input.contractorsVendors || [],
      estimatedMaterialCost: calculatedMaterialCost || input.estimatedMaterialCost || 0,
      estimatedExternalCost: Number(input.estimatedExternalCost) || 0,
      procedure: {
        id: `proc-${Date.now()}`,
        title: `${input.title} Standard Procedure`,
        description: "Standard technician execution checklist",
        isSignedOff: false,
        checklistItems: [
          {
            id: `chk-1-${Date.now()}`,
            title: "Inspect Equipment and Verify LOTO",
            description: "Check physical condition and lockout status",
            status: "pending",
          },
          {
            id: `chk-2-${Date.now()}`,
            title: "Perform Primary Repair or Replacement",
            description: "Complete repair per work order instructions",
            status: "pending",
          },
          {
            id: `chk-3-${Date.now()}`,
            title: "Clean Worksite & Restore Safety Guards",
            description: "Remove foreign material and fasten guards",
            status: "pending",
          },
          {
            id: `chk-4-${Date.now()}`,
            title: "Run Verification Cycle and Check Measurements",
            description: "Validate smooth equipment operation",
            status: "pending",
          },
        ],
      },
      attachments: (input.attachments || []).map((att, idx) => ({
        ...att,
        id: `att-${Date.now()}-${idx}`,
      })),
      comments: [
        {
          id: `com-${Date.now()}`,
          authorId: "system",
          authorName: "System",
          authorRole: "MaintainFlow Prototype",
          message: `Work Order ${woNumber} created in Demo Mode.`,
          createdAt: now,
        },
      ],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "created",
          description: `Work Order created by ${input.requestedBy || "User"}`,
          performedBy: input.requestedBy || "User",
          timestamp: now,
        },
      ],
    };

    const updatedList = [newWorkOrder, ...get().workOrders];
    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
    return newWorkOrder;
  },

  updateWorkOrder: (id: string, input: Partial<CreatePrototypeWorkOrderInput>) => {
    const existing = get().getWorkOrder(id);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const asset = input.assetId ? MOCK_ASSETS.find((a) => a.id === input.assetId) : undefined;
    const assignedTechs = input.assignedTechnicianIds
      ? MOCK_TECHNICIANS.filter((t) => input.assignedTechnicianIds?.includes(t.id))
      : existing.assignedTechnicians;

    const updated: PrototypeWorkOrder = {
      ...existing,
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      workType: input.workType ?? existing.workType,
      priority: input.priority ?? existing.priority,
      urgency: input.urgency ?? existing.urgency,
      category: input.category ?? existing.category,
      department: input.department ?? existing.department,
      site: input.site ?? existing.site,
      location: input.location ?? (asset?.location ?? existing.location),
      productionLine: input.productionLine ?? (asset?.productionLine ?? existing.productionLine),
      assetId: input.assetId ?? existing.assetId,
      assetName: asset?.name ?? existing.assetName,
      assetNumber: asset?.assetNumber ?? existing.assetNumber,
      equipmentStatus: input.equipmentStatus ?? existing.equipmentStatus,
      productionImpact: input.productionImpact ?? existing.productionImpact,
      isProductionStopped: input.isProductionStopped ?? existing.isProductionStopped,
      expectedDowntimeHours: input.expectedDowntimeHours !== undefined
        ? Number(input.expectedDowntimeHours)
        : existing.expectedDowntimeHours,
      dueDate: input.dueDate ?? existing.dueDate,
      scheduledStart: input.scheduledStart ?? existing.scheduledStart,
      scheduledEnd: input.scheduledEnd ?? existing.scheduledEnd,
      estimatedLaborHours: input.estimatedLaborHours !== undefined
        ? Number(input.estimatedLaborHours)
        : existing.estimatedLaborHours,
      assignedTechnicianIds: input.assignedTechnicianIds ?? existing.assignedTechnicianIds,
      assignedTechnicians: assignedTechs,
      requiredSkills: input.requiredSkills ?? existing.requiredSkills,
      repairInstructions: input.repairInstructions ?? existing.repairInstructions,
      maintenanceNotes: input.maintenanceNotes ?? existing.maintenanceNotes,
      safety: {
        ...existing.safety,
        lotoRequired: input.lotoRequired ?? existing.safety.lotoRequired,
        permitRequired: input.permitRequired ?? existing.safety.permitRequired,
        ppeRequirements: input.ppeRequirements ?? existing.safety.ppeRequirements,
        hazardAssessment: input.hazardAssessment ?? existing.safety.hazardAssessment,
        safetyInstructions: input.safetyInstructions ?? existing.safety.safetyInstructions,
      },
      failureAnalysis: {
        ...existing.failureAnalysis,
        failureType: input.failureType ?? existing.failureAnalysis.failureType,
        problemCode: input.problemCode ?? existing.failureAnalysis.problemCode,
        failureDescription: input.failureDescription ?? existing.failureAnalysis.failureDescription,
        symptoms: input.symptoms ?? existing.failureAnalysis.symptoms,
        previousFailureReference: input.previousFailureReference ?? existing.failureAnalysis.previousFailureReference,
        isRecurring: input.isRecurring ?? existing.failureAnalysis.isRecurring,
      },
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "edited",
          description: "Work order details updated",
          performedBy: "Current User",
          timestamp: now,
        },
        ...existing.activityHistory,
      ],
    };

    const updatedList = get().workOrders.map((wo) => (wo.id === id ? updated : wo));
    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
    return updated;
  },

  deleteWorkOrder: (id: string) => {
    const list = get().workOrders.filter((wo) => wo.id !== id);
    set({ workOrders: list });
    persistWorkOrders(list);
    return true;
  },

  duplicateWorkOrder: (id: string) => {
    const original = get().getWorkOrder(id);
    if (!original) return undefined;

    const nextIndex = get().workOrders.length + 101;
    const woNumber = `WO-2026-0${nextIndex}`;
    const newId = `wo-${Date.now()}`;
    const now = new Date().toISOString();

    const clone: PrototypeWorkOrder = {
      ...original,
      id: newId,
      woNumber,
      title: `${original.title} (Copy)`,
      status: "open",
      createdDate: now,
      laborEntries: [],
      downtimeEntries: [],
      completion: undefined,
      supervisorReview: undefined,
      safety: {
        ...original.safety,
        safetySignedOff: false,
        signedBy: undefined,
        signedAt: undefined,
      },
      comments: [
        {
          id: `com-${Date.now()}`,
          authorId: "system",
          authorName: "System",
          authorRole: "Prototype",
          message: `Duplicated from ${original.woNumber}`,
          createdAt: now,
        },
      ],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "created",
          description: `Duplicated from ${original.woNumber}`,
          performedBy: "Current User",
          timestamp: now,
        },
      ],
    };

    const updatedList = [clone, ...get().workOrders];
    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
    return clone;
  },

  bulkAssign: (ids: string[], technicianIds: string[]) => {
    const techs = MOCK_TECHNICIANS.filter((t) => technicianIds.includes(t.id));
    const now = new Date().toISOString();

    const updatedList = get().workOrders.map((wo) => {
      if (!ids.includes(wo.id)) return wo;
      return {
        ...wo,
        assignedTechnicianIds: technicianIds,
        assignedTechnicians: techs,
        status: wo.status === "open" ? ("assigned" as const) : wo.status,
        activityHistory: [
          {
            id: `act-${Date.now()}-${wo.id}`,
            type: "assignment" as const,
            description: `Bulk assigned to ${techs.map((t) => t.name).join(", ")}`,
            performedBy: "Current User",
            timestamp: now,
          },
          ...wo.activityHistory,
        ],
      };
    });

    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
  },

  bulkUpdatePriority: (ids: string[], priority: PrototypePriority) => {
    const now = new Date().toISOString();

    const updatedList = get().workOrders.map((wo) => {
      if (!ids.includes(wo.id)) return wo;
      return {
        ...wo,
        priority,
        activityHistory: [
          {
            id: `act-${Date.now()}-${wo.id}`,
            type: "priority_change" as const,
            description: `Priority updated to ${priority.toUpperCase()}`,
            performedBy: "Current User",
            timestamp: now,
          },
          ...wo.activityHistory,
        ],
      };
    });

    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
  },

  bulkDelete: (ids: string[]) => {
    const list = get().workOrders.filter((wo) => !ids.includes(wo.id));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  transitionStatus: (id, newStatus, options) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const now = new Date().toISOString();
    const performer = options?.performedBy || "Marcus Vance";

    let updatedEquipmentStatus = wo.equipmentStatus;
    let isStopped = wo.isProductionStopped;

    if (newStatus === "in_progress") {
      updatedEquipmentStatus = "under_maintenance";
    } else if (newStatus === "closed" || newStatus === "completed_pending_review") {
      updatedEquipmentStatus = "running";
      isStopped = false;
    }

    const updated: PrototypeWorkOrder = {
      ...wo,
      status: newStatus,
      equipmentStatus: updatedEquipmentStatus,
      isProductionStopped: isStopped,
      completion: options?.completionData || wo.completion,
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "status_change",
          description: options?.reason
            ? `Status changed from ${wo.status} to ${newStatus}: ${options.reason}`
            : `Status changed from ${wo.status} to ${newStatus}`,
          performedBy: performer,
          timestamp: now,
          oldValue: wo.status,
          newValue: newStatus,
        },
        ...wo.activityHistory,
      ],
    };

    if (options?.reason) {
      updated.comments = [
        {
          id: `com-${Date.now()}`,
          authorId: "current-user",
          authorName: performer,
          authorRole: "User",
          message: `Status transitioned to ${newStatus.toUpperCase()}: ${options.reason}`,
          createdAt: now,
        },
        ...updated.comments,
      ];
    }

    const updatedList = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: updatedList });
    persistWorkOrders(updatedList);
  },

  addLaborEntry: (id, entry) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const laborCost = (entry.durationMinutes / 60) * entry.hourlyRate;
    const newEntry: PrototypeLaborEntry = {
      ...entry,
      id: `labor-${Date.now()}`,
      laborCost: Math.round(laborCost * 100) / 100,
    };

    const now = new Date().toISOString();
    const updated: PrototypeWorkOrder = {
      ...wo,
      laborEntries: [...wo.laborEntries, newEntry],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "labor_logged",
          description: `Logged ${(entry.durationMinutes / 60).toFixed(1)} hrs labor for ${entry.technicianName}`,
          performedBy: entry.technicianName,
          timestamp: now,
        },
        ...wo.activityHistory,
      ],
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  addDowntimeEntry: (id, entry) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const newEntry: PrototypeDowntimeEntry = {
      ...entry,
      id: `dt-${Date.now()}`,
    };

    const now = new Date().toISOString();
    const updated: PrototypeWorkOrder = {
      ...wo,
      downtimeEntries: [...wo.downtimeEntries, newEntry],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "downtime_logged",
          description: `Equipment downtime logged: ${(entry.durationMinutes / 60).toFixed(1)} hrs (${entry.reason})`,
          performedBy: entry.loggedBy,
          timestamp: now,
        },
        ...wo.activityHistory,
      ],
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  addPart: (id, part) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const totalCost = part.quantity * part.unitCost;
    const newPart: PrototypePartItem = {
      ...part,
      id: `part-${Date.now()}`,
      totalCost,
    };

    const newParts = [...wo.parts, newPart];
    const newMatCost = newParts.reduce((acc, p) => acc + p.totalCost, 0);

    const updated: PrototypeWorkOrder = {
      ...wo,
      parts: newParts,
      estimatedMaterialCost: newMatCost,
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  updatePartStatus: (id, partId, newStatus) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const newParts = wo.parts.map((p) => (p.id === partId ? { ...p, status: newStatus } : p));
    const updated: PrototypeWorkOrder = {
      ...wo,
      parts: newParts,
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  updateChecklistItem: (id, itemId, update) => {
    const wo = get().getWorkOrder(id);
    if (!wo || !wo.procedure) return;

    const updatedItems = wo.procedure.checklistItems.map((item) =>
      item.id === itemId
        ? {
            ...item,
            ...update,
            completedAt: new Date().toISOString(),
          }
        : item
    );

    const allPassed = updatedItems.every(
      (item) => item.status === "pass" || item.status === "na"
    );

    const updated: PrototypeWorkOrder = {
      ...wo,
      procedure: {
        ...wo.procedure,
        checklistItems: updatedItems,
        isSignedOff: allPassed,
      },
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  signOffProcedure: (id, signedBy) => {
    const wo = get().getWorkOrder(id);
    if (!wo || !wo.procedure) return;

    const now = new Date().toISOString();
    const updated: PrototypeWorkOrder = {
      ...wo,
      procedure: {
        ...wo.procedure,
        isSignedOff: true,
        signedOffBy: signedBy,
        signedOffAt: now,
      },
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  signOffSafety: (id, signedBy) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const now = new Date().toISOString();
    const updated: PrototypeWorkOrder = {
      ...wo,
      safety: {
        ...wo.safety,
        safetySignedOff: true,
        signedBy,
        signedAt: now,
        lotoStatus: wo.safety.lotoRequired ? "cleared" : "not_required",
      },
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "safety_signed",
          description: `Safety sign-off completed by ${signedBy}`,
          performedBy: signedBy,
          timestamp: now,
        },
        ...wo.activityHistory,
      ],
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  addComment: (id, message, authorName = "Chief Auditor", authorRole = "Administrator") => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const now = new Date().toISOString();
    const newComment = {
      id: `com-${Date.now()}`,
      authorId: "user-current",
      authorName,
      authorRole,
      message,
      createdAt: now,
    };

    const updated: PrototypeWorkOrder = {
      ...wo,
      comments: [newComment, ...wo.comments],
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  submitSupervisorReview: (id, review) => {
    const wo = get().getWorkOrder(id);
    if (!wo) return;

    const now = new Date().toISOString();
    const reviewer = review.reviewerName || "Tom Bell (Supervisor)";

    let nextStatus = wo.status;
    if (review.action === "approve") {
      nextStatus = "closed";
    } else if (review.action === "reject") {
      nextStatus = "rejected";
    } else if (review.action === "reopen") {
      nextStatus = "reopened";
    }

    const updated: PrototypeWorkOrder = {
      ...wo,
      status: nextStatus,
      supervisorReview: {
        reviewStatus:
          review.action === "approve"
            ? "approved"
            : review.action === "reject"
            ? "rejected"
            : "info_requested",
        reviewedBy: reviewer,
        reviewedAt: now,
        approvalComments: review.comments,
        rejectionReason: review.reason,
        reopenReason: review.action === "reopen" ? review.reason : undefined,
      },
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          type: "reviewed",
          description: `Supervisor action [${review.action}]: ${
            review.comments || review.reason || "Processed"
          }`,
          performedBy: reviewer,
          timestamp: now,
          oldValue: wo.status,
          newValue: nextStatus,
        },
        ...wo.activityHistory,
      ],
    };

    const list = get().workOrders.map((item) => (item.id === id ? updated : item));
    set({ workOrders: list });
    persistWorkOrders(list);
  },

  resetToDefaultData: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
    set({ workOrders: INITIAL_MOCK_WORK_ORDERS });
    persistWorkOrders(INITIAL_MOCK_WORK_ORDERS);
  },

  exportCsv: (filteredIds?: string[]) => {
    const dataToExport = filteredIds
      ? get().workOrders.filter((wo) => filteredIds.includes(wo.id))
      : get().workOrders;

    const headers = [
      "WO Number",
      "Title",
      "Asset",
      "Asset Number",
      "Location",
      "Production Line",
      "Priority",
      "Work Type",
      "Status",
      "Assigned Technicians",
      "Due Date",
      "Created Date",
      "Equipment Status",
      "Production Impact",
      "Est Labor Hours",
      "Est Material Cost",
    ];

    const rows = dataToExport.map((wo) => [
      `"${wo.woNumber}"`,
      `"${wo.title.replace(/"/g, '""')}"`,
      `"${wo.assetName}"`,
      `"${wo.assetNumber}"`,
      `"${wo.location}"`,
      `"${wo.productionLine}"`,
      `"${wo.priority}"`,
      `"${wo.workType}"`,
      `"${wo.status}"`,
      `"${wo.assignedTechnicians.map((t) => t.name).join("; ")}"`,
      `"${wo.dueDate}"`,
      `"${wo.createdDate}"`,
      `"${wo.equipmentStatus}"`,
      `"${wo.productionImpact}"`,
      wo.estimatedLaborHours,
      wo.estimatedMaterialCost,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `maintainflow_work_orders_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
}));

