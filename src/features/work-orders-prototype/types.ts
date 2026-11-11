/**
 * @file types.ts
 * @description Comprehensive domain types for the MaintainFlow Manufacturing Work Order Prototype.
 * Covers full lifecycle CRUD: creation, status workflows, equipment & downtime tracking,
 * failure analysis, labor entries, parts ledger, safety sign-offs, and supervisor approval.
 */

export type PrototypeWorkOrderStatus =
  | "open"
  | "assigned"
  | "in_progress"
  | "on_hold"
  | "completed_pending_review"
  | "closed"
  | "cancelled"
  | "rejected"
  | "reopened";

export type PrototypePriority = "critical" | "high" | "medium" | "low";

export type PrototypeUrgency = "critical" | "high" | "medium" | "low";

export type PrototypeWorkType =
  | "corrective"
  | "preventive"
  | "predictive"
  | "inspection"
  | "emergency"
  | "calibration";

export type PrototypeCategory =
  | "mechanical"
  | "electrical"
  | "hydraulic"
  | "pneumatic"
  | "instrumentation"
  | "hvac"
  | "plumbing"
  | "other";

export type PrototypeEquipmentStatus =
  | "running"
  | "stopped"
  | "degraded"
  | "under_maintenance";

export type PrototypeProductionImpact =
  | "no_impact"
  | "reduced_production"
  | "production_stopped";

export type PrototypeAssetCriticality = "critical" | "high" | "medium" | "low";

export interface PrototypeAsset {
  id: string;
  name: string;
  assetNumber: string;
  site: string;
  location: string;
  productionLine: string;
  status: PrototypeEquipmentStatus;
  criticality: PrototypeAssetCriticality;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate?: string;
  specifications?: Record<string, string>;
}

export interface PrototypeTechnician {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  skills: string[];
  hourlyRate: number;
  shift?: string;
  status?: "available" | "on_shift" | "busy";
}

export interface PrototypeLaborEntry {
  id: string;
  technicianId: string;
  technicianName: string;
  date: string;
  startTime: string;
  stopTime: string;
  durationMinutes: number;
  breakMinutes: number;
  hourlyRate: number;
  laborCost: number;
  notes?: string;
}

export interface PrototypeDowntimeEntry {
  id: string;
  startTime: string;
  endTime?: string;
  durationMinutes: number;
  reason: string;
  productionImpact: PrototypeProductionImpact;
  lossEstimatePerHour?: number;
  totalLoss?: number;
  loggedBy: string;
  notes?: string;
}

export interface PrototypePartItem {
  id: string;
  partNumber: string;
  partName: string;
  status: "required" | "reserved" | "issued" | "returned" | "consumed";
  quantity: number;
  unitCost: number;
  totalCost: number;
  vendorId?: string;
  vendorName?: string;
  inStockQuantity?: number;
}

export interface PrototypeChecklistItem {
  id: string;
  title: string;
  description?: string;
  status: "pass" | "fail" | "na" | "pending";
  measurementValue?: string;
  unit?: string;
  minAcceptable?: string;
  maxAcceptable?: string;
  technicianNotes?: string;
  completedAt?: string;
  completedBy?: string;
}

export interface PrototypeProcedure {
  id: string;
  title: string;
  description?: string;
  checklistItems: PrototypeChecklistItem[];
  isSignedOff: boolean;
  signedOffBy?: string;
  signedOffAt?: string;
}

export interface PrototypeAttachment {
  id: string;
  name: string;
  sizeBytes: number;
  type: "photo_before" | "photo_after" | "manual" | "drawing" | "document" | "video";
  url: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface PrototypeComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  avatarUrl?: string;
  message: string;
  createdAt: string;
  attachments?: string[];
}

export interface PrototypeActivityEvent {
  id: string;
  type:
    | "created"
    | "status_change"
    | "priority_change"
    | "assignment"
    | "labor_logged"
    | "downtime_logged"
    | "part_consumed"
    | "safety_signed"
    | "completed"
    | "reviewed"
    | "reopened"
    | "edited";
  description: string;
  performedBy: string;
  timestamp: string;
  oldValue?: string;
  newValue?: string;
}

export interface PrototypeFailureAnalysis {
  failureType: string;
  problemCode: string;
  failureDescription: string;
  symptoms: string[];
  cause?: string;
  rootCause?: string;
  remedy?: string;
  correctiveAction?: string;
  previousFailureReference?: string;
  isRecurring: boolean;
}

