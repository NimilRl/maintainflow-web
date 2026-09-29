/**
 * @file CostsByTypeChart.tsx
 * @description Bar chart and breakdown list for Maintenance Costs by Category.
 * Categories:
 * - labor: emerald (var(--success))
 * - parts: cyan (var(--info))
 * - other: amber (var(--warning))
 * Displays exact currency figures and relative percentages.
 * Accessible: accompanied by a complete summary list with currency numbers.
 */
"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useIsMounted } from "../hooks/useIsMounted";
import type { CostByTypeItem, FormattedCostItem } from "../types";

interface CostsByTypeChartProps {
  data: CostByTypeItem[];
}

const COST_TYPE_CONFIG: Record<string, { label: string; colorVar: string }> = {
  labor: { label: "Labor Costs", colorVar: "var(--success)" },
  parts: { label: "Parts & Materials", colorVar: "var(--info)" },
  other: { label: "Other / Fees", colorVar: "var(--warning)" },
};

function formatCurrencyPrecise(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function CostsByTypeChart({ data }: CostsByTypeChartProps) {
  const isMounted = useIsMounted();
  const total = useMemo(() => data.reduce((acc, curr) => acc + curr.total, 0), [data]);

  const formattedData = useMemo<FormattedCostItem[]>(() => {
    return data.map((item) => {
      const config = COST_TYPE_CONFIG[item.type] ?? {
        label: item.type.charAt(0).toUpperCase() + item.type.slice(1),
        colorVar: "var(--primary)",
      };
      const percentage = total > 0 ? Math.round((item.total / total) * 100) : 0;
      return {
        type: item.type,
        label: config.label,
        total: item.total,
        percentage,
        colorVar: config.colorVar,
      };
    });
  }, [data, total]);

  return (
    <Card className="flex flex-col border border-border/80 bg-card rounded-lg">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-foreground">
              Costs by Type
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Labor, inventory parts, and external expenditure
            </CardDescription>
          </div>
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
            {formatCurrencyPrecise(total)} Total
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-2 flex-1 flex flex-col justify-between">
        {/* Bar Chart Visualization */}
        <div className="h-[220px] w-full">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={formattedData}
                margin={{ top: 16, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                  opacity={0.6}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) => `$${val}`}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.3 }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as FormattedCostItem;
                      return (
                        <div className="rounded-lg border border-border bg-popover px-3 py-1.5 shadow-dropdown text-xs text-popover-foreground">
                          <p className="font-medium text-foreground">{item.label}</p>
                          <p className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
                            {formatCurrencyPrecise(item.total)} ({item.percentage}%)
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
                  {formattedData.map((entry) => (
                    <Cell key={`bar-${entry.type}`} fill={entry.colorVar} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
              Loading chart...
            </div>
          )}
        </div>

        {/* Accessible Breakdown List */}
        <div className="mt-4 pt-3 border-t border-border/60 divide-y divide-border/40">
          {formattedData.map((item) => (
            <div
              key={item.type}
              className="flex items-center justify-between py-1.5 text-xs"
            >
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
                  {formatCurrencyPrecise(item.total)}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground text-[11px] w-10 text-right">
                  {item.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
