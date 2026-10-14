/**
 * @file AssetReadinessCard.tsx
 * @description Layer C: Asset Readiness and Fleet Availability component.
 * Replaces the wasteful 100% green donut with an informative operational health card:
 * - Direct availability percentage & status progress presentation
 * - Exact counts for Online, Offline, and Do Not Track equipment
 * - Segmented status visualization for multi-status fleets
 * Strictly adheres to design.md §59 asset status tokens:
 * - online: emerald (var(--success))
 * - offline_planned / offline_unplanned: muted (var(--muted-foreground))
 * - decommissioned: amber (var(--warning))
 */
"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import type { AssetStatusItem } from "../types";

interface AssetReadinessCardProps {
  data: AssetStatusItem[];
}

export function AssetReadinessCard({ data }: AssetReadinessCardProps) {
  const total = useMemo(() => data.reduce((acc, curr) => acc + curr.count, 0), [data]);

  const onlineCount = useMemo(
    () => data.find((d) => d.status === "online")?.count ?? 0,
    [data]
  );
  const offlineCount = useMemo(
    () =>
      data
        .filter((d) => d.status === "offline_planned" || d.status === "offline_unplanned")
        .reduce((acc, curr) => acc + curr.count, 0),
    [data]
  );
  const decommissionedCount = useMemo(
    () => data.find((d) => d.status === "decommissioned")?.count ?? 0,
    [data]
  );

  const availabilityRate = total > 0 ? Math.round((onlineCount / total) * 100) : 100;
  const offlineRate = total > 0 ? Math.round((offlineCount / total) * 100) : 0;
  const decommissionedRate = total > 0 ? Math.round((decommissionedCount / total) * 100) : 0;

  const statusSegments = [
    {
      id: "online",
      label: "Online & operational",
      count: onlineCount,
      percentage: availabilityRate,
      colorVar: "var(--success)",
      description: "Ready for scheduled or active production operations",
    },
    {
      id: "offline",
      label: "Offline / down",
      count: offlineCount,
      percentage: offlineRate,
      colorVar: "var(--muted-foreground)",
      description: "Undergoing repairs or awaiting return to service",
    },
    {
      id: "decommissioned",
      label: "Decommissioned",
      count: decommissionedCount,
      percentage: decommissionedRate,
      colorVar: "var(--warning)",
      description: "Retired or permanently removed from service",
    },
  ];

  return (
    <Card className="flex flex-col border border-border/80 bg-card rounded-lg">
      <CardHeader className="pb-3 border-b border-border/60">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-foreground">
              Asset readiness &amp; availability
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Operational capability and operational status across all facility machinery
            </CardDescription>
          </div>
          <Link
            href="/assets"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors font-medium"
          >
            <span>View assets</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-4">
        {/* Prominent Availability Metric Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-lg border border-border/60 bg-muted/20 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-success/10 text-success flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono tracking-tight text-foreground tabular-nums">
                  {availabilityRate}%
                </span>
                <span className="text-xs font-semibold text-success">
                  {availabilityRate === 100 ? "Full readiness" : "Reduced readiness"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {onlineCount} of {total} machines operational
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center font-mono text-xs">
            <span className="px-2.5 py-1 rounded bg-background border border-border text-foreground font-semibold tabular-nums">
              {total} total assets
            </span>
          </div>
        </div>

        {/* Segmented Status Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Operational segmentation</span>
            <span className="font-mono text-[11px] tabular-nums">
              {onlineCount} online · {offlineCount} offline
            </span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-muted/60">
            {statusSegments.map((segment) => {
              if (segment.count === 0) return null;
              return (
                <div
                  key={`seg-${segment.id}`}
                  className="h-full transition-all"
                  style={{
                    width: `${segment.percentage}%`,
                    backgroundColor: segment.colorVar,
                  }}
                  title={`${segment.label}: ${segment.count} (${segment.percentage}%)`}
                />
              );
            })}
          </div>
        </div>

        {/* Segment Breakdown Rows */}
        <div className="divide-y divide-border/40 pt-1">
          {statusSegments.map((seg) => (
            <div
              key={seg.id}
              className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.colorVar }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{seg.label}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{seg.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 ml-2">
                <span className="font-mono tabular-nums text-foreground font-semibold">
                  {seg.count}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground text-[11px] w-9 text-right">
                  {seg.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
