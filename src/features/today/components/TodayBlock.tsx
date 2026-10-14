/**
 * @file TodayBlock.tsx
 * @description Frame for one Today list column: a heading and the body, with an optional footer
 * (e.g. "View all 12 overdue"). Each block owns its own loading, empty and error state.
 */
import type { ReactNode } from "react";

export interface TodayBlockProps {
  testId: string;
  title: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function TodayBlock({ testId, title, footer, children }: TodayBlockProps) {
  const headingId = `${testId}-heading`;
  return (
    <section id={testId} tabIndex={-1} data-testid={testId} aria-labelledby={headingId} className="overflow-hidden rounded-lg border border-border bg-card outline-none">
      <h2 id={headingId} className="border-b border-border px-4 py-2.5 text-sm font-semibold text-foreground">
        {title}
      </h2>
      {children}
      {footer && <div className="border-t border-border px-2 py-1">{footer}</div>}
    </section>
  );
}

export default TodayBlock;
