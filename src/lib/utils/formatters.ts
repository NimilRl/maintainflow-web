/**
 * @file formatters.ts
 * @description Standard formatters for currency, dates, numbers, and durations across MaintainFlow.
 * Adheres to rules.md: strictly typed, zero 'any'.
 */
import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

/**
 * Formats a numeric amount to standard currency format (e.g. $1,250.00).
 */
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Formats a date string or timestamp into a readable standard format.
 */
export function formatDate(date?: string | number | Date | null, formatStr = "MMM d, yyyy"): string {
  if (!date) return "–";
  try {
    const parsedDate = typeof date === "string" ? parseISO(date) : new Date(date);
    if (!isValid(parsedDate) || isNaN(parsedDate.getTime())) return "–";
    return format(parsedDate, formatStr);
  } catch {
    return "–";
  }
}

/**
 * Formats a date relative to now (e.g. "3 days ago", "in 2 hours").
 */
export function formatRelativeTime(date?: string | number | Date | null): string {
  if (!date) return "–";
  try {
    const parsedDate = typeof date === "string" ? parseISO(date) : new Date(date);
    if (!isValid(parsedDate) || isNaN(parsedDate.getTime())) return "–";
    return formatDistanceToNow(parsedDate, { addSuffix: true });
  } catch {
    return "–";
  }
}

/**
 * Formats seconds into a human-readable duration (e.g. 1h 24m or 45s).
 */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}
