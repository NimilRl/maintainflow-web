/**
 * @file LaterToday.tsx
 * @description Side column: due-today work orders that are still ahead plus the next planned run,
 * as ONE time-ordered list. Work order and run data keep their own loading/error states (a failing
 * run call shows Retry without hiding the work orders). When everything is empty the column
 * collapses to one muted line instead of an empty card.
 */
"use client";

import { TODAY_COPY } from "../copy";
import type { TodayUpcomingRun, TodayWorkOrder } from "../types";
import { BlockEmpty } from "./BlockEmpty";
import { BlockError } from "./BlockError";
import { BlockSkeleton } from "./BlockSkeleton";
import { LaterTodayRow, type LaterItem } from "./LaterTodayRow";
import { TodayBlock } from "./TodayBlock";

export interface SourceState {
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

export interface LaterTodayProps {
  later: TodayWorkOrder[];
  /** Upcoming runs; undefined for views without plans (technician). */
  runs?: TodayUpcomingRun[];
  siteZone: string;
  siteToday: string;
  wo: SourceState;
  runState?: SourceState;
}

export function LaterToday({ later, runs, siteZone, siteToday, wo, runState }: LaterTodayProps) {
  const l = TODAY_COPY.later;
  const items: LaterItem[] = later
    .filter((w) => w.dueDate)
    .map((w) => ({ kind: "wo" as const, at: w.dueDate as string, id: w.id, woNumber: w.woNumber, title: w.title }));
  const next = runs?.[0];
  if (next) items.push({ kind: "run", at: next.at, planId: next.planId, title: next.title });
  items.sort((x, y) => new Date(x.at).getTime() - new Date(y.at).getTime());

  const loading = wo.isLoading || Boolean(runState?.isLoading);
  const runFailed = Boolean(runState?.isError);
  const settledEmpty = !loading && !wo.isError && !runFailed && items.length === 0;

  if (settledEmpty) {
    return (
      <section data-testid="today-list-later" aria-label={l.title} className="rounded-lg border border-dashed border-border">
        <BlockEmpty text={l.empty} />
      </section>
    );
  }

  return (
    <TodayBlock testId="today-list-later" title={l.title}>
      {wo.isError && <BlockError onRetry={wo.onRetry} isRetrying={wo.isFetching} />}
      {loading && items.length === 0 ? (
        <BlockSkeleton rows={2} />
      ) : (
        items.length > 0 && (
          <ul className="divide-y divide-border-subtle">
            {items.map((item) => (
              <LaterTodayRow key={item.kind === "wo" ? item.id : `${item.planId}-${item.at}`} item={item} siteZone={siteZone} siteToday={siteToday} />
            ))}
          </ul>
        )
      )}
      {runFailed && runState && (
        <div data-testid="today-list-upcoming" className="border-t border-border-subtle">
          <BlockError compact onRetry={runState.onRetry} isRetrying={runState.isFetching} />
        </div>
      )}
    </TodayBlock>
  );
}

export default LaterToday;
