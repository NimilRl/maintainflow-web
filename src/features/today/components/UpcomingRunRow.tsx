/**
 * @file UpcomingRunRow.tsx
 * @description One planned run on the Today page: plan title and the run's date and time
 * in the site zone (time follows the app's locale-based 12/24 hour format).
 * Links to the plans upcoming view, since runs have no detail page of their own.
 */
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { formatInZone, formatTime } from "@/features/maintenance-plans/tzHelpers";
import type { TodayUpcomingRun } from "../types";

export interface UpcomingRunRowProps {
  run: TodayUpcomingRun;
  siteZone: string;
}

export function UpcomingRunRow({ run, siteZone }: UpcomingRunRowProps) {
  return (
    <li>
      <Link
        href="/plans?view=upcoming&days=7"
        data-testid="today-run-row"
        data-plan-id={run.planId}
        className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <CalendarCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span data-testid="today-run-title" className="min-w-0 flex-1 truncate text-sm text-foreground">
          {run.title}
        </span>
        <span data-testid="today-run-when" className="font-mono text-xs tabular-nums text-muted-foreground">
          {formatInZone(run.at, siteZone, "EEE, MMM d")} {formatTime(run.at, siteZone)}
        </span>
      </Link>
    </li>
  );
}

export default UpcomingRunRow;
