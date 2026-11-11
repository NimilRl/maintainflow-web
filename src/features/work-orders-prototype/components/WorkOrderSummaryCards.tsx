/**
 * @file WorkOrderSummaryCards.tsx
 * @description Summary metric cards for manufacturing work order status and health:
 * Total, Open, In Progress, Overdue, Completed, and Critical.
 * Supports quick-filtering when cards are clicked.
 */
"use client";

import React from "react";
import { isPast, parseISO } from "date-fns";
import {
  ClipboardList,
  Clock,
  Play,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PrototypeWorkOrder } from "../types";

export interface WorkOrderSummaryCardsProps {
  workOrders: PrototypeWorkOrder[];
  activeFilter?: string;
  onSelectFilter?: (filterType: "all" | "open" | "in_progress" | "overdue" | "completed" | "critical") => void;
}

export function WorkOrderSummaryCards({
  workOrders,
  activeFilter = "all",
  onSelectFilter,
}: WorkOrderSummaryCardsProps) {
  const total = workOrders.length;
  const openCount = workOrders.filter((wo) => wo.status === "open" || wo.status === "assigned").length;
  const inProgressCount = workOrders.filter((wo) => wo.status === "in_progress").length;
  const completedCount = workOrders.filter((wo) => wo.status === "closed" || wo.status === "completed_pending_review").length;
  const criticalCount = workOrders.filter((wo) => wo.priority === "critical").length;

  const overdueCount = workOrders.filter((wo) => {
    if (wo.status === "closed" || wo.status === "cancelled") return false;
    try {
      return isPast(parseISO(wo.dueDate));
    } catch {
      return false;
    }
  }).length;

  const cards = [
    {
      key: "all" as const,
      label: "Total Work Orders",
      count: total,
      icon: ClipboardList,
      iconColor: "text-foreground",
      bgHover: "hover:border-foreground/40",
      activeBorder: "border-primary ring-1 ring-primary",
    },
    {
      key: "open" as const,
      label: "Open / Assigned",
      count: openCount,
      icon: Clock,
      iconColor: "text-info",
      bgHover: "hover:border-info/50",
      activeBorder: "border-info ring-1 ring-info",
    },
    {
      key: "in_progress" as const,
      label: "In Progress",
      count: inProgressCount,
      icon: Play,
      iconColor: "text-progress",
      bgHover: "hover:border-progress/50",
      activeBorder: "border-progress ring-1 ring-progress",
    },
    {
      key: "overdue" as const,
      label: "Overdue",
      count: overdueCount,
      icon: AlertTriangle,
      iconColor: "text-danger",
      bgHover: "hover:border-danger/50",
      activeBorder: "border-danger ring-1 ring-danger",
    },
    {
      key: "completed" as const,
      label: "Completed",
      count: completedCount,
      icon: CheckCircle2,
      iconColor: "text-success",
      bgHover: "hover:border-success/50",
      activeBorder: "border-success ring-1 ring-success",
    },
    {
      key: "critical" as const,
      label: "Critical Priority",
      count: criticalCount,
      icon: AlertOctagon,
      iconColor: "text-danger",
      bgHover: "hover:border-danger/50",
      activeBorder: "border-danger ring-1 ring-danger",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeFilter === card.key;

        return (
          <Card
            key={card.key}
            onClick={() => onSelectFilter?.(card.key)}
            className={cn(
              "cursor-pointer transition-all duration-150 border bg-card select-none",
              card.bgHover,
              isActive && card.activeBorder
            )}
          >
            <CardContent className="p-3.5 flex flex-col justify-between h-full gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground line-clamp-1">
                  {card.label}
                </span>
                <Icon className={cn("w-4 h-4 shrink-0", card.iconColor)} />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tracking-tight text-foreground font-mono tabular-nums">
                  {card.count}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

