/**
 * @file UpcomingRunsBlock.tsx
 * @description "Next planned runs" on the Today page: the first 5 runs from
 * GET /preventive-maintenance/upcoming for the next 7 days, plus "View all".
 */
"use client";

import { TODAY_COPY } from "../copy";
import type { TodayUpcomingRun } from "../types";
import { BlockEmpty } from "./BlockEmpty";
import { BlockError } from "./BlockError";
import { BlockSkeleton } from "./BlockSkeleton";
import { TodayBlock } from "./TodayBlock";
import { UpcomingRunRow } from "./UpcomingRunRow";

const MAX_ROWS = 5;

export interface UpcomingRunsBlockProps {
  runs: TodayUpcomingRun[];
  siteZone: string;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

export function UpcomingRunsBlock({ runs, siteZone, isLoading, isError, isFetching, onRetry }: UpcomingRunsBlockProps) {
  const copy = TODAY_COPY.lists;

  let body;
  if (isError) {
    body = <BlockError onRetry={onRetry} isRetrying={isFetching} />;
  } else if (isLoading) {
    body = <BlockSkeleton />;
  } else if (runs.length === 0) {
    body = <BlockEmpty title={copy.upcomingEmptyTitle} text={copy.upcomingEmptyText} />;
  } else {
    body = (
      <ul className="divide-y divide-border/60">
        {runs.slice(0, MAX_ROWS).map((run) => (
          <UpcomingRunRow key={`${run.planId}-${run.at}`} run={run} siteZone={siteZone} />
        ))}
      </ul>
    );
  }

  return (
    <TodayBlock testId="today-list-upcoming" title={copy.upcoming} viewAllHref="/plans?view=upcoming&days=7">
      {body}
    </TodayBlock>
  );
}

export default UpcomingRunsBlock;
