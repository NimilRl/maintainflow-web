/**
 * @file TodayHeader.tsx
 * @description Today page header: title ("Today" or "My work"), then the long date in the SITE
 * time zone and the site name. The overdue/due-today message lives in the hero, not here.
 */
import { formatInZone } from "@/features/maintenance-plans/tzHelpers";
import { TODAY_COPY } from "../copy";

export interface TodayHeaderProps {
  title: string;
  now: Date;
  siteZone: string;
  siteName: string | null;
}

export function TodayHeader({ title, now, siteZone, siteName }: TodayHeaderProps) {
  return (
    <header className="space-y-0.5">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="text-sm text-muted-foreground">
        <span data-testid="today-date">{formatInZone(now, siteZone, "EEEE, MMMM d, yyyy")}</span>
        <span aria-hidden="true">, </span>
        <span data-testid="today-site">{siteName ?? TODAY_COPY.noSite}</span>
      </p>
    </header>
  );
}

export default TodayHeader;
