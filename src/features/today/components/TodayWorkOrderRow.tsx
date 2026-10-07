/**
 * @file TodayWorkOrderRow.tsx
 * @description One work order row on the Today page: WO number (mono), title,
 * priority chip, and due info in the site zone. Overdue rows show the due date and
 * "N days late" (danger color plus words); due-today rows show the due time.
 */
import Link from "next/link";
import { CalendarClock, TriangleAlert } from "lucide-react";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import { formatInZone, formatTime } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY, lateText } from "../copy";
import { daysLate } from "../todayRules";
import type { SiteDayBounds, TodayWorkOrder } from "../types";

export interface TodayWorkOrderRowProps {
  wo: TodayWorkOrder;
  kind: "overdue" | "today";
  bounds: SiteDayBounds;
  siteZone: string;
}

export function TodayWorkOrderRow({ wo, kind, bounds, siteZone }: TodayWorkOrderRowProps) {
  const due = wo.dueDate;
  return (
    <li>
      <Link
        href={`/work-orders/${wo.id}`}
        data-testid="today-wo-row"
        data-wo-id={wo.id}
        className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="font-mono text-xs tabular-nums text-muted-foreground">{wo.woNumber}</span>
        <span className="min-w-0 flex-1 truncate text-sm text-foreground">{wo.title}</span>
        <PriorityBadge priority={wo.priority} />
        {!due ? (
          <span className="text-xs text-muted-foreground">{TODAY_COPY.lists.noDueDate}</span>
        ) : kind === "overdue" ? (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <span className="font-mono tabular-nums text-muted-foreground">{formatInZone(due, siteZone, "MMM d")}</span>
            <span className="inline-flex items-center gap-1 font-medium text-danger">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              {lateText(daysLate(due, bounds, siteZone))}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-muted-foreground">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            {formatTime(due, siteZone)}
          </span>
        )}
      </Link>
    </li>
  );
}

export default TodayWorkOrderRow;
