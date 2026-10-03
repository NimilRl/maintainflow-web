/**
 * @file types.ts
 * @description Domain types and Zod validation schemas for Planned Maintenance (PM).
 * Enforces strict backend validation per API_CONTRACT.md §9:
 * - title required (1-255)
 * - frequency: 'daily' | 'weekly' | 'monthly' | 'custom' (closed enum)
 * - intervalDays: required 1-365 only when frequency === 'custom'; ignored otherwise
 * - priority: 'none' | 'low' | 'medium' | 'high'
 * Follows rules.md: strictly typed, zero 'any'.
 */

import { z } from "zod";

export type PmFrequency = "daily" | "weekly" | "monthly" | "custom";
export type PmPriority = "none" | "low" | "medium" | "high";

export interface MaintenancePlanAsset {
  id: string;
  name: string;
  assetTag?: string | null;
}

export interface MaintenancePlanAssignee {
  id: string;
  firstName: string;
  lastName: string;
}

export interface MaintenancePlan {
  id: string;
  tenantId: string;
  siteId: string;
  title: string;
  description: string | null;
  assetId: string | null;
  frequency: PmFrequency;
  intervalDays: number | null;
  lastRunAt: string | null;
  nextRunAt: string | null;
  isActive: boolean;
  assignedToUserId: string | null;
  priority: PmPriority;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  asset: MaintenancePlanAsset | null;
  assignee: MaintenancePlanAssignee | null;
}

export const planSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(255, "Title must be 255 characters or fewer"),
    description: z
      .string()
      .max(2000, "Description must be 2000 characters or fewer")
      .optional()
      .or(z.literal("")),
    frequency: z.enum(["daily", "weekly", "monthly", "custom"] as const),
    intervalDays: z
      .number()
      .int("Interval must be a whole number")
      .optional()
      .nullable()
      .or(z.nan()),
    assetId: z.string().optional().nullable(),
    assignedToUserId: z.string().optional().nullable(),
    priority: z.enum(["none", "low", "medium", "high"] as const).optional(),
  })
  .refine(
    (data) => {
      if (data.frequency === "custom") {
        const val = data.intervalDays;
        return typeof val === "number" && !isNaN(val) && val >= 1 && val <= 365;
      }
      return true;
    },
    {
      message: "Interval must be between 1 and 365 days",
      path: ["intervalDays"],
    }
  );

export type PlanFormValues = z.input<typeof planSchema>;

export interface CreatePlanInput {
  title: string;
  description?: string;
  frequency: PmFrequency;
  intervalDays?: number;
  assetId?: string;
  assignedToUserId?: string;
  priority?: PmPriority;
}

export interface UpdatePlanInput {
  title?: string;
  description?: string;
  frequency?: PmFrequency;
  intervalDays?: number | null;
  assetId?: string | null;
  assignedToUserId?: string | null;
  priority?: PmPriority;
}
