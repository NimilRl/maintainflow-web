/**
 * @file TodayBlock.tsx
 * @description Card frame for one Today list: heading, optional count, a "View all" link,
 * and the body. Each block owns its own loading, empty and error state.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { TODAY_COPY } from "../copy";

export interface TodayBlockProps {
  testId: string;
  title: string;
  viewAllHref: string;
  children: ReactNode;
}

export function TodayBlock({ testId, title, viewAllHref, children }: TodayBlockProps) {
  const headingId = `${testId}-heading`;
  return (
    <section
      data-testid={testId}
      aria-labelledby={headingId}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <h2 id={headingId} className="text-sm font-semibold text-foreground">
          {title}
        </h2>
        <Link
          href={viewAllHref}
          aria-label={`${TODAY_COPY.viewAll}: ${title.toLowerCase()}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
        >
          {TODAY_COPY.viewAll}
        </Link>
      </div>
      {children}
    </section>
  );
}

export default TodayBlock;
