/**
 * @file WorkOrdersStatusDistribution.tsx
 * @description Layer C: Horizontal status distribution and pipeline visualization.
 * Replaces the work order donut with directly comparable horizontal bars.
 * Allows instant visual comparison of backlog (open vs in progress vs on hold vs complete vs cancelled).
 * Strictly adheres to design.md §56 status tokens:
 * - open: cyan (var(--info))
 * - in_progress: slate (var(--primary))
 * - on_hold: amber (var(--warning))
 * - complete: emerald (var(--success))
 * - cancelled: muted (var(--muted-foreground))
 */
"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import type { WoStatusItem, FormattedStatusItem } from "../types";

interface WorkOrdersStatusDistributionProps {
  data: WoStatusItem[];
}

const STATUS_CONFIG: Record<
  string,
  { label: string; colorVar: string; filterParam: string }
> = {
  open: { label: "Open Backlog", colorVar: "var(--info)", filterParam: "open" },
  in_progress: { label: "In Progress", colorVar: "var(--primary)", filterParam: "in_progress" },
  on_hold: { label: "On Hold", colorVar: "var(--warning)", filterParam: "on_hold" },
  complete: { label: "Completed", colorVar: "var(--success)", filterParam: "complete" },
  cancelled: { label: "Cancelled", colorVar: "var(--muted-foreground)", filterParam: "cancelled" },
};

export function WorkOrdersStatusDistribution({ data }: WorkOrdersStatusDistributionProps) {
  const total = useMemo(() => data.reduce((acc, curr) => acc + curr.count, 0), [data]);

  const formattedItems = useMemo<
    (FormattedStatusItem & { filterParam: string })[]
  >(() => {
    // Preserve intentional operational sequence: open -> in_progress -> on_hold -> complete -> cancelled
    const desiredOrder = ["open", "in_progress", "on_hold", "complete", "cancelled"];
    
    return desiredOrder.map((statusKey) => {
      const match = data.find((d) => d.status === statusKey);
      const count = match ? match.count : 0;
      const config = STATUS_CONFIG[statusKey] ?? {
        label: statusKey,
        colorVar: "var(--muted-foreground)",
        filterParam: statusKey,
      };
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

      return {
        status: statusKey,
        label: config.label,
        count,
        percentage,
        colorVar: config.colorVar,
        filterParam: config.filterParam,
      };
    });
  }, [data, total]);

  return (
    <Card className="flex flex-col border border-border/80 bg-card rounded-lg">
      <CardHeader className="pb-3 border-b border-border/60">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-foreground">
              Work Order Status Pipeline
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Direct count comparison across backlog, active execution, and resolution
            </CardDescription>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded bg-muted text-foreground font-semibold tabular-nums">
            {total} Total Orders
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-4">
        {/* Cumulative Stacked Bar at Top */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Pipeline Distribution</span>
            <span className="font-mono text-[11px] tabular-nums">100% Volume</span>
          </div>
          <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-muted/60">
            {formattedItems.map((item) => {
              if (item.count === 0) return null;
              return (
                <div
                  key={`seg-${item.status}`}
                  className="h-full transition-all"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.colorVar,
                  }}
                  title={`${item.label}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
          </div>
        </div>

        {/* Individual Status Rows with Direct Horizontal Comparison */}
        <div className="divide-y divide-border/40">
          {formattedItems.map((item) => (
            <div
              key={item.status}
              className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.colorVar }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-foreground">{item.label}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums text-foreground font-semibold">
                    {item.count}
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground text-[11px] w-9 text-right">
                    {item.percentage}%
                  </span>
                  <Link
                    href={`/work-orders?status=${item.filterParam}`}
                    className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded hover:bg-muted"
                    title={`View ${item.label} in Work Orders`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Proportional track */}
              <div className="w-full h-1.5 rounded-full bg-muted/50 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.colorVar,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
