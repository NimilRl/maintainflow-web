/**
 * @file TodayWorkOrderRow.tsx
 * @description One late work order in "Needs attention": WO number (mono), title (truncates),
 * priority chip (colour + icon + label), due date and lateness, all in the site zone.
 * Overdue rows: "Oct 4" + "2 days late". Late-today rows: "Due 9:00 AM". The whole row is the link.
 */
import Link from "next/link";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import { formatInZone, formatTime } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY, fill, lateText } from "../copy";
import { daysLate } from "../todayRules";
import type { SiteDayBounds, TodayWorkOrder } from "../types";

export interface TodayWorkOrderRowProps {
  wo: TodayWorkOrder;
  lateToday: boolean;
  bounds: SiteDayBounds;
  siteZone: string;
}

export function TodayWorkOrderRow({ wo, lateToday, bounds, siteZone }: TodayWorkOrderRowProps) {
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
        <span className="min-w-0 flex-1 basis-40 truncate text-sm text-foreground">{wo.title}</span>
        <PriorityBadge priority={wo.priority} />
        {!due ? (
          <span className="text-xs text-muted-foreground">{TODAY_COPY.attention.noDueDate}</span>
        ) : lateToday ? (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {fill(TODAY_COPY.attention.dueAt, { time: formatTime(due, siteZone) })}
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 text-xs">
            <span className="font-mono tabular-nums text-muted-foreground">{formatInZone(due, siteZone, "MMM d")}</span>
            <span className="font-medium text-danger">{lateText(daysLate(due, bounds, siteZone))}</span>
          </span>
        )}
      </Link>
    </li>
  );
}

export default TodayWorkOrderRow;
