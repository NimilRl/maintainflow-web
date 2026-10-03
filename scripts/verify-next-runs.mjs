#!/usr/bin/env node
/**
 * @file verify-next-runs.mjs
 * @description Unit tests for PM next runs computation:
 * - daily: +1 day
 * - weekly: +7 days
 * - monthly across Jan 31: rolls over to early March per native Date.setMonth
 * - custom: +N days
 */

import { computeNextRuns } from "../src/features/maintenance-plans/computeNextRuns.ts";

console.log("=================================================");
console.log("🧪 Testing PM computeNextRuns & stepNextDate");
console.log("=================================================\n");

let passed = true;

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    passed = false;
  } else {
    console.log(`✅ PASS: ${message}`);
  }
}

// 1. Daily test
const baseDaily = new Date("2026-10-01T10:00:00Z");
const dailyRuns = computeNextRuns({ frequency: "daily", baseDate: baseDaily, count: 5 });
assert(dailyRuns.length === 5, "Daily produces 5 dates");
assert(dailyRuns[0].toISOString() === "2026-10-02T10:00:00.000Z", "Daily run 1 is +1 day");
assert(dailyRuns[1].toISOString() === "2026-10-03T10:00:00.000Z", "Daily run 2 is +2 days");
assert(dailyRuns[4].toISOString() === "2026-10-06T10:00:00.000Z", "Daily run 5 is +5 days");

// 2. Weekly test
const baseWeekly = new Date("2026-10-01T10:00:00Z");
const weeklyRuns = computeNextRuns({ frequency: "weekly", baseDate: baseWeekly, count: 5 });
assert(weeklyRuns[0].toISOString() === "2026-10-08T10:00:00.000Z", "Weekly run 1 is +7 days");
assert(weeklyRuns[1].toISOString() === "2026-10-15T10:00:00.000Z", "Weekly run 2 is +14 days");

// 3. Monthly across Jan 31 test
const baseJan31 = new Date("2026-01-31T12:00:00Z");
const monthlyRuns = computeNextRuns({ frequency: "monthly", baseDate: baseJan31, count: 5 });
// 2026 is non-leap year (Feb has 28 days). Jan 31 + 1 month sets month to 1 (Feb),
// day 31 overflows Feb 28 by 3 days -> March 3!
assert(monthlyRuns[0].getUTCMonth() === 2, "Jan 31 + 1 month overflows to March (month index 2)");
assert(monthlyRuns[0].getUTCDate() === 3, "Jan 31 + 1 month day is March 3 in 2026");
console.log(`  Jan 31 run 1: ${monthlyRuns[0].toISOString()}`);
console.log(`  Jan 31 run 2: ${monthlyRuns[1].toISOString()}`);

// 4. Custom test (+30 days)
const baseCustom = new Date("2026-10-01T10:00:00Z");
const customRuns = computeNextRuns({ frequency: "custom", intervalDays: 30, baseDate: baseCustom, count: 5 });
assert(customRuns[0].toISOString().startsWith("2026-10-31"), "Custom 30 days run 1 is Oct 31");
assert(customRuns[1].getUTCMonth() === 10 && customRuns[1].getUTCDate() === 30, "Custom 30 days run 2 is Nov 30");

// 5. Drawer projection test (includeBaseDate = true: Run 1 equals stored nextRunAt)
const storedNextRun = new Date("2026-11-01T10:00:00Z");
const drawerRuns = computeNextRuns({
  frequency: "monthly",
  baseDate: storedNextRun,
  count: 5,
  includeBaseDate: true,
});
assert(drawerRuns.length === 5, "Drawer projection produces 5 dates");
assert(drawerRuns[0].toISOString() === "2026-11-01T10:00:00.000Z", "Drawer run 1 equals stored nextRunAt (Nov 1)");
assert(drawerRuns[1].toISOString() === "2026-12-01T10:00:00.000Z", "Drawer run 2 follows nextRunAt (+1 month = Dec 1)");
assert(drawerRuns[2].toISOString() === "2027-01-01T10:00:00.000Z", "Drawer run 3 follows nextRunAt (+2 months = Jan 1)");

if (passed) {
  console.log("\n🎉 All computeNextRuns tests PASSED!\n");
  process.exit(0);
} else {
  console.error("\n💥 Some computeNextRuns tests FAILED!\n");
  process.exit(1);
}
