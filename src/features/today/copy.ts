/**
 * @file copy.ts
 * @description Today page copy. The strings live in the i18n files (src/i18n/messages/{en,fr,es}.json,
 * namespace "today"); the app renders English today, so this reads en.json directly.
 * `fill` replaces {placeholders}. Sentence case, no exclamation marks.
 */
import en from "@/i18n/messages/en.json";

export const TODAY_COPY = en.today;

/** Replaces {name} placeholders in a message. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}

/** "1 day late" / "3 days late". */
export function lateText(days: number): string {
  return days === 1 ? TODAY_COPY.attention.lateDay : fill(TODAY_COPY.attention.lateDays, { count: days });
}

/** Accessible label that always includes the number and its meaning. */
export function tileAriaLabel(display: string, label: string, meaning: string): string {
  const number = display.endsWith("+") ? `More than ${display.slice(0, -1)}` : display;
  return `${label}: ${number}. ${meaning}`;
}
