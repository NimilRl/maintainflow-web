/**
 * @file MaintenancePlansTable.tsx
 * @description Composed table for Planned Maintenance schedules reusing DataTable<MaintenancePlan>.
 * Features:
 * - Plan (title + description line)
 * - Schedule ("Daily", "Weekly", "Monthly", "Every 10 days")
 * - Next run (mono date)
 * - Last run ("Never" if null, mono date)
 * - Asset name
 * - Assigned to (teammate name)
 * - Priority (compact badge)
 * - Active (switch toggle)
 * - Row actions: Edit, Delete
 * - Row click opens plan details drawer
 * Follows rules.md: design tokens only, mono tabular-nums, sentence case.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { CalendarCheck, Edit2, Trash2, MoreHorizontal, SkipForward, Play } from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import type { MaintenancePlan } from "../types";
import { formatScheduleSummary } from "../scheduleSummary";
import { formatInZoneWithAbbr } from "../tzHelpers";

export interface MaintenancePlansTableProps {
  plans: MaintenancePlan[];
  isLoading?: boolean;
  onEdit: (plan: MaintenancePlan) => void;
  onDelete: (plan: MaintenancePlan) => void;
  onToggle: (plan: MaintenancePlan) => Promise<void>;
  onRunNow?: (plan: MaintenancePlan) => void;
  onSkipNext?: (plan: MaintenancePlan) => void;
  onRowClick?: (plan: MaintenancePlan) => void;
  emptyState?: React.ReactNode;
  pagination?: React.ReactNode;
  canManage?: boolean;
  className?: string;
}

function formatMonoDate(dateStr?: string | null, fallback = "–") {
  if (!dateStr) {
    return <span className="text-muted-foreground">{fallback}</span>;
  }
  try {
    return (
      <span className="font-mono tabular-nums text-xs text-muted-foreground">
        {format(new Date(dateStr), "MMM d, yyyy")}
      </span>
    );
  } catch {
    return <span className="text-muted-foreground">{fallback}</span>;
  }
}

export function MaintenancePlansTable({
  plans,
  isLoading = false,
  onEdit,
  onDelete,
  onToggle,
  onRunNow,
  onSkipNext,
  onRowClick,
  emptyState,
  pagination,
  canManage = true,
  className = "",
}: MaintenancePlansTableProps) {
  const columns = useMemo<ColumnDef<MaintenancePlan>[]>(
    () => [
      {
        id: "plan",
        header: "Plan",
        sortable: true,
        cell: (row) => (
          <div className="flex items-start gap-2.5 min-w-[220px]">
            <div className="size-7 rounded bg-section-work-tint flex items-center justify-center shrink-0 mt-0.5 text-section-work-fg border border-section-work-fg/20">
              <CalendarCheck className="size-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-foreground text-xs block truncate">
                {row.title}
              </span>
              {row.description && (
                <span className="text-[11px] text-muted-foreground block truncate max-w-[280px]">
                  {row.description}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        id: "schedule",
        header: "Schedule",
        sortable: true,
        cell: (row) => {
          let label = "–";
          if (row.schedule) {
            label = formatScheduleSummary(row.schedule, { compact: true });
          } else {
            label =
              row.frequency === "daily"
                ? "Every day"
                : row.frequency === "weekly"
                ? "Every week"
                : row.frequency === "monthly"
                ? "Every month"
                : `Every ${row.intervalDays || 1} days`;
          }
          return <span className="text-xs font-medium text-foreground">{label}</span>;
        },
      },
      {
        id: "nextRun",
        header: "Next run",
        sortable: true,
        cell: (row) => {
          if (!row.isActive) {
            return (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-muted text-muted-foreground">
                Paused
              </span>
            );
          }
          if (row.nextRunAt === null && (row.schedule?.maxRuns || row.schedule?.endsAt)) {
            return (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-muted text-muted-foreground">
                Finished
              </span>
            );
          }
          if (!row.nextRunAt) {
            return <span className="text-xs text-muted-foreground font-mono">–</span>;
          }
          return (
            <span className="text-xs text-foreground font-mono tabular-nums">
              {formatInZoneWithAbbr(row.nextRunAt, row.schedule?.timezone)}
            </span>
          );
        },
      },
      {
        id: "lastRun",
        header: "Last run",
        sortable: true,
        cell: (row) => formatMonoDate(row.lastRunAt, "Never"),
      },
      {
        id: "asset",
        header: "Asset",
        cell: (row) => (
          <span className="text-xs text-muted-foreground truncate block max-w-[140px]">
            {row.asset ? row.asset.name : "–"}
          </span>
        ),
      },
      {
        id: "assignee",
        header: "Assigned to",
        cell: (row) => (
          <span className="text-xs text-muted-foreground truncate block max-w-[140px]">
            {row.assignee ? `${row.assignee.firstName} ${row.assignee.lastName}` : "–"}
          </span>
        ),
      },
      {
        id: "priority",
        header: "Priority",
        cell: (row) => <PriorityBadge priority={row.priority} variant="compact" />,
      },
      {
        id: "active",
        header: "Active",
        cell: (row) => (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center"
          >
            <Switch
              checked={row.isActive}
              onCheckedChange={() => onToggle(row)}
              disabled={!canManage}
              aria-label={row.isActive ? "Deactivate plan" : "Activate plan"}
            />
          </div>
        ),
      },
      ...(canManage
        ? [
            {
              id: "actions",
              header: "",
              className: "w-[100px] text-right",
              cell: (row: MaintenancePlan) => {
                const canRunNow = Boolean(row.isActive);
                const runNowTooltip = !row.isActive
                  ? "Plan is paused"
                  : "Run plan now";

                const canSkip = Boolean(row.isActive && row.nextRunAt);
                const skipTooltip = !row.isActive
                  ? "Plan is paused"
                  : !row.nextRunAt
                  ? "Plan has no scheduled runs remaining"
                  : "Skip the next scheduled run";

                return (
                  <div
                    className="flex items-center justify-end gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
                      onClick={() => onEdit(row)}
                      aria-label={`Edit ${row.title}`}
                    >
                      <Edit2 className="size-3.5" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className="inline-flex items-center justify-center size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                        aria-label={`Actions for ${row.title}`}
                      >
                        <MoreHorizontal className="size-3.5" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => onRunNow?.(row)}
                            disabled={!canRunNow}
                            title={runNowTooltip}
                            className="gap-2 cursor-pointer text-xs"
                          >
                            <Play className="size-3.5" />
                            <span>Run now</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onSkipNext?.(row)}
                            disabled={!canSkip}
                            title={skipTooltip}
                            className="gap-2 cursor-pointer text-xs"
                          >
                            <SkipForward className="size-3.5" />
                            <span>Skip next run</span>
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-danger cursor-pointer"
                      onClick={() => onDelete(row)}
                      aria-label={`Delete ${row.title}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                );
              },
            },
          ]
        : []),
    ],
    [canManage, onEdit, onDelete, onToggle, onRunNow, onSkipNext]
  );

  return (
    <DataTable
      columns={columns}
      data={plans}
      isLoading={isLoading}
      onRowClick={onRowClick}
      emptyState={emptyState}
      pagination={pagination}
      className={className}
    />
  );
}

export default MaintenancePlansTable;
