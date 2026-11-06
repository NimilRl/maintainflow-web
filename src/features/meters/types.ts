/**
 * @file types.ts
 * @description Types for meters, readings, equipment associations, and condition-based PM triggers.
 */

export interface MeterReading {
  id: string;
  meterId: string;
  value: number;
  timestamp: string;
  source: "MANUAL" | "AUTOMATED" | "API";
  submittedById?: string | null;
  createdAt?: string;
}

export interface MeterAsset {
  id: string;
  name: string;
  assetTag?: string | null;
}

export interface MeterLocation {
  id: string;
  name: string;
}

export interface MeterSite {
  id: string;
  name: string;
}

export interface MeterPmAssignee {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
}

export interface TriggeredWorkOrderSummary {
  id: string;
  woNumber: string;
  title: string;
}

export interface Meter {
  id: string;
  tenantId?: string;
  siteId: string;
  name: string;
  unitOfMeasure: string;
  type: "MANUAL" | "AUTOMATED";
  assetId?: string | null;
  locationId?: string | null;
  frequency?: string | null;
  isCumulative: boolean;

  // Condition-Based Maintenance (PM Trigger)
  triggerEnabled?: boolean;
  triggerThreshold?: number | null;
  triggerCondition?: "every_n_units" | "greater_than" | "less_than" | string | null;
  lastTriggerValue?: number | null;
  pmTitle?: string | null;
  pmDescription?: string | null;
  pmPriority?: "low" | "medium" | "high" | "critical" | string;
  pmAssignedToUserId?: string | null;

  asset?: MeterAsset | null;
  location?: MeterLocation | null;
  site?: MeterSite | null;
  pmAssignee?: MeterPmAssignee | null;
  lastReading?: MeterReading | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubmitReadingResponse extends MeterReading {
  triggeredWorkOrder?: TriggeredWorkOrderSummary | null;
}

