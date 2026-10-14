/**
 * @file LaterTodayRow.tsx
 * @description One row of "Later today": the time in the site zone (app's 12/24 hour format),
 * a small type marker (work order or planned run), and the WO number + title or the plan title.
 * A planned run that is not today also shows its date. The whole row is the link.
 */
import Link from "next/link";
import { CalendarCheck, ClipboardList } from "lucide-react";
import { formatInZone, formatTime, getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY } from "../copy";

export type LaterItem =
  | { kind: "wo"; at: string; id: string; woNumber: string; title: string }
  | { kind: "run"; at: string; planId: string; title: string };

export interface LaterTodayRowProps {
  item: LaterItem;
  siteZone: string;
  siteToday: string;
}

const rowClass =
  "flex min-h-11 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export function LaterTodayRow({ item, siteZone, siteToday }: LaterTodayRowProps) {
  const l = TODAY_COPY.later;
  if (item.kind === "wo") {
    return (
      <li>
        <Link href={`/work-orders/${item.id}`} data-testid="today-wo-row" data-wo-id={item.id} className={rowClass}>
          <span className="w-16 shrink-0 font-mono text-xs tabular-nums text-foreground">{formatTime(item.at, siteZone)}</span>
          <ClipboardList className="size-4 shrink-0 text-muted-foreground" aria-label={l.workOrder} />
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{item.woNumber}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{item.title}</span>
        </Link>
      </li>
    );
  }
  const otherDay = getZoneDateStr(item.at, siteZone) !== siteToday;
  return (
    <li>
      <Link href="/plans?view=upcoming&days=7" data-testid="today-run-row" data-plan-id={item.planId} className={rowClass}>
        <span data-testid="today-run-when" className="shrink-0 font-mono text-xs tabular-nums text-foreground">
          {otherDay ? `${formatInZone(item.at, siteZone, "EEE, MMM d")} ` : ""}{formatTime(item.at, siteZone)}
        </span>
        <CalendarCheck className="size-4 shrink-0 text-muted-foreground" aria-label={l.plannedRun} />
        <span data-testid="today-run-title" className="min-w-0 flex-1 truncate text-sm text-foreground">{item.title}</span>
        <span className="hidden text-xs text-muted-foreground sm:inline">{l.plannedRun}</span>
      </Link>
    </li>
  );
}

export default LaterTodayRow;
