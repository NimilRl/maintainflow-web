/**
 * @file UpcomingAgenda.tsx
 * @description Agenda view displaying projected planned maintenance runs across a time horizon.
 * Features:
 * - From date picker (default: today in site timezone)
 * - Range presets: 7 / 30 / 90 days (default 30)
 * - Live search filter (plan title, asset name, assignee)
 * - Grouped by local calendar day in site timezone with Today / Tomorrow indicators
 * - Clickable row opening plan details drawer
 * - Truncation warning when items count reaches 500 or any plan reaches 100
 * - Footnote: "Times are shown in the site time zone."
 * - Loading, error with retry, and empty states
 * Follows rules.md: design tokens only, sentence case, zero 'any'.
 */
"use client";

import React, { useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Search,
  AlertTriangle,
  RotateCcw,
  CalendarCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DatePicker } from "@/components/shared/DatePicker";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import { EmptyState } from "@/components/states/EmptyState";
import { cn } from "@/lib/utils";
import { useUpcomingAgenda } from "../hooks/useUpcomingAgenda";
import type { UpcomingItem, PmPriority } from "../types";
import {
  formatInZone,
  formatTime,
  getZoneDateStr,
  toInstant,
} from "../tzHelpers";

export interface UpcomingAgendaProps {
  siteTimezone: string;
  onRowClick: (planId: string) => void;
  className?: string;
}

