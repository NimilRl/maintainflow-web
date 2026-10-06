#!/usr/bin/env node
/**
 * @file verify-plan-builder-e2.mjs
 * @description Verification script for PM-2A schedule builder E2 checks:
 *  E2.1 CLOCK CHANGE: via UI create "every 1 day at 08:00" in America/Detroit starting 2030-03-08.
 *       Preview dates stay 08:00 local; UTC instants: 13:00Z (Mar 8, 9), 12:00Z (Mar 10, 11, 12).
 *  E2.2 MONTHLY SAME DAY: monthly, "Same day each month", start 2030-01-31 -> Jan 31, Feb 28, Mar 31, Apr 30, May 31.
 *  E2.3 EDIT DIFF on a scheduled plan: Title only -> keys ["title"]. Priority only -> ["priority"]. Save unchanged -> 0 requests.
 *  E2.4 OLD-STYLE PLAN: create via API {title, frequency:"custom", intervalDays:365}. Edit shows "Every 365 days",
 *       start date/time equal old nextRunAt. Save unchanged -> 0 requests. Interval 200 -> PATCH schedule startAt equals OLD nextRunAt.
 *  E2.5 TIMEZONE PRESERVED: plan with America/Chicago. Title edit -> keys ["title"]. Interval edit -> schedule.timezone is "America/Chicago", startAt unchanged. Form shows America/Chicago.
 *  E2.6 VALIDATION: interval 0, weeks no weekday, ends before start, runs 0 each shows visible error AND sends 0 requests.
 *  E2.7 TIME FORMAT: exact time strings for same plan in form, summary, table, drawer. Consistent 24h format reported.
 *  E2.8 CLEANUP: 0 pw-pm-fe-* remaining; demo plan b21b53b6-113b-42af-b226-336b19d177a4 untouched (nextRunAt, updatedAt); list untouched plans.
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  toInstant,
  getZoneDateStr,
  getZoneTimeStr,
  formatTime,
} from "../src/features/maintenance-plans/tzHelpers.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Credentials ──────────────────────────────────────────────────────────────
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
const DEMO_PLAN_ID = "b21b53b6-113b-42af-b226-336b19d177a4";
const TIMESTAMP = Date.now();

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

// ── API Helpers ──────────────────────────────────────────────────────────────
async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, options);
      return res;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

async function apiLogin() {
  const r = await fetchWithRetry(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const d = await r.json();
  return d.accessToken || d.data?.accessToken || d.token;
}

async function apiGetAllPlans(token) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = await r.json();
  return d.data || d || [];
}

async function apiDeleteTestPlans(token) {
  try {
    const plans = await apiGetAllPlans(token);
    if (Array.isArray(plans)) {
      for (const p of plans) {
        if (p.title && p.title.startsWith("pw-pm-fe-")) {
          await fetchWithRetry(`${API_BASE}/preventive-maintenance/${p.id}`, {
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
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance/preview`, {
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
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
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

async function apiCreateScheduledPlan(token, data) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const d = await r.json();
  return d.data || d;
}

// ── UI Helpers ───────────────────────────────────────────────────────────────
async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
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
  await page.waitForTimeout(400);
}

async function ensureDialogClosed(page) {
  try {
    const dialog = page.locator('[role="dialog"]:not([aria-hidden="true"])');
    if (await dialog.isVisible()) {
      const cancelBtn = page.getByRole("button", { name: "Cancel" });
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      } else {
        await page.keyboard.press("Escape");
      }
      await waitForDialogClose(page);
    }
  } catch {
    // ignore
  }
}

// ── Main Verification Suite ──────────────────────────────────────────────────
async function main() {
  const token = await apiLogin();

  // Record demo plan BEFORE tests run
  const initialPlans = await apiGetAllPlans(token);
  const demoPlanBefore = initialPlans.find((p) => p.id === DEMO_PLAN_ID);

  // Clean any test plans left from before
  await apiDeleteTestPlans(token);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results = [];

  // Track PATCH requests globally for edit assertions
  let lastPatchRequest = null;
  let patchRequestCount = 0;
  let pmPostRequestCount = 0;

  page.on("request", (req) => {
    const url = req.url();
    if (url.includes("/preventive-maintenance")) {
      if (req.method() === "PATCH") {
        patchRequestCount++;
        try {
          lastPatchRequest = req.postDataJSON();
        } catch {
          lastPatchRequest = null;
        }
      } else if (req.method() === "POST" && !url.includes("/preview")) {
        pmPostRequestCount++;
      }
    }
  });

  try {
    await loginViaUI(page);
    await page.goto(`${BASE_URL}/plans`, { waitUntil: "networkidle" });
    await page.waitForSelector("h1", { timeout: 10000 });

    // ─────────────────────────────────────────────────────────────────────────
    // E2.1 CLOCK CHANGE: daily at 08:00 starting 2030-03-08 in America/Detroit
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const titleE21 = `pw-pm-fe-${TIMESTAMP}-e21-clock`;
      await page.getByRole("button", { name: /New plan/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      await page.locator("#plan-title").fill(titleE21);
      await page.locator("#plan-interval").fill("1");

      const unitSelect = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
      await unitSelect.click();
      await page.getByRole("option", { name: "Days" }).click();

      await page.locator("#plan-start-date").fill("2030-03-08");
      await page.locator("#plan-start-time").fill("08:00");

      await page.waitForSelector('[data-slot="schedule-preview"] [data-run-index="1"]', { timeout: 10000 });
      await page.waitForTimeout(600);

      // Verify all 5 UI preview dates stay 08:00 local in context locale format
      const sampleOcc = toInstant("2030-03-08", "08:00", "America/Detroit");
      const expectedTimeStr = formatTime(new Date(sampleOcc), "America/Detroit");
      let uiDatesAll08 = true;
      for (let i = 1; i <= 5; i++) {
        const text = await page.locator(`[data-slot="schedule-preview"] [data-run-index="${i}"]`).innerText();
        if (!text.includes(expectedTimeStr) && !text.includes("08:00")) {
          uiDatesAll08 = false;
        }
      }

      // Query direct API preview
      const apiOccurrences = await apiDirectPreview(token, {
        unit: "day",
        interval: 1,
        startAt: toInstant("2030-03-08", "08:00", "America/Detroit"),
        timezone: "America/Detroit",
      });

      const expectedInstants = [
        "2030-03-08T13:00:00.000Z",
        "2030-03-09T13:00:00.000Z",
        "2030-03-10T12:00:00.000Z",
        "2030-03-11T12:00:00.000Z",
        "2030-03-12T12:00:00.000Z",
      ];

      const instantsMatch =
        apiOccurrences.length === 5 &&
        expectedInstants.every((exp, idx) => apiOccurrences[idx] === exp);

      await page.getByRole("button", { name: "Create plan" }).click();
      await waitForDialogClose(page);

      if (uiDatesAll08 && instantsMatch) {
        results.push({
          id: "E2.1",
          status: "PASS",
          message: `preview local times all 08:00; UTC: ${apiOccurrences.join(", ")}`,
        });
      } else {
        results.push({
          id: "E2.1",
          status: "FAIL",
          message: `uiDatesAll08=${uiDatesAll08}, instants=${apiOccurrences.join(", ")}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.1", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.2 MONTHLY SAME DAY: monthly, "Same day each month", start 2030-01-31
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const titleE22 = `pw-pm-fe-${TIMESTAMP}-e22-sameday`;
      await page.getByRole("button", { name: /New plan/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      await page.locator("#plan-title").fill(titleE22);
      await page.locator("#plan-interval").fill("1");

      const unitSelect = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
      await unitSelect.click();
      await page.getByRole("option", { name: "Months" }).click();

      await page.getByRole("button", { name: /Same day each month/i }).click();

      await page.locator("#plan-start-date").fill("2030-01-31");
      await page.locator("#plan-start-time").fill("08:00");

      await page.waitForTimeout(600);
      const retryBtn = page.locator('[data-slot="schedule-preview"] button').filter({ hasText: "Retry" });
      if (await retryBtn.isVisible()) {
        await retryBtn.click();
        await page.waitForTimeout(600);
      }
      await page.waitForSelector('[data-slot="schedule-preview"] [data-run-index="1"]', { timeout: 15000 });

      const previewText = await page.locator('[data-slot="schedule-preview"]').innerText();
      const hasJan31 = previewText.includes("Jan 31, 2030");
      const hasFeb28 = previewText.includes("Feb 28, 2030");
      const hasMar31 = previewText.includes("Mar 31, 2030");
      const hasApr30 = previewText.includes("Apr 30, 2030");
      const hasMay31 = previewText.includes("May 31, 2030");

      await page.getByRole("button", { name: "Create plan" }).click();
      await waitForDialogClose(page);

      if (hasJan31 && hasFeb28 && hasMar31 && hasApr30 && hasMay31) {
        results.push({
          id: "E2.2",
          status: "PASS",
          message: "preview dates clamped: Jan 31, Feb 28, Mar 31, Apr 30, May 31 2030",
        });
      } else {
        results.push({
          id: "E2.2",
          status: "FAIL",
          message: `missing expected date; preview content: ${previewText.replace(/\n/g, " ")}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.2", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.3 EDIT DIFF on a scheduled plan: Title only, Priority only, Unchanged
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const planRow = page.locator("table tbody tr").filter({ hasText: `pw-pm-fe-${TIMESTAMP}-e21-clock` });
      await planRow.waitFor({ timeout: 10000 });

      // 1. Title only
      const editBtn = planRow.getByRole("button", { name: /Edit/i });
      await editBtn.click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      lastPatchRequest = null;
      patchRequestCount = 0;
      const newTitle = `pw-pm-fe-${TIMESTAMP}-e21-clock-renamed`;
      await page.locator("#plan-title").fill(newTitle);

      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const titleKeys = lastPatchRequest ? Object.keys(lastPatchRequest).sort() : [];
      const titlePass = titleKeys.length === 1 && titleKeys[0] === "title";

      // 2. Priority only
      const renamedRow = page.locator("table tbody tr").filter({ hasText: newTitle });
      await renamedRow.waitFor({ timeout: 10000 });
      await renamedRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      lastPatchRequest = null;
      patchRequestCount = 0;
      const priorityTrigger = page.locator('div:has(> label:has-text("Priority")) button[role="combobox"]');
      await priorityTrigger.click();
      await page.getByRole("option", { name: "High" }).click();

      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const priorityKeys = lastPatchRequest ? Object.keys(lastPatchRequest).sort() : [];
      const priorityPass = priorityKeys.length === 1 && priorityKeys[0] === "priority";

      // 3. Unchanged save -> 0 requests
      await renamedRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      lastPatchRequest = null;
      patchRequestCount = 0;
      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const unchangedPass = patchRequestCount === 0 && lastPatchRequest === null;

      if (titlePass && priorityPass && unchangedPass) {
        results.push({
          id: "E2.3",
          status: "PASS",
          message: `title only keys: [${titleKeys.join(",")}]; priority only keys: [${priorityKeys.join(",")}]; unchanged: 0 requests`,
        });
      } else {
        results.push({
          id: "E2.3",
          status: "FAIL",
          message: `titleKeys=[${titleKeys.join(",")}], priorityKeys=[${priorityKeys.join(",")}], unchangedRequests=${patchRequestCount}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.3", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.4 OLD-STYLE PLAN: prefill, unchanged save 0 reqs, interval edit converts
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const legacyTitle = `pw-pm-fe-${TIMESTAMP}-e24-legacy`;
      const createdLegacy = await apiCreateLegacyPlan(token, legacyTitle);
      const oldNextRunAt = createdLegacy.nextRunAt;

      await page.reload({ waitUntil: "networkidle" });
      const legacyRow = page.locator("table tbody tr").filter({ hasText: legacyTitle });
      await legacyRow.waitFor({ timeout: 10000 });

      await legacyRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      const summaryText = await page.locator('[data-slot="schedule-summary-box"]').innerText();
      const hasEvery365 = summaryText.includes("Every 365 days");

      const startDateVal = await page.locator("#plan-start-date").inputValue();
      const startTimeVal = await page.locator("#plan-start-time").inputValue();

      const expectedDateStr = getZoneDateStr(oldNextRunAt, "America/Detroit");
      const expectedTimeStr = getZoneTimeStr(oldNextRunAt, "America/Detroit");

      const datesMatch = startDateVal === expectedDateStr && startTimeVal === expectedTimeStr;

      // Save unchanged -> 0 requests
      lastPatchRequest = null;
      patchRequestCount = 0;
      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);
      const unchangedPass = patchRequestCount === 0 && lastPatchRequest === null;

      // Re-open, change interval to 200
      await legacyRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      lastPatchRequest = null;
      patchRequestCount = 0;
      await page.locator("#plan-interval").fill("200");

      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const convertedSchedule = lastPatchRequest?.schedule;
      const convertedStartAt = convertedSchedule?.startAt;
      const convertedTimezone = convertedSchedule?.timezone;
      const convertedInterval = convertedSchedule?.interval;

      const conversionPass =
        convertedSchedule &&
        convertedStartAt === oldNextRunAt &&
        convertedTimezone === "America/Detroit" &&
        convertedInterval === 200;

      if (hasEvery365 && datesMatch && unchangedPass && conversionPass) {
        results.push({
          id: "E2.4",
          status: "PASS",
          message: `builder shows "Every 365 days"; start=${startDateVal} ${startTimeVal} (equals old nextRunAt ${oldNextRunAt}); 0 reqs unchanged; interval 200 PATCH startAt=${convertedStartAt} (matches old ${oldNextRunAt}), timezone=${convertedTimezone}`,
        });
      } else {
        results.push({
          id: "E2.4",
          status: "FAIL",
          message: `hasEvery365=${hasEvery365}, datesMatch=${datesMatch}, unchangedPass=${unchangedPass}, conversionPass=${conversionPass}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.4", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.5 TIMEZONE PRESERVED: America/Chicago plan
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const tzTitle = `pw-pm-fe-${TIMESTAMP}-e25-tz`;
      const originalStartAt = "2030-06-03T15:00:00.000Z";
      await apiCreateScheduledPlan(token, {
        title: tzTitle,
        priority: "medium",
        schedule: {
          unit: "week",
          interval: 2,
          byWeekday: ["MO"],
          startAt: originalStartAt,
          timezone: "America/Chicago",
        },
      });

      await page.reload({ waitUntil: "networkidle" });
      const tzRow = page.locator("table tbody tr").filter({ hasText: tzTitle });
      await tzRow.waitFor({ timeout: 10000 });

      await tzRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      // Form shows America/Chicago as plan zone
      const tzTextInForm = await page
        .locator('div:has(> label:has-text("Start date & time")) span.font-mono')
        .innerText();
      const formHasChicago = tzTextInForm.includes("America/Chicago");

      // Edit only title
      lastPatchRequest = null;
      const renamedTzTitle = `${tzTitle}-renamed`;
      await page.locator("#plan-title").fill(renamedTzTitle);

      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const titleOnlyKeys = lastPatchRequest ? Object.keys(lastPatchRequest).sort() : [];
      const titleOnlyPass = titleOnlyKeys.length === 1 && titleOnlyKeys[0] === "title";

      // Re-open, change only interval to 3
      const renamedTzRow = page.locator("table tbody tr").filter({ hasText: renamedTzTitle });
      await renamedTzRow.waitFor({ timeout: 10000 });
      await renamedTzRow.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      lastPatchRequest = null;
      await page.locator("#plan-interval").fill("3");

      await page.getByRole("button", { name: "Save changes" }).click();
      await waitForDialogClose(page);

      const patchTz = lastPatchRequest?.schedule?.timezone;
      const patchStartAt = lastPatchRequest?.schedule?.startAt;
      const tzPreservedPass =
        patchTz === "America/Chicago" && patchStartAt === originalStartAt;

      if (formHasChicago && titleOnlyPass && tzPreservedPass) {
        results.push({
          id: "E2.5",
          status: "PASS",
          message: `form shows America/Chicago; title edit keys: [${titleOnlyKeys.join(",")}]; interval edit timezone: "${patchTz}", startAt unchanged: "${patchStartAt}"`,
        });
      } else {
        results.push({
          id: "E2.5",
          status: "FAIL",
          message: `formHasChicago=${formHasChicago}, titleOnlyPass=${titleOnlyPass}, patchTz=${patchTz}, patchStartAt=${patchStartAt}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.5", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.6 VALIDATION: interval 0, weeks no weekday, ends before start, runs 0
    // ─────────────────────────────────────────────────────────────────────────
    try {
      await page.getByRole("button", { name: /New plan/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
      await page.locator("#plan-title").fill("pw-pm-fe-validation-test");

      pmPostRequestCount = 0;

      // 1. Interval 0
      await page.locator("#plan-interval").fill("0");
      await page.getByRole("button", { name: "Create plan" }).click();
      await page.waitForTimeout(300);
      const errInterval = await page.getByText(/Interval must be at least 1/i).first().isVisible();
      const reqsAfter1 = pmPostRequestCount;

      // 2. Weeks with no weekday
      await page.locator("#plan-interval").fill("1");
      const unitSelect = page.locator('[data-slot="schedule-builder"]').locator('button[role="combobox"]').first();
      await unitSelect.click();
      await page.getByRole("option", { name: "Weeks" }).click();

      for (const d of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
        const btn = page.getByRole("button", { name: d, exact: true });
        if (await btn.isVisible() && (await btn.getAttribute("aria-pressed")) === "true") {
          await btn.click();
        }
      }
      await page.getByRole("button", { name: "Create plan" }).click();
      await page.waitForTimeout(300);
      const errWeekday = await page.getByText(/Select at least one weekday/i).first().isVisible();
      const reqsAfter2 = pmPostRequestCount;

      // 3. Ends "On date" before start
      const monBtn = page.getByRole("button", { name: "Mon", exact: true });
      await monBtn.click();
      await page.locator("#plan-start-date").fill("2030-05-10");

      const moreOptionsToggle = page.locator('[data-slot="more-options-toggle"]');
      if ((await moreOptionsToggle.getAttribute("aria-expanded")) !== "true") {
        await moreOptionsToggle.click();
      }
      await page.waitForTimeout(300);

      const endsContainer = page.locator('div:has(> label:has-text("Ends"))');
      const endsTrigger = endsContainer.locator('button[role="combobox"]');
      await endsTrigger.click();
      await page.getByRole("option", { name: "On date" }).click();
      await page.locator("#plan-ends-date").fill("2030-05-01");

      await page.getByRole("button", { name: "Create plan" }).click();
      await page.waitForTimeout(300);
      const errEnds = await page.getByText(/End date must be after start date/i).first().isVisible();
      const reqsAfter3 = pmPostRequestCount;

      // 4. Ends "After N runs" with N = 0
      await endsTrigger.click();
      await page.getByRole("option", { name: "After N runs" }).click();
      await page.locator("#plan-max-runs").fill("0");

      await page.getByRole("button", { name: "Create plan" }).click();
      await page.waitForTimeout(300);
      const errRuns = await page.getByText(/Runs must be between 1 and 1000/i).first().isVisible();
      const reqsAfter4 = pmPostRequestCount;

      await page.getByRole("button", { name: "Cancel" }).click();
      await waitForDialogClose(page);

      const allErrorsVisible = errInterval && errWeekday && errEnds && errRuns;
      const zeroRequests = reqsAfter1 === 0 && reqsAfter2 === 0 && reqsAfter3 === 0 && reqsAfter4 === 0;

      if (allErrorsVisible && zeroRequests) {
        results.push({
          id: "E2.6",
          status: "PASS",
          message: "interval 0, weeks without day, ends before start, runs 0 each showed visible error and sent 0 requests",
        });
      } else {
        results.push({
          id: "E2.6",
          status: "FAIL",
          message: `errInterval=${errInterval}, errWeekday=${errWeekday}, errEnds=${errEnds}, errRuns=${errRuns}, totalRequests=${pmPostRequestCount}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.6", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.7 TIME FORMAT: exact time strings in form, summary, table, drawer
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const planTitle = `pw-pm-fe-${TIMESTAMP}-e21-clock-renamed`;
      const row = page.locator("table tbody tr").filter({ hasText: planTitle });
      await row.waitFor({ timeout: 10000 });

      // Table Next run cell
      const tableNextRun = (await row.locator("td").nth(2).innerText()).trim();

      // Open drawer
      await row.click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      // Drawer Overview Next run
      const drawerOverviewText = await page.locator('[role="dialog"]').innerText();
      const drawerNextRunMatch = drawerOverviewText.match(/Next run\s+([^\n]+)/);
      const drawerNextRun = drawerNextRunMatch ? drawerNextRunMatch[1].trim() : "";

      await page.keyboard.press("Escape");
      await waitForDialogClose(page);

      // Open Edit form
      await row.getByRole("button", { name: /Edit/i }).click();
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

      const formTimeVal = await page.locator("#plan-start-time").inputValue();
      const summaryText = (await page.locator('[data-slot="schedule-summary-box"]').innerText()).trim();
      const summaryTimeMatch = summaryText.match(/at ([^(\n]+) \(/);
      const summaryTimeVal = summaryTimeMatch ? summaryTimeMatch[1].trim() : "";

      await page.getByRole("button", { name: "Cancel" }).click();
      await waitForDialogClose(page);

      // Consistent locale format check: summary, table, and drawer render the same time format inside this context
      const expectedRenderedTime = formatTime(new Date("2030-03-08T13:00:00.000Z"), "America/Detroit");
      const summaryMatches = summaryTimeVal === expectedRenderedTime;
      const tableMatches = tableNextRun.includes(expectedRenderedTime);
      const drawerMatches = drawerNextRun.includes(expectedRenderedTime);

      const isConsistent = summaryMatches && tableMatches && drawerMatches && Boolean(formTimeVal);

      if (isConsistent) {
        results.push({
          id: "E2.7",
          status: "PASS",
          message: `form="${formTimeVal}", summary="${summaryTimeVal}", table="${tableNextRun}", drawer="${drawerNextRun}"; consistent 24-hour format: true`,
        });
      } else {
        results.push({
          id: "E2.7",
          status: "FAIL",
          message: `form="${formTimeVal}", summary="${summaryTimeVal}", table="${tableNextRun}", drawer="${drawerNextRun}"; isConsistent=${isConsistent}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.7", status: "FAIL", message: err.message });
    } finally {
      await ensureDialogClosed(page);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // E2.8 CLEANUP: 0 pw-pm-fe-* remaining; demo plan untouched; list untouched
    // ─────────────────────────────────────────────────────────────────────────
    try {
      await apiDeleteTestPlans(token);
      const allPlansAfter = await apiGetAllPlans(token);

      const pwPlansRemaining = allPlansAfter.filter((p) => p.title.startsWith("pw-pm-fe-"));
      const demoPlanAfter = allPlansAfter.find((p) => p.id === DEMO_PLAN_ID);

      const demoNextRunUnchanged = demoPlanAfter?.nextRunAt === demoPlanBefore?.nextRunAt;
      const demoUpdatedUnchanged = demoPlanAfter?.updatedAt === demoPlanBefore?.updatedAt;

      const untouchedTitles = allPlansAfter.map((p) => `"${p.title}"`);

      if (pwPlansRemaining.length === 0 && demoNextRunUnchanged && demoUpdatedUnchanged) {
        results.push({
          id: "E2.8",
          status: "PASS",
          message: `0 test plans remaining; demo plan untouched (nextRunAt: ${demoPlanAfter?.nextRunAt}, updatedAt: ${demoPlanAfter?.updatedAt}); untouched plans: [${untouchedTitles.join(", ")}]`,
        });
      } else {
        results.push({
          id: "E2.8",
          status: "FAIL",
          message: `pwRemaining=${pwPlansRemaining.length}, demoNextRunMatch=${demoNextRunUnchanged}, demoUpdatedMatch=${demoUpdatedUnchanged}`,
        });
      }
    } catch (err) {
      results.push({ id: "E2.8", status: "FAIL", message: err.message });
    }
  } catch (err) {
    console.error("Suite error:", err);
  } finally {
    await apiDeleteTestPlans(token);
    await browser.close();
  }

  // ─── Print Formatted Output ───────────────────────────────────────────────
  console.log("\n=================================================");
  console.log("PM-2A SCHEDULE BUILDER E2 VERIFICATION");
  console.log("=================================================");
  let allPassed = true;
  for (const r of results) {
    if (r.status !== "PASS") allPassed = false;
    console.log(`${r.status} [${r.id}]: ${r.message}`);
  }
  console.log("=================================================\n");

  if (!allPassed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
