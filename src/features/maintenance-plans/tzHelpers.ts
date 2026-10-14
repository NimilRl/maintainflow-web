/**
 * @file tzHelpers.ts
 * @description Pure timezone-aware date and time manipulation helpers.
 * Built with @date-fns/tz (compatible with date-fns v4).
 * Follows rules.md: strictly typed, zero 'any', handles daylight saving and local clock preservation.
 */

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

export const DEFAULT_FALLBACK_TIMEZONE = "America/Detroit";

/**
 * Validates if a timezone string is a valid IANA timezone identifier.
 */
export function isValidIanaZone(zone?: string | null): boolean {
  if (!zone || typeof zone !== "string" || !zone.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: zone.trim() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves a safe IANA timezone, falling back to America/Detroit.
 */
export function resolveSafeTimezone(zone?: string | null): string {
  if (isValidIanaZone(zone)) {
    return (zone as string).trim();
  }
  return DEFAULT_FALLBACK_TIMEZONE;
}

/**
 * Combines a local calendar date ("YYYY-MM-DD" or Date) and a 24h clock time ("HH:mm")
 * in a specified IANA timezone, returning the corresponding UTC ISO string instant.
 *
 * Example:
 * toInstant("2030-01-02", "06:00", "America/Detroit") -> "2030-01-02T11:00:00.000Z"
 */
export function toInstant(
  localDate: string | Date,
  timeStr: string = "08:00",
  zone: string = DEFAULT_FALLBACK_TIMEZONE
): string {
  const safeZone = resolveSafeTimezone(zone);
  let year: number;
  let month: number; // 1-12
  let day: number;

  if (typeof localDate === "string") {
    const datePart = localDate.split("T")[0];
    const parts = datePart.split("-").map(Number);
    year = parts[0] || 2030;
    month = parts[1] || 1;
    day = parts[2] || 1;
  } else {
    const tzDate = new TZDate(localDate, safeZone);
    year = tzDate.getFullYear();
    month = tzDate.getMonth() + 1;
    day = tzDate.getDate();
  }

  const [hours, minutes] = (timeStr || "00:00").split(":").map((v) => Number(v) || 0);

  const tzDate = new TZDate(year, month - 1, day, hours, minutes, 0, 0, safeZone);
  return new Date(tzDate.getTime()).toISOString();
}

/**
 * Formats an ISO instant or Date in the specified timezone with date-fns format string.
 */

/**
 * Safely determines the browser locale. Falls back to en-US.
 */
export function getBrowserLocale(): string {
  return typeof navigator !== "undefined" && navigator.language ? navigator.language : "en-US";
}

/**
 * Formats time (e.g., "8:00 AM" or "08:00") according to the browser's locale.
 */
export function formatTime(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE,
  localeOverride?: string
): string {
  try {
    const safeZone = resolveSafeTimezone(zone);
    const dateObj = typeof iso === "string" ? new Date(iso) : iso;
    if (isNaN(dateObj.getTime())) return "–";

    return new Intl.DateTimeFormat(localeOverride || getBrowserLocale(), {
      timeZone: safeZone,
      timeStyle: "short",
    }).format(dateObj);
  } catch {
    return "–";
  }
}

export function formatInZone(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE,
  formatStr: string = "MMM d, yyyy, h:mm a"
): string {
  try {
    const safeZone = resolveSafeTimezone(zone);
    const dateObj = typeof iso === "string" ? new Date(iso) : iso;
    if (isNaN(dateObj.getTime())) return "–";
    const tzDate = new TZDate(dateObj, safeZone);
    return format(tzDate, formatStr);
  } catch {
    return "–";
  }
}

/**
 * Formats an occurrence with weekday, date and 24h time in timezone:
 * e.g. "Thu, Jan 3, 2030 · 06:00"
 */
export function formatInZoneWithWeekday(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE,
  localeOverride?: string
): string {
  const dateObj = typeof iso === "string" ? new Date(iso) : iso;
  if (isNaN(dateObj.getTime())) return "–";
  const datePart = formatInZone(iso, zone, "EEE, MMM d, yyyy");
  const timePart = formatTime(dateObj, zone, localeOverride);
  return `${datePart} · ${timePart}`;
}

/**
 * Returns the short timezone abbreviation (e.g. "EST", "EDT", "PST") for an instant in a timezone.
 */
export function getZoneAbbreviation(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE
): string {
  try {
    const safeZone = resolveSafeTimezone(zone);
    const dateObj = typeof iso === "string" ? new Date(iso) : iso;
    if (isNaN(dateObj.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: safeZone,
      timeZoneName: "short",
    }).formatToParts(dateObj);
    return parts.find((p) => p.type === "timeZoneName")?.value || "";
  } catch {
    return "";
  }
}

/**
 * Formats a date with local clock time and timezone abbreviation for table display:
 * e.g. "Jan 3, 2030, 6:00 AM EST"
 */
export function formatInZoneWithAbbr(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE,
  localeOverride?: string
): string {
  try {
    const safeZone = resolveSafeTimezone(zone);
    const dateObj = typeof iso === "string" ? new Date(iso) : iso;
    if (isNaN(dateObj.getTime())) return "–";

    const datePart = formatInZone(dateObj, safeZone, "MMM d, yyyy");
    const timePart = formatTime(dateObj, safeZone, localeOverride);
    const abbr = getZoneAbbreviation(dateObj, safeZone);

    return `${datePart}, ${timePart} ${abbr}`.trim();
  } catch {
    return "–";
  }
}

/**
 * Extracts "YYYY-MM-DD" in the target timezone for input[type="date"].
 */
export function getZoneDateStr(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE
): string {
  return formatInZone(iso, zone, "yyyy-MM-dd");
}

/**
 * Extracts "HH:mm" 24-hour clock in the target timezone for input[type="time"].
 */
export function getZoneTimeStr(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE
): string {
  return formatInZone(iso, zone, "HH:mm");
}

/**
 * Extracts 2-letter weekday code ("MO".."SU") for an instant in a target timezone.
 */
export function getWeekdayCodeFromIso(
  iso: string | Date,
  zone: string = DEFAULT_FALLBACK_TIMEZONE
): "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU" {
  try {
    const safeZone = resolveSafeTimezone(zone);
    const dateObj = typeof iso === "string" ? new Date(iso) : iso;
    const tzDate = new TZDate(dateObj, safeZone);
    const day = tzDate.getDay(); // 0 is Sunday
    const map: Array<"SU" | "MO" | "TU" | "WE" | "TH" | "FR" | "SA"> = [
      "SU",
      "MO",
      "TU",
      "WE",
      "TH",
      "FR",
      "SA",
    ];
    return map[day] || "MO";
  } catch {
    return "MO";
  }
}
