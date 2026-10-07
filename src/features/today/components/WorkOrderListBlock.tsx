/**
 * @file WorkOrderListBlock.tsx
 * @description A Today list of work orders (Needs attention, Due today): at most 5 rows,
 * each linking to its detail page, plus "View all". Loading, empty and error are scoped here.
 */
"use client";

import type { SiteDayBounds, TodayWorkOrder } from "../types";
import { BlockEmpty } from "./BlockEmpty";
import { BlockError } from "./BlockError";
import { BlockSkeleton } from "./BlockSkeleton";
import { TodayBlock } from "./TodayBlock";
import { TodayWorkOrderRow } from "./TodayWorkOrderRow";

const MAX_ROWS = 5;

export interface WorkOrderListBlockProps {
  testId: string;
  title: string;
  kind: "overdue" | "today";
  rows: TodayWorkOrder[];
  emptyTitle: string;
  emptyText: string;
  bounds: SiteDayBounds;
  siteZone: string;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

export function WorkOrderListBlock(props: WorkOrderListBlockProps) {
  const { testId, title, kind, rows, emptyTitle, emptyText, bounds, siteZone } = props;

  let body;
  if (props.isError) {
    body = <BlockError onRetry={props.onRetry} isRetrying={props.isFetching} />;
  } else if (props.isLoading) {
    body = <BlockSkeleton />;
  } else if (rows.length === 0) {
    body = <BlockEmpty title={emptyTitle} text={emptyText} />;
  } else {
    body = (
      <ul className="divide-y divide-border/60">
        {rows.slice(0, MAX_ROWS).map((wo) => (
          <TodayWorkOrderRow key={wo.id} wo={wo} kind={kind} bounds={bounds} siteZone={siteZone} />
        ))}
      </ul>
    );
  }

  return (
    <TodayBlock testId={testId} title={title} viewAllHref="/work-orders">
      {body}
    </TodayBlock>
  );
}

export default WorkOrderListBlock;
