/**
 * @file MaintenancePulse.tsx
 * @description Layer A: Operational "Maintenance Pulse" cards.
 * Replaces generic KPI cards with 4 insight-driven summaries:
 * 1. Backlog Pressure (active/open counts & active percentage)
 * 2. Asset Readiness (availability rate & operational assets)
 * 3. Spend Concentration (total spend & dominant cost type)
 * 4. Spending Trajectory (peak spend month & peak-to-average comparison)
 * Per design.md: industrial precision styling, font-mono tabular numerals, design tokens only.
 */
import React from "react";
import { Clock, CheckCircle2, DollarSign, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AnalyticsSummary } from "../types";

interface MaintenancePulseProps {
  summary: AnalyticsSummary;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function MaintenancePulse({ summary }: MaintenancePulseProps) {
  const pulseCards = [
    {
      id: "backlog-pressure",
      title: "Backlog Pressure",
      primaryValue: `${summary.activeWorkOrders} Active`,
      primarySub: `(${summary.activeRate}% of total)`,
      supportingText: `${summary.openWorkOrders} open · ${summary.inProgressWorkOrders} in progress · ${summary.onHoldWorkOrders} on hold`,
      calloutBadge: `${summary.openRate}% open backlog`,
      icon: Clock,
      accentBg: "bg-info/10 text-info",
    },
    {
      id: "asset-readiness",
      title: "Asset Readiness",
      primaryValue: `${summary.assetOnlineRate}%`,
      primarySub: "Availability",
      supportingText: `${summary.onlineAssets} of ${summary.totalAssets} assets online`,
      calloutBadge: `${summary.offlineAssets} offline`,
      icon: CheckCircle2,
      accentBg: "bg-success/10 text-success",
    },
    {
      id: "spend-concentration",
      title: "Spend Concentration",
      primaryValue: formatCurrency(summary.totalCosts),
      primarySub: "Total logged",
      supportingText: `${summary.dominantCostType.label} leads at ${summary.dominantCostType.percentage}% (${formatCurrency(
        summary.dominantCostType.total
      )})`,
      calloutBadge: `${summary.dominantCostType.label} dominant`,
      icon: DollarSign,
      accentBg: "bg-success/10 text-success",
    },
    {
      id: "spending-trajectory",
      title: "Spending Trajectory",
      primaryValue: summary.peakSpendMonth.formattedMonth || "—",
      primarySub: "Peak month",
      supportingText: `${formatCurrency(summary.peakSpendMonth.total)} peak · ${summary.peakToAverageRatio}× period avg`,
      calloutBadge: `${formatCurrency(summary.monthlyAverageSpend)}/mo avg`,
      icon: TrendingUp,
      accentBg: "bg-primary/10 text-primary",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {pulseCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.id}
            className="p-4 border border-border/80 bg-card rounded-lg flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {card.title}
              </span>
              <div
                className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${card.accentBg}`}
                aria-hidden="true"
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-2xl font-bold font-mono tracking-tight text-foreground tabular-nums">
                  {card.primaryValue}
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  {card.primarySub}
                </span>
              </div>
              <p className="text-xs text-foreground/80 mt-1 font-medium truncate">
                {card.supportingText}
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Key Factor</span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted/80 text-foreground font-medium tabular-nums">
                {card.calloutBadge}
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
