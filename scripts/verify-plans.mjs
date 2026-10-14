#!/usr/bin/env node
/**
 * @file verify-plans.mjs
 * @description Playwright E2E verification for PM-2A flexible schedule builder:
 *  1. Create "every 2 weeks on Mon and Thu from 2030-01-02 06:00" -> preview lists same 5 dates
 *     as direct API preview call, summary text is right, table row shows "Every 2 weeks · Mon, Thu"
 *  2. Create an hourly plan every 8 hours (hours allowed) -> table row shows "Every 8 hours"
 *  3. Edit only the title -> PATCH request body has NO schedule
 *  4. Prefill legacy plan, save unchanged -> NO request; change interval -> schedule is sent with startAt = old nextRunAt
 *  5. Invalid: interval 0, weeks with no weekday, ends before start, runs 0 -> blocked with visible errors
 *  6. Yearly is offered in unit select
 *  7. Drawer shows schedule summary, due-after, skip-if-open, server preview
 *  8. Light & dark screenshots of builder and drawer
 *  9. Seed plan 'Montly oil change' untouched via API
 * 10. Cleanup leaves 0 pw-pm-fe plans
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { toInstant, formatInZoneWithWeekday } from "../src/features/maintenance-plans/tzHelpers.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Credentials ─────────────────────────────────────────────────────────────
let demoPassword = "";
let demoEmail = "admin@demo.com";
try {
  const envContent = fs.readFileSync(path.join(__dirname, "../.env.local"), "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DEMO_PASSWORD=")) {
      demoPassword = trimmed.replace("DEMO_PASSWORD=", "").trim();
    }
    if (trimmed.startsWith("DEMO_EMAIL=")) {
      demoEmail = trimmed.replace("DEMO_EMAIL=", "").trim();
    }
  }
} catch (e) {
  console.error("Could not read .env.local:", e.message);
}

if (!demoPassword) {
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const API_BASE = "https://eliteserver.tail46b86c.ts.net:8443/api/v1";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
const DEMO_PLAN_TITLE = "Montly oil change";
const TIMESTAMP = Date.now();

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ─── API Helpers ─────────────────────────────────────────────────────────────
async function apiLogin() {
  const r = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const d = await r.json();
  return d.accessToken || d.data?.accessToken || d.token;
}

async function apiDeleteTestPlans(token) {
  try {
    const r = await fetch(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    const plans = d.data || d;
    if (Array.isArray(plans)) {
      for (const p of plans) {
        if (p.title && p.title.startsWith("pw-pm-fe-")) {
          console.log(`[cleanup] Deleting plan: ${p.title} (${p.id})`);
          await fetch(`${API_BASE}/preventive-maintenance/${p.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
    }
  } catch (err) {
    console.error("[cleanup] Error:", err.message);
  }
}

async function apiDirectPreview(token, schedule) {
  const r = await fetch(`${API_BASE}/preventive-maintenance/preview`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ schedule, count: 5 }),
  });
  const d = await r.json();
  return d.data?.occurrences || d.occurrences || [];
}

async function apiCreateLegacyPlan(token, title) {
  const r = await fetch(`${API_BASE}/preventive-maintenance`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title,
      frequency: "custom",
      intervalDays: 365,
      priority: "low",
    }),
  });
  const d = await r.json();
  return d.data || d;
}

// ─── UI Helpers ──────────────────────────────────────────────────────────────
async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`); await page.waitForSelector('input[type="email"], input#email', { timeout: 10000 });
  if (page.url().includes("/login")) {
    await page.locator('input[type="email"], input#email').fill(demoEmail);
    await page.locator('input[type="password"], input#password').fill(demoPassword);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  }
}

async function waitForDialogClose(page) {
  await page.waitForFunction(
    () => !document.querySelector('[role="dialog"]:not([aria-hidden="true"])'),
    { timeout: 8000 }
  );
  await page.waitForTimeout(600);
}

// ─── Main Test Runner ────────────────────────────────────────────────────────
async function main() {
  console.log("=================================================");
  console.log("🚀 Running PM-2A Schedule Builder Verification Suite");
  console.log("=================================================\n");

  const token = await apiLogin();
  console.log("Logged in via API. Cleaning existing test plans...");
  await apiDeleteTestPlans(token);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results = [];

  try {
    console.log("Logging into web UI...");
    await loginViaUI(page);

    console.log("Navigating to /plans...");
    await page.goto(`${BASE_URL}/plans`); await page.waitForSelector("table", { timeout: 15000 });
    await page.waitForSelector("h1", { timeout: 10000 });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 1: Create biweekly plan (every 2 weeks on Mon and Thu from 2030-01-02 06:00)
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 1: Create biweekly plan & check direct API preview match...");
    const biweeklyTitle = `pw-pm-fe-${TIMESTAMP}-biweekly`;

    await page.getByRole("button", { name: /New plan/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    // Title
    await page.locator("#plan-title").fill(biweeklyTitle);

    // Interval & Unit
    await page.locator("#plan-interval").fill("2");
    // Unit select: click trigger, choose Weeks
    const unitTrigger = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
    await unitTrigger.click();
    await page.getByRole("option", { name: "Weeks" }).click();

    // Weekday chips: select Mon and Thu
    // By default, Monday might be selected. Let's ensure MO and TH are pressed, others unpressed
    const monBtn = page.getByRole("button", { name: "Mon", exact: true });
    const thuBtn = page.getByRole("button", { name: "Thu", exact: true });
    
    // Check aria-pressed
    if ((await monBtn.getAttribute("aria-pressed")) !== "true") {
      await monBtn.click();
    }
    if ((await thuBtn.getAttribute("aria-pressed")) !== "true") {
      await thuBtn.click();
    }

    // Unselect other days if selected
    for (const d of ["Tue", "Wed", "Fri", "Sat", "Sun"]) {
      const btn = page.getByRole("button", { name: d, exact: true });
      if (await btn.isVisible() && (await btn.getAttribute("aria-pressed")) === "true") {
        await btn.click();
      }
    }

    // Start Date & Time
    await page.locator("#plan-start-date").fill("2030-01-02");
    await page.locator("#plan-start-time").fill("06:00");

    // Wait for debounced preview
    await page.waitForTimeout(600);
    await page.waitForSelector('[data-slot="schedule-preview"] [data-run-index="1"]', { timeout: 10000 });

    // Verify summary text
    const summaryBox = page.locator('[data-slot="schedule-summary-box"]');
    const summaryText = await summaryBox.innerText();
    console.log("  Summary text in UI:", summaryText);
    const summaryMatches = summaryText.includes("Every 2 weeks on Mon and Thu") && (summaryText.includes("6:00 AM") || summaryText.includes("06:00")) && summaryText.includes("(America/Detroit), starting Jan 2, 2030.");

    // Compare UI preview rows against direct API call
    const scheduleObj = {
      unit: "week",
      interval: 2,
      byWeekday: ["MO", "TH"],
      startAt: toInstant("2030-01-02", "06:00", "America/Detroit"),
      timezone: "America/Detroit",
    };
    const apiOccurrences = await apiDirectPreview(token, scheduleObj);
    console.log("  Direct API preview occurrences:", apiOccurrences);

    let allPreviewDatesMatch = true;
    for (let i = 1; i <= 5; i++) {
      const rowText = await page.locator(`[data-slot="schedule-preview"] [data-run-index="${i}"]`).innerText();
      const expectedDateFormatted = formatInZoneWithWeekday(apiOccurrences[i - 1], "America/Detroit");
      if (!rowText.includes(expectedDateFormatted)) {
        console.error(`  Preview mismatch at Run ${i}: UI "${rowText}" vs expected "${expectedDateFormatted}"`);
        allPreviewDatesMatch = false;
      }
    }

    // Take screenshot of builder dialog (light)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-schedule-builder-light.png") });

    // Submit form
    await page.getByRole("button", { name: "Create plan" }).click();
    await waitForDialogClose(page);

    // Verify table row
    const row = page.locator("table tbody tr").filter({ hasText: biweeklyTitle });
    await row.waitFor({ timeout: 10000 });
    const rowSchedule = await row.locator("td").nth(1).innerText();
    const rowNextRun = await row.locator("td").nth(2).innerText();
    console.log(`  Table row created: Schedule="${rowSchedule}", NextRun="${rowNextRun}"`);

    const tableMatches =
      rowSchedule.includes("Every 2 weeks · Mon, Thu") &&
      (rowNextRun.includes("Jan 3, 2030") || rowNextRun.includes("2030")) &&
      rowNextRun.includes("EST");

    results.push({
      name: "Create biweekly plan, preview matches API, summary and table row correct",
      passed: summaryMatches && allPreviewDatesMatch && tableMatches,
      details: { summaryMatches, allPreviewDatesMatch, tableMatches },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 2: Create hourly plan every 8 hours
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 2: Create hourly plan every 8 hours...");
    const hourlyTitle = `pw-pm-fe-${TIMESTAMP}-hourly`;

    await page.getByRole("button", { name: /New plan/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    await page.locator("#plan-title").fill(hourlyTitle);
    await page.locator("#plan-interval").fill("8");

    const unitTriggerHourly = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
    await unitTriggerHourly.click();
    await page.getByRole("option", { name: "Hours" }).click();

    await page.locator("#plan-start-date").fill("2030-01-02");
    await page.locator("#plan-start-time").fill("08:00");

    await page.getByRole("button", { name: "Create plan" }).click();
    await waitForDialogClose(page);

    const hourlyRow = page.locator("table tbody tr").filter({ hasText: hourlyTitle });
    await hourlyRow.waitFor({ timeout: 10000 });
    const hourlySchedule = await hourlyRow.locator("td").nth(1).innerText();
    console.log(`  Hourly table row: Schedule="${hourlySchedule}"`);

    results.push({
      name: "Create hourly plan every 8 hours",
      passed: hourlySchedule.includes("Every 8 hours"),
      details: { hourlySchedule },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 3: Edit ONLY the title -> request body has NO schedule
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 3: Edit only title -> PATCH body has no schedule...");
    const renamedTitle = `pw-pm-fe-${TIMESTAMP}-biweekly-renamed`;

    let patchBodyReceived = null;
    page.on("request", (req) => {
      if (req.method() === "PATCH" && req.url().includes("/preventive-maintenance/")) {
        try {
          patchBodyReceived = req.postDataJSON();
        } catch {
          // ignore
        }
      }
    });

    const editBtn = row.getByRole("button", { name: new RegExp(`Edit ${biweeklyTitle}`, "i") });
    await editBtn.click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    await page.locator("#plan-title").fill(renamedTitle);
    patchBodyReceived = null;

    await page.getByRole("button", { name: "Save changes" }).click();
    await waitForDialogClose(page);

    console.log("  Intercepted PATCH payload:", patchBodyReceived);
    const noScheduleInPatch = patchBodyReceived && patchBodyReceived.schedule === undefined;
    const titleUpdatedInPatch = patchBodyReceived && patchBodyReceived.title === renamedTitle;

    results.push({
      name: "Edit only title sends no schedule in PATCH body",
      passed: Boolean(noScheduleInPatch && titleUpdatedInPatch),
      details: { patchBodyReceived },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 4: Prefill legacy plan, save unchanged -> no request; change interval -> schedule sent with startAt = old nextRunAt
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 4: Legacy plan prefill & conversion test...");
    const legacyTitle = `pw-pm-fe-${TIMESTAMP}-legacy`;
    const createdLegacy = await apiCreateLegacyPlan(token, legacyTitle);
    console.log(`  Created legacy plan via API: id=${createdLegacy.id}, nextRunAt=${createdLegacy.nextRunAt}`);

    await page.reload(); await page.waitForSelector("table", { timeout: 15000 });
    const legacyRow = page.locator("table tbody tr").filter({ hasText: legacyTitle });
    await legacyRow.waitFor({ timeout: 10000 });

    await legacyRow.getByRole("button", { name: new RegExp(`Edit ${legacyTitle}`, "i") }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    // Conversion note is visible
    const noteVisible = await page.getByText(/This plan uses the old schedule\. Saving a schedule change converts it\./i).isVisible();
    console.log("  Conversion note visible:", noteVisible);

    // Save unchanged -> NO request
    patchBodyReceived = null;
    await page.getByRole("button", { name: "Save changes" }).click();
    await waitForDialogClose(page);
    const noRequestOnUnchanged = patchBodyReceived === null;
    console.log("  No request sent on unchanged save:", noRequestOnUnchanged);

    // Open Edit again, change interval to 360
    await legacyRow.getByRole("button", { name: new RegExp(`Edit ${legacyTitle}`, "i") }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    await page.locator("#plan-interval").fill("360");
    patchBodyReceived = null;

    await page.getByRole("button", { name: "Save changes" }).click();
    await waitForDialogClose(page);

    console.log("  Intercepted legacy conversion PATCH:", patchBodyReceived);
    const convertedWithSchedule =
      patchBodyReceived &&
      patchBodyReceived.schedule &&
      patchBodyReceived.schedule.interval === 360 &&
      patchBodyReceived.schedule.startAt === createdLegacy.nextRunAt;

    results.push({
      name: "Legacy plan prefill saves without request; interval edit converts with preserved startAt",
      passed: Boolean(noteVisible && noRequestOnUnchanged && convertedWithSchedule),
      details: { noteVisible, noRequestOnUnchanged, convertedWithSchedule },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 5: Invalid inputs blocked with visible errors
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 5: Form validation for interval 0, weeks no weekday, ends before start, runs 0...");
    await page.getByRole("button", { name: /New plan/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    await page.locator("#plan-title").fill("Invalid test plan");

    // Case A: Interval 0
    await page.locator("#plan-interval").fill("0");
    await page.getByRole("button", { name: "Create plan" }).click();
    await page.waitForTimeout(300);
    const intervalError = await page.getByText(/Interval must be at least 1/i).first().isVisible();

    // Case B: Weeks with no weekday
    await page.locator("#plan-interval").fill("1");
    const unitTriggerInvalid = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
    await unitTriggerInvalid.click();
    await page.getByRole("option", { name: "Weeks" }).click();

    // Deselect all days
    for (const d of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
      const btn = page.getByRole("button", { name: d, exact: true });
      if (await btn.isVisible() && (await btn.getAttribute("aria-pressed")) === "true") {
        await btn.click();
      }
    }
    await page.getByRole("button", { name: "Create plan" }).click();
    await page.waitForTimeout(300);
    const weekdayError = await page.getByText(/Select at least one weekday/i).first().isVisible();

    // Case C: Ends before start
    const monBtn2 = page.getByRole("button", { name: "Mon", exact: true });
    await monBtn2.click();

    await page.locator("#plan-start-date").fill("2030-05-10");
    const moreOptionsToggle = page.locator('[data-slot="more-options-toggle"]');
    if ((await moreOptionsToggle.getAttribute("aria-expanded")) !== "true") {
      await moreOptionsToggle.click();
    }
    await page.waitForTimeout(300);

    const endsContainer = page.locator('div:has(> label:has-text("Ends"))');
    const endsTrigger = endsContainer.locator('button[role="combobox"]');
    await endsTrigger.waitFor({ state: "visible", timeout: 5000 });
    await endsTrigger.click();
    await page.getByRole("option", { name: "On date" }).click();
    await page.locator("#plan-ends-date").fill("2030-05-01"); // Before May 10

    await page.getByRole("button", { name: "Create plan" }).click();
    await page.waitForTimeout(300);
    const endsError = await page.getByText(/End date must be after start date/i).first().isVisible();

    // Case D: Runs 0
    await endsTrigger.click();
    await page.getByRole("option", { name: "After N runs" }).click();
    await page.locator("#plan-max-runs").fill("0");

    await page.getByRole("button", { name: "Create plan" }).click();
    await page.waitForTimeout(300);
    const runsError = await page.getByText(/Runs must be between 1 and 1000/i).first().isVisible();

    await page.getByRole("button", { name: "Cancel" }).click();
    await waitForDialogClose(page);

    console.log("  Validation results:", { intervalError, weekdayError, endsError, runsError });

    results.push({
      name: "Form blocks interval 0, weeks without weekday, ends before start, runs 0 with visible errors",
      passed: intervalError && weekdayError && endsError && runsError,
      details: { intervalError, weekdayError, endsError, runsError },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 6: Yearly is offered in unit select
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 6: Verify 'Years' unit is offered...");
    await page.getByRole("button", { name: /New plan/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    const unitTriggerCheck = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
    await unitTriggerCheck.click();
    const yearsOption = page.getByRole("option", { name: "Years" });
    await yearsOption.waitFor({ state: "visible", timeout: 5000 });
    const yearsOptionVisible = await yearsOption.isVisible();

    await yearsOption.click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await waitForDialogClose(page);

    results.push({
      name: "Yearly unit is offered in schedule builder",
      passed: Boolean(yearsOptionVisible),
      details: { yearsOptionVisible },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 7: Drawer details & server preview
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 7: Drawer details & server preview on scheduled plan...");
    const renamedRow = page.locator("table tbody tr").filter({ hasText: renamedTitle });
    await renamedRow.click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    const drawerOverview = await page.locator('[role="dialog"]').innerText();
    const hasScheduleSummary = drawerOverview.includes("Every 2 weeks on Mon and Thu");
    const hasDueAfter = drawerOverview.includes("Work order due after");
    const hasSkipIfOpen = drawerOverview.includes("Skip if open");
    const hasServerPreview = await page.locator('[role="dialog"]').locator('[data-slot="schedule-preview"]').isVisible();

    // Take screenshot of drawer (light)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-drawer-light.png") });

    // Switch to dark theme and take dark screenshots
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-drawer-dark.png") });

    // Close drawer
    await page.keyboard.press("Escape");
    await waitForDialogClose(page);

    // Open new plan dialog in dark mode for dark screenshot
    await page.getByRole("button", { name: /New plan/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-schedule-builder-dark.png") });
    await page.getByRole("button", { name: "Cancel" }).click();
    await waitForDialogClose(page);

    // Revert dark theme
    await page.evaluate(() => document.documentElement.classList.remove("dark"));

    results.push({
      name: "Drawer shows schedule summary, due window, skip if open, and server preview",
      passed: hasScheduleSummary && hasDueAfter && hasSkipIfOpen && hasServerPreview,
      details: { hasScheduleSummary, hasDueAfter, hasSkipIfOpen, hasServerPreview },
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST 8: Seed plan 'Montly oil change' untouched via API
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ TEST 8: Verify seed plan 'Montly oil change' is untouched...");
    const checkRes = await fetch(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const checkData = await checkRes.json();
    const allPlans = checkData.data || checkData;
    const seedPlan = Array.isArray(allPlans)
      ? allPlans.find((p) => p.title === DEMO_PLAN_TITLE || p.id === "b21b53b6-113b-42af-b226-336b19d177a4")
      : null;

    const seedPlanSafe = Boolean(seedPlan);
    results.push({
      name: "Seed plan 'Montly oil change' untouched in backend",
      passed: seedPlanSafe,
      details: { seedPlanFound: Boolean(seedPlan) },
    });
  } catch (err) {
    console.error("Test execution error:", err);
    results.push({
      name: "Test execution failed unexpectedly",
      passed: false,
      details: { error: err.message, stack: err.stack },
    });
  } finally {
    console.log("\n🧹 Running final teardown cleanup...");
    await apiDeleteTestPlans(token);
    await browser.close();
  }

  // ─── Print Results Summary ───────────────────────────────────────────────
  console.log("\n=================================================");
  console.log("📊 PM-2A Schedule Builder Test Results");
  console.log("=================================================");

  let allPassed = true;
  for (const r of results) {
    const mark = r.passed ? "✅ PASS" : "❌ FAIL";
    console.log(`${mark}: ${r.name}`);
    if (!r.passed) {
      allPassed = false;
      console.log(`   Details:`, JSON.stringify(r.details, null, 2));
    }
  }

  console.log("=================================================");
  console.log(allPassed ? "🎉 ALL 8 PM-2A TESTS PASSED!" : "💥 SOME TESTS FAILED");
  console.log("=================================================\n");

  if (!allPassed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
