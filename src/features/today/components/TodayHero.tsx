/**
 * @file TodayHero.tsx
 * @description The one focal point of the Today page. With overdue work: the overdue count in
 * 32px mono (danger tone), the oldest work order as one fact, "N more due today", and a primary
 * "Start with WO-x" link. With nothing overdue: a calm success state that points at the first
 * due-today work order (button hidden when there is none). Numbers come from useTodayWorkOrders.
 */
"use client";

import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTime } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY, fill, lateText, tileAriaLabel } from "../copy";
import { daysLate, formatCount } from "../todayRules";
import type { SiteDayBounds, TodayCount, TodayWorkOrder } from "../types";
import { BlockError } from "./BlockError";
import { HeroDueToday } from "./HeroDueToday";

export interface TodayHeroProps {
  mine: boolean;
  overdueCount?: TodayCount;
  dueTodayCount?: TodayCount;
  oldest?: TodayWorkOrder;
  firstDueToday?: TodayWorkOrder;
  allDueTodayPast?: boolean;
  bounds: SiteDayBounds;
  siteZone: string;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

const startButton =
  "inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function TodayHero(props: TodayHeroProps) {
  const { mine, overdueCount, dueTodayCount, oldest, firstDueToday, allDueTodayPast, bounds, siteZone } = props;
  const h = TODAY_COPY.hero;
  const frame = "rounded-xl border p-5 md:p-6";

  if (props.isError && !overdueCount) {
    return (
      <section data-testid="today-hero" data-state="error" className={`${frame} border-border bg-card`}>
        <BlockError onRetry={props.onRetry} isRetrying={props.isFetching} />
      </section>
    );
  }
  if (props.isLoading || !overdueCount || !dueTodayCount) {
    return (
      <section data-testid="today-hero" data-state="loading" role="status" aria-label="Loading" className={`${frame} space-y-3 border-border bg-card`}>
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-11 w-40" />
      </section>
    );
  }

  const isClear = overdueCount.kind === "exact" && overdueCount.value === 0;
  const display = formatCount(overdueCount);
  const label = mine ? h.myOverdueLabel : h.overdueLabel;
  const meaning = overdueCount.kind === "capped"
    ? `${TODAY_COPY.stats.overdueTooltip} ${TODAY_COPY.cappedHint}` : TODAY_COPY.stats.overdueTooltip;

  if (isClear) {
    return (
      <section data-testid="today-hero" data-state="clear" className={`${frame} border-success/25 bg-success/5`}>
        <p data-testid="today-tile-overdue" data-count="0" className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
          <CircleCheck className="size-6 text-success" aria-hidden="true" />
          {h.clearTitle}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {firstDueToday?.dueDate
            ? fill(h.clearNextFocus, { wo: firstDueToday.woNumber, time: formatTime(firstDueToday.dueDate, siteZone) })
            : h.clearText}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          {firstDueToday && (
            <Link href={`/work-orders/${firstDueToday.id}`} className={startButton}>{fill(h.startWith, { wo: firstDueToday.woNumber })}</Link>
          )}
          <HeroDueToday count={dueTodayCount} afterOverdue={false} allPast={allDueTodayPast} />
        </div>
      </section>
    );
  }

  return (
    <section data-testid="today-hero" data-state="overdue" className={`${frame} border-danger/25 bg-danger/5`}>
      <div data-testid="today-tile-overdue" data-count={display} aria-label={tileAriaLabel(display, label, meaning)} title={meaning}
        className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {mine && <span className="w-full text-sm font-medium text-danger">{label}</span>}
        <span data-testid="today-tile-value" className="font-mono text-display font-semibold leading-none tabular-nums text-danger">{display}</span>
        {!mine && <span className="text-lg font-semibold text-foreground">{label}</span>}
      </div>
      {oldest?.dueDate && (
        <p data-testid="today-hero-fact" className="mt-2 text-sm text-foreground">
          {fill(h.oldestFact, { wo: oldest.woNumber, late: lateText(daysLate(oldest.dueDate, bounds, siteZone)) })}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        {oldest && (
          <Link href={`/work-orders/${oldest.id}`} data-testid="today-hero-start" className={startButton}>
            {fill(h.startWith, { wo: oldest.woNumber })}
          </Link>
        )}
        <HeroDueToday count={dueTodayCount} afterOverdue allPast={allDueTodayPast} />
      </div>
    </section>
  );
}

export default TodayHero;
