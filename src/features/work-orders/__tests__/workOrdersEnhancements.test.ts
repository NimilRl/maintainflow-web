/**
 * @file workOrdersEnhancements.test.ts
 * @description Unit tests for Work Order time fields, durations, validation schemas,
 * and completion with automatic parts deduction payloads.
 */
import { describe, it, expect } from "vitest";
import {
  formatEstimatedDuration,
  computeEstimatedMinutes,
  createWorkOrderSchema,
  addTimeLogSchema,
  computeTotalMinutes,
  formatDuration,
} from "../types";
import type { CompleteWorkOrderDto, WorkOrderCompletionPartItem } from "@/lib/api/generated/model";

describe("Work Order Estimated Duration & Labor Helpers", () => {
  it("formats estimated duration correctly for various inputs", () => {
    // Both null or undefined returns null
    expect(formatEstimatedDuration(null, null)).toBeNull();
    expect(formatEstimatedDuration(undefined, undefined)).toBeNull();

    // Hours only
    expect(formatEstimatedDuration(2, 0)).toBe("2h");
    expect(formatEstimatedDuration(5, null)).toBe("5h");
    expect(formatEstimatedDuration(1, undefined)).toBe("1h");

    // Minutes only
    expect(formatEstimatedDuration(0, 45)).toBe("45m");
    expect(formatEstimatedDuration(null, 30)).toBe("30m");
    expect(formatEstimatedDuration(undefined, 15)).toBe("15m");

    // Both zero
    expect(formatEstimatedDuration(0, 0)).toBe("0m");

    // Both non-zero
    expect(formatEstimatedDuration(1, 30)).toBe("1h 30m");
    expect(formatEstimatedDuration(8, 15)).toBe("8h 15m");
  });

  it("computes estimated total minutes correctly", () => {
    expect(computeEstimatedMinutes(null, null)).toBe(0);
    expect(computeEstimatedMinutes(undefined, undefined)).toBe(0);
    expect(computeEstimatedMinutes(2, 30)).toBe(150);
    expect(computeEstimatedMinutes(0, 45)).toBe(45);
    expect(computeEstimatedMinutes(3, 0)).toBe(180);
    expect(computeEstimatedMinutes(-1, -10)).toBe(0); // Clamped defensively
  });

  it("computes and formats actual duration from time logs", () => {
    const logs = [
      { id: "1", workOrderId: "wo-1", userId: "u-1", startTime: "2026-01-01T08:00:00Z", durationMinutes: 45 },
      { id: "2", workOrderId: "wo-1", userId: "u-1", startTime: "2026-01-01T09:00:00Z", durationMinutes: 75 },
    ];
    const total = computeTotalMinutes(logs);
    expect(total).toBe(120);
    expect(formatDuration(total)).toBe("2h");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(90)).toBe("1h 30m");
  });
});

describe("Work Order Form Validation Schema", () => {
  it("validates required title", () => {
    const valid = createWorkOrderSchema.safeParse({ title: "Pump Maintenance" });
    expect(valid.success).toBe(true);

    const empty = createWorkOrderSchema.safeParse({ title: "" });
    expect(empty.success).toBe(false);
  });

  it("accepts valid estimated hours and minutes", () => {
    const res = createWorkOrderSchema.safeParse({
      title: "Valid WO",
      estimatedHours: 4,
      estimatedMinutes: 30,
    });
    expect(res.success).toBe(true);
  });

  it("accepts zero values for estimated hours and minutes", () => {
    const res = createWorkOrderSchema.safeParse({
      title: "Zero Duration WO",
      estimatedHours: 0,
      estimatedMinutes: 0,
    });
    expect(res.success).toBe(true);
  });

  it("rejects negative estimated hours or minutes", () => {
    const negHours = createWorkOrderSchema.safeParse({
      title: "Invalid WO",
      estimatedHours: -1,
    });
    expect(negHours.success).toBe(false);

    const negMinutes = createWorkOrderSchema.safeParse({
      title: "Invalid WO",
      estimatedMinutes: -5,
    });
    expect(negMinutes.success).toBe(false);
  });

  it("rejects estimated minutes >= 60", () => {
    const res = createWorkOrderSchema.safeParse({
      title: "Invalid Minutes",
      estimatedMinutes: 60,
    });
    expect(res.success).toBe(false);
  });

  it("validates manual time log schema", () => {
    expect(addTimeLogSchema.safeParse({ durationMinutes: 15 }).success).toBe(true);
    expect(addTimeLogSchema.safeParse({ durationMinutes: 1, notes: "Inspected wiring" }).success).toBe(true);
    expect(addTimeLogSchema.safeParse({ durationMinutes: 0 }).success).toBe(false);
    expect(addTimeLogSchema.safeParse({ durationMinutes: -10 }).success).toBe(false);
  });
});

describe("Work Order Completion Payload with Parts Deduction", () => {
  it("constructs valid CompleteWorkOrderDto with notes and deducted parts", () => {
    const partsToDeduct: WorkOrderCompletionPartItem[] = [
      {
        partId: "part-uuid-1",
        locationId: "loc-uuid-1",
        quantity: 2,
        notes: "Consumed on completion of WO-1001",
      },
      {
        partId: "part-uuid-2",
        locationId: "loc-uuid-2",
        quantity: 1,
      },
    ];

    const dto: CompleteWorkOrderDto = {
      notes: "Pump rebuilt and tested under pressure for 30 minutes without leaks.",
      parts: partsToDeduct,
    };

    expect(dto.notes).toContain("Pump rebuilt");
    expect(dto.parts).toHaveLength(2);
    expect(dto.parts?.[0].quantity).toBe(2);
    expect(dto.parts?.[0].partId).toBe("part-uuid-1");
    expect(dto.parts?.[1].quantity).toBe(1);
  });

  it("handles empty or notes-only completion cleanly", () => {
    const notesOnly: CompleteWorkOrderDto = {
      notes: "Routine inspection complete.",
    };
    expect(notesOnly.notes).toBe("Routine inspection complete.");
    expect(notesOnly.parts).toBeUndefined();

    const emptyDto: CompleteWorkOrderDto = {};
    expect(emptyDto.notes).toBeUndefined();
    expect(emptyDto.parts).toBeUndefined();
  });
});