export interface PrototypeSafetyRequirements {
  lotoRequired: boolean;
  lotoStatus?: "active" | "cleared" | "not_required";
  permitRequired: "none" | "hot_work" | "confined_space" | "working_at_heights" | "chemical";
  ppeRequirements: string[];
  hazardAssessment: string;
  safetyInstructions: string;
  safetySignedOff: boolean;
  signedBy?: string;
  signedAt?: string;
}

export interface PrototypeCompletionDetails {
  workPerformed: string;
  problemResolved: boolean;
  resolutionNotes: string;
  actualLaborHours: number;
  actualDowntimeHours: number;
  partsConsumedNotes?: string;
  completionPhotosCount: number;
  completedAt?: string;
  completedBy?: string;
}

export interface PrototypeSupervisorReview {
  reviewStatus: "pending" | "approved" | "rejected" | "info_requested";
  reviewedBy?: string;
  reviewedAt?: string;
  approvalComments?: string;
  rejectionReason?: string;
  reopenReason?: string;
}

export interface PrototypeWorkOrder {
  id: string;
  woNumber: string;
  title: string;
  description: string;
  workType: PrototypeWorkType;
  priority: PrototypePriority;
  urgency: PrototypeUrgency;
  category: PrototypeCategory;
  status: PrototypeWorkOrderStatus;

  // Request & Department
  requestedBy: string;
  department: string;
  createdDate: string;

  // Equipment & Production
  site: string;
  location: string;
  productionLine: string;
  assetId: string;
  assetName: string;
  assetNumber: string;
  equipmentStatus: PrototypeEquipmentStatus;
  productionImpact: PrototypeProductionImpact;
  isProductionStopped: boolean;
  expectedDowntimeHours: number;
  assetCriticality: PrototypeAssetCriticality;
  assetDetails?: Partial<PrototypeAsset>;

  // Failure Information
  failureAnalysis: PrototypeFailureAnalysis;

  // Scheduling & Assignment
  requestedDate?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  dueDate: string;
  estimatedLaborHours: number;
  assignedTechnicianIds: string[];
  assignedTechnicians: PrototypeTechnician[];
  requiredSkills: string[];

  // Safety
  safety: PrototypeSafetyRequirements;

  // Work Instructions
  repairInstructions?: string;
  maintenanceNotes?: string;
  technicalReferences?: string[];

  // Labor & Downtime Tracking
  laborEntries: PrototypeLaborEntry[];
  downtimeEntries: PrototypeDowntimeEntry[];

  // Parts & Resources
  parts: PrototypePartItem[];
  contractorsVendors?: string[];
  estimatedMaterialCost: number;
  estimatedExternalCost: number;

  // Procedures & Checklists
  procedure?: PrototypeProcedure;

  // Attachments
  attachments: PrototypeAttachment[];

  // Activity & Comments
  comments: PrototypeComment[];
  activityHistory: PrototypeActivityEvent[];

  // Completion & Review
  completion?: PrototypeCompletionDetails;
  supervisorReview?: PrototypeSupervisorReview;
}

export interface CreatePrototypeWorkOrderInput {
  title: string;
  description: string;
  workType: PrototypeWorkType;
  priority: PrototypePriority;
  urgency: PrototypeUrgency;
  category: PrototypeCategory;
  requestedBy: string;
  department: string;

  site: string;
  location: string;
  productionLine: string;
  assetId: string;
  equipmentStatus: PrototypeEquipmentStatus;
  productionImpact: PrototypeProductionImpact;
  isProductionStopped: boolean;
  expectedDowntimeHours: number;

  failureType: string;
  problemCode: string;
  failureDescription: string;
  symptoms: string[];
  previousFailureReference?: string;
  isRecurring: boolean;

  requestedDate?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  dueDate: string;
  estimatedLaborHours: number;
  assignedTechnicianIds: string[];
  requiredSkills: string[];

  lotoRequired: boolean;
  permitRequired: "none" | "hot_work" | "confined_space" | "working_at_heights" | "chemical";
  ppeRequirements: string[];
  hazardAssessment: string;
  safetyInstructions: string;

  repairInstructions?: string;
  maintenanceNotes?: string;

  parts: Omit<PrototypePartItem, "id" | "totalCost">[];
  contractorsVendors?: string[];
  estimatedMaterialCost?: number;
  estimatedExternalCost?: number;

  attachments?: Omit<PrototypeAttachment, "id">[];
}

