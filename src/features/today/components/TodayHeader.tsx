/**
 * @file TodayHeader.tsx
 * @description Today page header: title ("Today" or "My work"), the long date in the
 * SITE time zone, the site name, and one calm context line ("3 overdue, 2 due today")
 * shown only when both numbers are exact and at least one is above zero.
 */
import { formatInZone } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY, contextLine } from "../copy";
import type { TodayCount } from "../types";

export interface TodayHeaderProps {
  title: string;
  now: Date;
  siteZone: string;
  siteName: string | null;
  overdue?: TodayCount;
  dueToday?: TodayCount;
}

export function TodayHeader({ title, now, siteZone, siteName, overdue, dueToday }: TodayHeaderProps) {
  const line =
    overdue?.kind === "exact" && dueToday?.kind === "exact"
      ? contextLine(overdue.value, dueToday.value)
      : "";

  return (
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="text-sm text-muted-foreground">
        <span data-testid="today-date">{formatInZone(now, siteZone, "EEEE, MMMM d, yyyy")}</span>
        <span aria-hidden="true">, </span>
        <span data-testid="today-site">{siteName ?? TODAY_COPY.noSite}</span>
      </p>
      {line && (
        <p data-testid="today-context" className="text-sm font-medium text-foreground">
          {line}
        </p>
      )}
    </header>
  );
}

export default TodayHeader;
