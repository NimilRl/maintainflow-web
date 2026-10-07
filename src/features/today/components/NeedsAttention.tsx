/**
 * @file NeedsAttention.tsx
 * @description Main column of the Today page: late work orders grouped by lateness
 * ("Late 4+ days", "Late 1 to 3 days", "Late today"), at most 8 rows in total, then
 * "View all N overdue". Group counts show only when the data set is complete (cap rule).
 */
"use client";

import Link from "next/link";
import { TODAY_COPY, fill } from "../copy";
import { capGroups, groupLate } from "../lateGroups";
import { formatCount } from "../todayRules";
import type { SiteDayBounds, TodayCount, TodayWorkOrder } from "../types";
import { BlockEmpty } from "./BlockEmpty";
import { BlockError } from "./BlockError";
import { BlockSkeleton } from "./BlockSkeleton";
import { LateGroup } from "./LateGroup";
import { TodayBlock } from "./TodayBlock";

const MAX_ROWS = 8;

export interface NeedsAttentionProps {
  overdue: TodayWorkOrder[];
  lateToday: TodayWorkOrder[];
  overdueCount?: TodayCount;
  complete: boolean;
  bounds: SiteDayBounds;
  siteZone: string;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

export function NeedsAttention(props: NeedsAttentionProps) {
  const { overdue, lateToday, overdueCount, complete, bounds, siteZone } = props;
  const a = TODAY_COPY.attention;
  const groups = groupLate(overdue, lateToday, bounds, siteZone);
  const shown = capGroups(groups, MAX_ROWS);

  let body;
  if (props.isError) body = <BlockError onRetry={props.onRetry} isRetrying={props.isFetching} />;
  else if (props.isLoading) body = <BlockSkeleton rows={4} />;
  else if (shown.length === 0) body = <BlockEmpty text={a.empty} />;
  else {
    body = (
      <div className="space-y-1 pb-1">
        {shown.map((g) => (
          <LateGroup key={g.key} groupKey={g.key} rows={g.rows} bounds={bounds} siteZone={siteZone}
            total={complete ? groups.find((x) => x.key === g.key)?.rows.length : undefined} />
        ))}
      </div>
    );
  }

  const hasOverdue = overdueCount && !(overdueCount.kind === "exact" && overdueCount.value === 0);
  const footer = hasOverdue ? (
    <Link href="/work-orders" data-testid="today-overdue-all"
      className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {fill(a.viewAll, { count: formatCount(overdueCount) })}
    </Link>
  ) : undefined;

  return (
    <TodayBlock testId="today-list-overdue" title={a.title} footer={footer}>
      {body}
    </TodayBlock>
  );
}

export default NeedsAttention;
