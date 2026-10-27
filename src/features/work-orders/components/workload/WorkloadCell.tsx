/**
 * @file WorkloadCell.tsx
 * @description Interactive grid cell displaying total estimated hours, work order count,
 * and a clear utilization indicator for a technician during a specific day/week.
 */
"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { WorkloadCellData } from "./workloadUtils";
import { getUtilizationStyles } from "./workloadUtils";

export interface WorkloadCellProps {
  cell: WorkloadCellData;
  technicianName: string;
  onClick: (cell: WorkloadCellData) => void;
  className?: string;
}

export function WorkloadCell({
  cell,
  technicianName,
  onClick,
  className = "",
}: WorkloadCellProps) {
  const styles = getUtilizationStyles(cell.status, cell.hours);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick(cell);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(cell)}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative flex flex-col justify-between p-2 rounded-lg border transition-all cursor-pointer select-none",
        "hover:shadow-2xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none min-h-[64px]",
        styles.bg,
        styles.border,
        className
      )}
      aria-label={`${technicianName}, ${cell.label}: ${cell.hours} hours across ${cell.workOrderCount} work orders (${cell.utilization}% capacity, status: ${cell.status})`}
    >
      {/* Top line: Hours + indicator dot */}
      <div className="flex items-center justify-between gap-1">
        <span className={cn("text-xs font-mono font-bold tabular-nums", styles.text)}>
          {cell.hours > 0 ? `${cell.hours}h` : "—"}
        </span>

        {cell.hours > 0 && (
          <span
            className={cn("w-2 h-2 rounded-full shrink-0", styles.indicator)}
            title={`Status: ${cell.status}`}
          />
        )}
      </div>

      {/* Bottom line: Work Orders count + Utilization % */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
        {cell.workOrderCount > 0 ? (
          <>
            <span className="font-mono tabular-nums">
              {cell.workOrderCount} {cell.workOrderCount === 1 ? "WO" : "WOs"}
            </span>
            {cell.capacity > 0 && (
              <span
                className={cn(
                  "font-mono font-medium tabular-nums px-1 rounded text-[9px]",
                  cell.status === "over" && "text-danger bg-danger/10 font-bold",
                  cell.status === "optimal" && "text-success bg-success/10 font-semibold"
                )}
              >
                {cell.utilization}%
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground/40 text-[10px]">Free</span>
        )}
      </div>
    </div>
  );
}

export default WorkloadCell;
