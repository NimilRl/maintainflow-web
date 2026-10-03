/**
 * @file verify-schedule-helpers.mjs
 * @description Unit tests for tzHelpers and scheduleSummary.
 * Runs in node environment to ensure zero drift and exact formatting.
 */

import assert from "node:assert";
import {
  toInstant,
  formatInZone,
  formatInZoneWithWeekday,
  formatInZoneWithAbbr,
  getZoneDateStr,
  getZoneTimeStr,
  getWeekdayCodeFromIso,
  isValidIanaZone,
  resolveSafeTimezone,
} from "../src/features/maintenance-plans/tzHelpers.ts";
import { formatScheduleSummary } from "../src/features/maintenance-plans/scheduleSummary.ts";

console.log("=================================================");
console.log("🧪 Testing tzHelpers & scheduleSummary Unit Suite");
console.log("=================================================\n");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(`   ${err.message}`);
    failed++;
  }
}

// ── 1. isValidIanaZone ──────────────────────────────────────────────
test("isValidIanaZone validates known and unknown zones", () => {
  assert.strictEqual(isValidIanaZone("America/Detroit"), true);
  assert.strictEqual(isValidIanaZone("America/New_York"), true);
  assert.strictEqual(isValidIanaZone("Europe/London"), true);
  assert.strictEqual(isValidIanaZone("UTC"), true);
  assert.strictEqual(isValidIanaZone("Invalid/Timezone"), false);
  assert.strictEqual(isValidIanaZone(""), false);
  assert.strictEqual(isValidIanaZone(null), false);
});

test("resolveSafeTimezone falls back safely", () => {
  assert.strictEqual(resolveSafeTimezone("America/Detroit"), "America/Detroit");
  assert.strictEqual(resolveSafeTimezone(""), "America/Detroit");
  assert.strictEqual(resolveSafeTimezone("Invalid/Zone"), "America/Detroit");
});

// ── 2. toInstant ────────────────────────────────────────────────────
test("toInstant winter Detroit (EST, UTC-5): 06:00 -> 11:00 UTC", () => {
  const instant = toInstant("2030-01-02", "06:00", "America/Detroit");
  assert.strictEqual(instant, "2030-01-02T11:00:00.000Z");
});

test("toInstant summer Detroit (EDT, UTC-4): 06:00 -> 10:00 UTC", () => {
  const instant = toInstant("2030-07-02", "06:00", "America/Detroit");
  assert.strictEqual(instant, "2030-07-02T10:00:00.000Z");
});

test("toInstant accepts Date object as input", () => {
  const d = new Date("2030-01-02T15:00:00Z");
  const instant = toInstant(d, "06:00", "America/Detroit");
  assert.strictEqual(instant, "2030-01-02T11:00:00.000Z");
});

// ── 3. formatInZone & zone extraction ──────────────────────────────
test("getZoneDateStr and getZoneTimeStr extract local clock parts", () => {
  const iso = "2030-01-02T11:00:00.000Z";
  assert.strictEqual(getZoneDateStr(iso, "America/Detroit"), "2030-01-02");
  assert.strictEqual(getZoneTimeStr(iso, "America/Detroit"), "06:00");
});

test("formatInZone formats iso with custom format string", () => {
  const iso = "2030-01-02T11:00:00.000Z";
  assert.strictEqual(
    formatInZone(iso, "America/Detroit", "yyyy-MM-dd HH:mm"),
    "2030-01-02 06:00"
  );
});

test("formatInZoneWithWeekday formats weekday and date and 24h time", () => {
  const iso = "2030-01-03T11:00:00.000Z";
  const formatted = formatInZoneWithWeekday(iso, "America/Detroit");
  assert.strictEqual(formatted, "Thu, Jan 3, 2030 · 06:00");
});