export function UpcomingAgenda({
  siteTimezone,
  onRowClick,
  className = "",
}: UpcomingAgendaProps) {
  const searchParams = useSearchParams();
  const urlFrom = searchParams?.get("from");
  const rawDays = Number(searchParams?.get("days"));
  const initialDays = ([7, 30, 90].includes(rawDays) ? rawDays : 30) as 7 | 30 | 90;

  // Default to today in site timezone
  const siteToday = useMemo(
    () => getZoneDateStr(new Date(), siteTimezone),
    [siteTimezone]
  );

  const [fromDate, setFromDate] = useState<string>(urlFrom || siteToday);
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(initialDays);
  const [searchQuery, setSearchQuery] = useState("");

  // Calculate UTC ISO range
  const { fromIso, toIso } = useMemo(() => {
    const validFrom = fromDate || siteToday;
    const fromStart = toInstant(validFrom, "00:00", siteTimezone);
    const toEnd = new Date(
      new Date(fromStart).getTime() + rangeDays * 86400 * 1000
    ).toISOString();
    return { fromIso: fromStart, toIso: toEnd };
  }, [fromDate, siteToday, rangeDays, siteTimezone]);

  const {
    upcomingItems,
    isLoading,
    isError,
    error,
    refetch,
  } = useUpcomingAgenda({ from: fromIso, to: toIso });

  // Detect server truncation limits (500 total or 100 per plan)
  const isTruncated = useMemo(() => {
    if (upcomingItems.length >= 500) return true;
    const planCounts: Record<string, number> = {};
    for (const item of upcomingItems) {
      planCounts[item.planId] = (planCounts[item.planId] || 0) + 1;
      if (planCounts[item.planId] >= 100) return true;
    }
    return false;
  }, [upcomingItems]);

  // Client-side search filtering
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return upcomingItems;
    return upcomingItems.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchAsset = Boolean(item.assetName?.toLowerCase().includes(q));
      const matchAssignee = Boolean(
        item.assignee &&
          `${item.assignee.firstName} ${item.assignee.lastName}`
            .toLowerCase()
            .includes(q)
      );
      return matchTitle || matchAsset || matchAssignee;
    });
  }, [upcomingItems, searchQuery]);

  // Group items by day in site timezone
  const dayGroups = useMemo(() => {
    const now = new Date();
    const todayKey = getZoneDateStr(now, siteTimezone);
    const tomorrowDate = new Date(now.getTime() + 86400 * 1000);
    const tomorrowKey = getZoneDateStr(tomorrowDate, siteTimezone);

    const groupsMap = new Map<string, { label: string; items: UpcomingItem[] }>();

    for (const item of filteredItems) {
      const dayKey = formatInZone(item.at, siteTimezone, "yyyy-MM-dd");
      if (!groupsMap.has(dayKey)) {
        const label = formatInZone(item.at, siteTimezone, "EEE, MMM d, yyyy");
        groupsMap.set(dayKey, { label, items: [] });
      }
      groupsMap.get(dayKey)!.items.push(item);
    }

    return Array.from(groupsMap.entries()).map(([dayKey, { label, items }]) => ({
      dayKey,
      label,
      isToday: dayKey === todayKey,
      isTomorrow: dayKey === tomorrowKey,
      items,
    }));
  }, [filteredItems, siteTimezone]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Controls Bar: From Date + Range Presets + Search Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between p-3.5 rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              From
            </span>
            <div className="w-[170px]">
              <DatePicker
                id="upcoming-from-date"
                value={fromDate}
                onChange={(val) => setFromDate(val || siteToday)}
                placeholder="Select date"
                clearable={false}
              />
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5">
            {([7, 30, 90] as const).map((days) => (
              <Button
                key={days}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRangeDays(days)}
                className={cn(
                  "h-7 px-2.5 text-xs font-medium rounded transition-all cursor-pointer",
                  rangeDays === days
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {days} days
              </Button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search upcoming runs…"
            className="pl-8 pr-8 h-8 text-xs bg-background"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
              aria-label="Clear search"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
      </div>

      {/* Truncation limit warning notice */}
      {isTruncated && (
        <div
          role="status"
          className="flex items-center gap-2 p-3 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs"
        >
          <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Showing the first runs only. Narrow the range to see more.</span>
        </div>
      )}

      {/* States Engine */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((g) => (
            <div key={g} className="space-y-2">
              <Skeleton className="h-5 w-36" />
              <div className="space-y-1.5">
                <Skeleton className="h-12 w-full rounded-md" />
                <Skeleton className="h-12 w-full rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-8 text-center rounded-lg border border-dashed border-danger/30 bg-card space-y-3">
          <AlertTriangle className="size-8 text-danger" />
          <h3 className="text-sm font-semibold text-foreground">
            Failed to load upcoming agenda
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm">
            {error instanceof Error ? error.message : "Unable to retrieve upcoming maintenance occurrences."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-1.5 text-xs cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Retry
          </Button>
        </div>
      ) : upcomingItems.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No planned maintenance in this range."
          description="Adjust the From date or extend the range to see upcoming scheduled runs."
        />
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 text-center rounded-lg border border-dashed border-border bg-card">
          <p className="text-xs text-muted-foreground">
            No upcoming runs match your search query.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearchQuery("")}
            className="mt-3 text-xs cursor-pointer"
          >
            Clear search
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {dayGroups.map((group) => (
            <div key={group.dayKey} className="space-y-2">
              {/* Day Header */}
              <div className="flex items-center gap-2">
                <CalendarDays className="size-3.5 text-muted-foreground" />
                <h3 className="text-xs font-semibold text-foreground">
                  {group.label}
                </h3>
                {group.isToday && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-section-work-tint text-section-work-fg border border-section-work-fg/20">
                    Today
                  </span>
                )}
                {group.isTomorrow && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border">
                    Tomorrow
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground ml-auto font-mono tabular-nums">
                  {group.items.length} {group.items.length === 1 ? "run" : "runs"}
                </span>
              </div>

              {/* Items List */}
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <div
                    key={`${item.planId}-${item.at}`}
                    onClick={() => onRowClick(item.planId)}
                    data-slot="agenda-item-row"
                    data-plan-id={item.planId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg border border-border bg-card hover:bg-muted/40 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* 24-hour mono time */}
                      <span className="font-mono tabular-nums text-xs font-semibold text-foreground bg-muted/60 px-2 py-1 rounded shrink-0 border border-border/50">
                        {formatTime(item.at, siteTimezone)}
                      </span>

                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-foreground block truncate group-hover:text-primary transition-colors">
                          {item.title}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                          {item.assetName ? (
                            <span className="truncate max-w-[200px]">
                              {item.assetName}
                            </span>
                          ) : (
                            <span>General maintenance</span>
                          )}
                          <span>•</span>
                          <span>
                            {item.assignee
                              ? `${item.assignee.firstName} ${item.assignee.lastName}`.trim()
                              : "Unassigned"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <PriorityBadge
                        priority={item.priority as PmPriority}
                        variant="compact"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Footnote */}
          <div className="pt-2 pb-4 text-center sm:text-left">
            <p className="text-xs text-muted-foreground">
              Times are shown in the site time zone.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default UpcomingAgenda;
