/**
 * @file types.ts
 * @description Domain types and Zod validation schemas for Planned Maintenance (PM).
 * Supports both PM-2A flexible schedules and legacy plans.
 * Enforces strict backend validation per docs/architecture/API_CONTRACT.md §9:
 * - title required (1-255)
 * - schedule: unit, interval (hour 1-720, day 1-365, week 1-52, month 1-24, year 1-10), startAt, etc.
 * - dueInHours (1-8760, default 168)
 * - skipIfOpen (boolean)
 * - priority: 'none' | 'low' | 'medium' | 'high'
 * Follows rules.md: strictly typed, zero 'any'.
 */

import { z } from "zod";
import type {
  PmScheduleDto,
  PmScheduleDtoUnit,
  PmScheduleDtoByWeekdayItem,
  PmScheduleDtoMonthlyMode,
} from "@/lib/api/generated/model";
import { isValidIanaZone } from "./tzHelpers";

export type {
  PmScheduleDto,
  PmScheduleDtoUnit,
  PmScheduleDtoByWeekdayItem,
  PmScheduleDtoMonthlyMode,
};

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
  // Legacy fields
  frequency: PmFrequency;
  intervalDays: number | null;
  // Flexible schedule fields (PM-2A)
  schedule: PmScheduleDto | null;
  dueInHours?: number | null;
  skipIfOpen?: boolean | null;
  runsCount?: number | null;
  // Execution state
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

export interface UpcomingAssignee {
  id: string;
  firstName: string;
  lastName: string;
}

export interface UpcomingItem {
  planId: string;
  title: string;
  assetId: string | null;
  assetName: string | null;
  assignee: UpcomingAssignee | null;
  priority: PmPriority | string;
  at: string;
}

export interface LastWorkOrderSummary {
  id: string;
  woNumber: string;
  status: string;
  createdAt: string;
}

export interface MaintenancePlanDetail extends MaintenancePlan {
  lastWorkOrder?: LastWorkOrderSummary | null;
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
    priority: z.enum(["none", "low", "medium", "high"] as const).optional(),
    assetId: z.string().optional().nullable(),
    assignedToUserId: z.string().optional().nullable(),

    // Flexible schedule fields
    scheduleUnit: z.enum(["hour", "day", "week", "month", "year"] as const),
    scheduleInterval: z
      .number({ message: "Interval must be a number" })
      .int("Interval must be a whole number")
      .min(1, "Interval must be at least 1"),
    scheduleByWeekday: z.array(
      z.enum(["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const)
    ),
    scheduleMonthlyMode: z.enum(["sameDay", "lastDay"] as const),

    startDate: z.string().min(1, "Start date is required"),
    startTime: z.string().min(1, "Start time is required"),
    timezone: z
      .string()
      .min(1, "Timezone is required")
      .refine(isValidIanaZone, "Invalid IANA timezone"),

    endsMode: z.enum(["never", "on_date", "after_runs"] as const),
    endsDate: z.string().optional(),
    maxRuns: z
      .number({ message: "Runs must be a number" })
      .int("Runs must be a whole number")
      .optional()
      .nullable()
      .or(z.nan()),

    dueAmount: z
      .number({ message: "Due time must be a number" })
      .int("Due time must be a whole number")
      .min(1, "Due time must be at least 1"),
    dueUnit: z.enum(["hours", "days"] as const),
    skipIfOpen: z.boolean(),

    // Legacy fallback indicator
    isLegacyPlan: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    // 1. Interval limits per unit
    const interval = data.scheduleInterval;
    if (interval < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Interval must be at least 1",
        path: ["scheduleInterval"],
      });
    } else {
      if (data.scheduleUnit === "hour" && interval > 720) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Hourly interval must be between 1 and 720 hours",
          path: ["scheduleInterval"],
        });
      } else if (data.scheduleUnit === "day" && interval > 365) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Daily interval must be between 1 and 365 days",
          path: ["scheduleInterval"],
        });
      } else if (data.scheduleUnit === "week" && interval > 52) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Weekly interval must be between 1 and 52 weeks",
          path: ["scheduleInterval"],
        });
      } else if (data.scheduleUnit === "month" && interval > 24) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Monthly interval must be between 1 and 24 months",
          path: ["scheduleInterval"],
        });
      } else if (data.scheduleUnit === "year" && interval > 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Yearly interval must be between 1 and 10 years",
          path: ["scheduleInterval"],
        });
      }
    }

    // 2. Weekdays required for weeks
    if (data.scheduleUnit === "week") {
      if (!data.scheduleByWeekday || data.scheduleByWeekday.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select at least one weekday",
          path: ["scheduleByWeekday"],
        });
      }
    }

    // 3. Ends validation
    if (data.endsMode === "on_date") {
      if (!data.endsDate || !data.endsDate.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date is required",
          path: ["endsDate"],
        });
      } else if (data.endsDate <= data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date must be after start date",
          path: ["endsDate"],
        });
      }
    } else if (data.endsMode === "after_runs") {
      const runs = data.maxRuns;
      if (typeof runs !== "number" || isNaN(runs) || runs < 1 || runs > 1000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Runs must be between 1 and 1000",
          path: ["maxRuns"],
        });
      }
    }

    // 4. Due in hours validation (1-8760)
    const totalDueHours =
      data.dueAmount * (data.dueUnit === "days" ? 24 : 1);
    if (totalDueHours < 1 || totalDueHours > 8760) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Work order due time must be between 1 hour and 8760 hours (365 days)",
        path: ["dueAmount"],
      });
    }
  });

export type PlanFormValues = z.infer<typeof planSchema>;

export interface CreatePlanInput {
  title: string;
  description?: string;
  assetId?: string;
  assignedToUserId?: string;
  priority?: PmPriority;
  schedule?: PmScheduleDto;
  dueInHours?: number;
  skipIfOpen?: boolean;
  frequency?: PmFrequency;
  intervalDays?: number;
}

export interface UpdatePlanInput {
  title?: string;
  description?: string;
  assetId?: string | null;
  assignedToUserId?: string | null;
  priority?: PmPriority;
  schedule?: PmScheduleDto;
  dueInHours?: number;
  skipIfOpen?: boolean;
  frequency?: PmFrequency;
  intervalDays?: number | null;
}
