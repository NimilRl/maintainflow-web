/**
 * @file HeroDueToday.tsx
 * @description The calm second line of the hero: "2 more due today" (or "2 due today" when
 * nothing is overdue). Links to the work orders list (no URL filter exists for due today).
 * Zero renders as "Nothing else due today" in muted text.
 */
import { TODAY_COPY, tileAriaLabel } from "../copy";
import { formatCount } from "../todayRules";
import type { TodayCount } from "../types";

export interface HeroDueTodayProps {
  count: TodayCount;
  afterOverdue: boolean;
  allPast?: boolean;
}

export function HeroDueToday({ count, afterOverdue, allPast }: HeroDueTodayProps) {
  const h = TODAY_COPY.hero;
  if (count.kind === "exact" && count.value === 0) {
    return (
      <span data-testid="today-tile-due-today" data-count="0" className="text-sm text-muted-foreground">
        {h.nothingDueToday}
      </span>
    );
  }
  const display = formatCount(count);
  let word: string;
  if (allPast) {
    word = count.kind === "exact" && count.value === 1 ? "was due earlier today" : "were due earlier today";
  } else {
    word = afterOverdue ? h.moreDueToday : h.dueToday;
  }

  const targetHref = allPast ? "#today-group-lateToday" : "#today-list-later";
  const meaning = count.kind === "capped"
    ? `${TODAY_COPY.stats.dueTodayTooltip} ${TODAY_COPY.cappedHint}` : TODAY_COPY.stats.dueTodayTooltip;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const targetId = targetHref.slice(1);
    const target = document.getElementById(targetId);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
      target.focus();
    }
  };

  return (
    <a
      href={targetHref}
      onClick={handleClick}
      data-testid="today-tile-due-today"
      data-count={display}
      aria-label={tileAriaLabel(display, word, meaning)}
      title={meaning}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span data-testid="today-tile-value" className="font-mono font-semibold tabular-nums">{display}</span>
      <span>{word}</span>
    </a>
  );
}

export default HeroDueToday;