test("formatInZoneWithAbbr formats local date and time with zone abbreviation", () => {
  const iso = "2030-01-03T11:00:00.000Z";
  const formatted = formatInZoneWithAbbr(iso, "America/Detroit");
  assert.ok(formatted.includes("Jan 3, 2030"));
  assert.ok(formatted.includes("6:00 AM") || formatted.includes("06:00"));
  assert.ok(formatted.includes("EST"));
});

test("getWeekdayCodeFromIso returns accurate 2-letter day code", () => {
  const thursIso = "2030-01-03T11:00:00.000Z"; // Thursday in Detroit
  assert.strictEqual(getWeekdayCodeFromIso(thursIso, "America/Detroit"), "TH");

  const monIso = "2030-01-07T11:00:00.000Z"; // Monday in Detroit
  assert.strictEqual(getWeekdayCodeFromIso(monIso, "America/Detroit"), "MO");
});

// ── 4. formatScheduleSummary ───────────────────────────────────────
test("formatScheduleSummary: prompt example (every 2 weeks on Mon and Thu, maxRuns 12)", () => {
  const summary = formatScheduleSummary({
    unit: "week",
    interval: 2,
    byWeekday: ["MO", "TH"],
    startAt: "2030-10-10T10:00:00.000Z", // 06:00 in America/Detroit (EDT is UTC-4 in October)
    timezone: "America/Detroit",
    maxRuns: 12,
  });
  assert.strictEqual(
    summary,
    "Every 2 weeks on Mon and Thu at 06:00 (America/Detroit), starting Oct 10, 2030. Ends after 12 runs."
  );
});

test("formatScheduleSummary: compact table representation", () => {
  const compact = formatScheduleSummary(
    {
      unit: "week",
      interval: 2,
      byWeekday: ["MO", "TH"],
      startAt: "2030-10-10T10:00:00.000Z",
      timezone: "America/Detroit",
    },
    { compact: true }
  );
  assert.strictEqual(compact, "Every 2 weeks · Mon, Thu");
});

test("formatScheduleSummary: hourly plan", () => {
  const summary = formatScheduleSummary({
    unit: "hour",
    interval: 8,
    startAt: "2030-10-10T10:00:00.000Z",
    timezone: "America/Detroit",
  });
  assert.strictEqual(
    summary,
    "Every 8 hours at 06:00 (America/Detroit), starting Oct 10, 2030."
  );

  const compact = formatScheduleSummary(
    {
      unit: "hour",
      interval: 8,
      startAt: "2030-10-10T10:00:00.000Z",
    },
    { compact: true }
  );
  assert.strictEqual(compact, "Every 8 hours");
});

test("formatScheduleSummary: monthly with lastDay and ends on date", () => {
  const summary = formatScheduleSummary({
    unit: "month",
    interval: 1,
    monthlyMode: "lastDay",
    startAt: "2030-10-31T12:00:00.000Z", // 08:00 in Detroit
    timezone: "America/Detroit",
    endsAt: "2031-10-31T12:00:00.000Z",
  });
  assert.strictEqual(
    summary,
    "Every month on the last day of the month at 08:00 (America/Detroit), starting Oct 31, 2030. Ends on Oct 31, 2031."
  );

  const compact = formatScheduleSummary(
    {
      unit: "month",
      interval: 1,
      monthlyMode: "lastDay",
      startAt: "2030-10-31T12:00:00.000Z",
    },
    { compact: true }
  );
  assert.strictEqual(compact, "Every month · Last day");
});

test("formatScheduleSummary: single run end singularization", () => {
  const summary = formatScheduleSummary({
    unit: "day",
    interval: 1,
    startAt: "2030-01-01T13:00:00.000Z", // 08:00 in Detroit
    timezone: "America/Detroit",
    maxRuns: 1,
  });
  assert.strictEqual(
    summary,
    "Every day at 08:00 (America/Detroit), starting Jan 1, 2030. Ends after 1 run."
  );
});

console.log("\n=================================================");
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log("=================================================");

if (failed > 0) {
  process.exit(1);
}
