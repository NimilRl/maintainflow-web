/**
 * @file CostsOverTimeChart.tsx
 * @description Area chart showing monthly maintenance expenditure trajectory.
 * Displays spend evolution across historical months with peak month & monthly average.
 * Follows design.md: industrial precision, hairline borders, no heavy shadows.
 * Accessible: accompanied by summary statistics and accessible numbers.
 */
"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useIsMounted } from "../hooks/useIsMounted";
import type { CostOverTimeItem } from "../types";

interface CostsOverTimeChartProps {
  data: CostOverTimeItem[];
}

function formatMonthLabel(monthStr: string): string {
  if (!monthStr) return "";
  // Handles "YYYY-MM" (e.g. "2026-04")
  const parts = monthStr.split("-");
  if (parts.length === 2) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${months[monthIndex]} '${year.slice(2)}`;
    }
  }
  return monthStr;
}

function formatCurrencyPrecise(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function CostsOverTimeChart({ data }: CostsOverTimeChartProps) {
  const isMounted = useIsMounted();
  const total = useMemo(() => data.reduce((acc, curr) => acc + curr.total, 0), [data]);

  const { peakItem, average } = useMemo(() => {
    if (data.length === 0) {
      return { peakItem: null, average: 0 };
    }
    let max = data[0];
    for (const item of data) {
      if (item.total > max.total) {
        max = item;
      }
    }
    const avg = total / data.length;
    return { peakItem: max, average: avg };
  }, [data, total]);

  const formattedChartData = useMemo(() => {
    return data.map((item) => ({
      ...item,
      formattedMonth: formatMonthLabel(item.month),
    }));
  }, [data]);

  return (
    <Card className="flex flex-col border border-border/80 bg-card rounded-lg">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-foreground">
              Expenditure Over Time
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Monthly cost trend across all maintenance operations
            </CardDescription>
          </div>
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
            {formatCurrencyPrecise(total)} Total
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-2 flex-1 flex flex-col justify-between">
        {/* Area Chart Visualization */}
        <div className="h-[220px] w-full">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={formattedChartData}
                margin={{ top: 16, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--info)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--info)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                  opacity={0.6}
                />
                <XAxis
                  dataKey="formattedMonth"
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
                  cursor={{ stroke: "var(--info)", strokeWidth: 1, strokeDasharray: "2 2" }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as CostOverTimeItem & {
                        formattedMonth: string;
                      };
                      return (
                        <div className="rounded-lg border border-border bg-popover px-3 py-1.5 shadow-dropdown text-xs text-popover-foreground">
                          <p className="font-medium text-foreground">{item.formattedMonth}</p>
                          <p className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
                            {formatCurrencyPrecise(item.total)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="var(--info)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#costGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
              Loading chart...
            </div>
          )}
        </div>

        {/* Accessible Summary Strip */}
        <div className="mt-4 pt-3 border-t border-border/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-muted-foreground">Period Spend</span>
            <span className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
              {formatCurrencyPrecise(total)}
            </span>
          </div>

          <div className="flex flex-col items-center border-l sm:border-x border-border/60">
            <span className="text-[11px] text-muted-foreground">Monthly Avg</span>
            <span className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
              {formatCurrencyPrecise(average)}
            </span>
          </div>

          <div className="flex flex-col items-center border-t sm:border-t-0 border-border/60 pt-2 sm:pt-0">
            <span className="text-[11px] text-muted-foreground">Peak Month</span>
            <span className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
              {peakItem ? formatMonthLabel(peakItem.month) : "—"}
            </span>
          </div>

          <div className="flex flex-col items-center border-t sm:border-t-0 border-l border-border/60 pt-2 sm:pt-0">
            <span className="text-[11px] text-muted-foreground">Peak vs Avg</span>
            <span className="font-mono tabular-nums text-foreground font-semibold mt-0.5">
              {average > 0 && peakItem ? `${(peakItem.total / average).toFixed(1)}×` : "1.0×"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
