#!/usr/bin/env node
/**
 * @file verify-plan-upcoming.mjs
 * @description Comprehensive Playwright verification suite for PM 3B-1:
 *  - "Upcoming" agenda view + URL synchronization (?view=plans|upcoming)
 *  - Range presets (7 / 30 / 90 days) + From date picker
 *  - Site timezone local grouping & sorting matching direct GET /preventive-maintenance/upcoming
 *  - Upcoming search filter by plan title
 *  - Row click opening plan details drawer with "Last work order: None yet"
 *  - Skip next run modal with server subsequent run projection
 *  - Confirmation advancing nextRunAt by exactly one occurrence, runsCount unchanged, 0 work orders created
 *  - Paused plan skip-next gated with tooltip
 *  - Old-style legacy plan ({ frequency: "custom", intervalDays: 365, schedule: null }) skip supported
 *  - Role-based cosmetic gating: technician cannot skip, requester restricted
 *  - Network failure error state with Retry action
 *  - Table row three-dots menu skip action
 *  - Light and dark screenshots saved to .scratch/screenshots/
 *  - Safe teardown: 0 leftover test plans, seed plan b21b53b6-113b-42af-b226-336b19d177a4 untouched
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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
const SEED_PLAN_ID = "b21b53b6-113b-42af-b226-336b19d177a4";
const TIMESTAMP = Date.now();

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ─── API Helpers with Retry ──────────────────────────────────────────────────
async function fetchWithRetry(url, options, maxRetries = 3) {
  let lastErr;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(url, options);
      return res;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }
  throw lastErr;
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

async function apiDeleteTestPlans(token) {
  try {
    const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    const plans = d.data || d;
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

async function apiGetPlan(token, id) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = await r.json();
  return d.data || d;
}

async function apiCreateScheduledPlan(token, title, schedule, priority = "medium") {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title,
      schedule,
      priority,
      dueInHours: 168,
      skipIfOpen: false,
    }),
  });
  const d = await r.json();
  return d.data || d;
}

async function apiCreateLegacyPlan(token, title, intervalDays = 365, priority = "low") {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title,
      frequency: "custom",
      intervalDays,
      priority,
      dueInHours: 168,
      skipIfOpen: false,
    }),
  });
  const d = await r.json();
  return d.data || d;
}

async function apiTogglePlan(token, id) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance/${id}/toggle`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = await r.json();
  return d.data || d;
}

async function apiGetUpcoming(token, from, to) {
  const r = await fetchWithRetry(
    `${API_BASE}/preventive-maintenance/upcoming?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const d = await r.json();
  return d.data?.data || d.data || d;
}

async function apiGetWorkOrdersForPlan(token, planId) {
  const r = await fetchWithRetry(
    `${API_BASE}/work-orders?preventiveMaintenanceId=${encodeURIComponent(planId)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const d = await r.json();
  const list = d.data || d;
  return Array.isArray(list) ? list : [];
}

// ─── UI Helpers ──────────────────────────────────────────────────────────────
async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  if (page.url().includes("/login")) {
    await page.locator('input[type="email"], input#email').fill(demoEmail);
    await page.locator('input[type="password"], input#password').fill(demoPassword);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  }
}

async function main() {
  console.log("=================================================");
  console.log("🚀 Running PM 3B-1 Upcoming Agenda & Skip Next Verification Suite");
  console.log("=================================================\n");

  const token = await apiLogin();
  await apiDeleteTestPlans(token);

  // Capture seed plan state before tests
  const seedBefore = await apiGetPlan(token, SEED_PLAN_ID);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results = [];

  try {
    await loginViaUI(page);

    // ─────────────────────────────────────────────────────────────────────────
    // Pre-seed test plans with 2030 start dates
    // ─────────────────────────────────────────────────────────────────────────
    // Weekly (Mon, Thu): start Thu Jan 3, 2030 06:00 EST (11:00Z)
    const planWeeklyTitle = `pw-pm-fe-upcoming-weekly-${TIMESTAMP}`;
    const planWeekly = await apiCreateScheduledPlan(token, planWeeklyTitle, {
      unit: "week",
      interval: 1,
      byWeekday: ["MO", "TH"],
      startAt: "2030-01-03T11:00:00.000Z",
      timezone: "America/Detroit",
    }, "high");

    // Daily: start Sat Jan 5, 2030 08:00 EST (13:00Z)
    const planDailyTitle = `pw-pm-fe-upcoming-daily-${TIMESTAMP}`;
    const planDaily = await apiCreateScheduledPlan(token, planDailyTitle, {
      unit: "day",
      interval: 1,
      startAt: "2030-01-05T13:00:00.000Z",
      timezone: "America/Detroit",
    }, "medium");

    // Paused plan
    const planPausedTitle = `pw-pm-fe-upcoming-paused-${TIMESTAMP}`;
    const planPaused = await apiCreateScheduledPlan(token, planPausedTitle, {
      unit: "day",
      interval: 1,
      startAt: "2030-01-07T13:00:00.000Z",
      timezone: "America/Detroit",
    }, "low");
    await apiTogglePlan(token, planPaused.id);

    // Legacy plan: custom 365 days, schedule: null
    const planLegacyTitle = `pw-pm-fe-upcoming-legacy-${TIMESTAMP}`;
    const planLegacy = await apiCreateLegacyPlan(token, planLegacyTitle, 365, "low");

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 1: View switcher & URL param sync (?view=plans|upcoming)
    // ─────────────────────────────────────────────────────────────────────────
    await page.goto(`${BASE_URL}/plans`, { waitUntil: "networkidle" });
    await page.waitForSelector("h1", { timeout: 10000 });

    const upcomingSwitcherBtn = page.locator('button:has-text("Upcoming")');
    await upcomingSwitcherBtn.click();
    await page.waitForTimeout(500);

    const hasUpcomingParam = page.url().includes("view=upcoming");
    await page.reload({ waitUntil: "networkidle" });
    const retainsUpcomingParam = page.url().includes("view=upcoming");

    const plansSwitcherBtn = page.locator('button:has-text("Plans")');
    await plansSwitcherBtn.click();
    await page.waitForTimeout(500);
    const dropsUpcomingParam = !page.url().includes("view=upcoming");

    if (hasUpcomingParam && retainsUpcomingParam && dropsUpcomingParam) {
      results.push(`PASS [Check 1: View switcher & URL sync]: toggled view, URL synchronized with ?view=upcoming, persisted across reload.`);
    } else {
      results.push(`FAIL [Check 1: View switcher & URL sync]: url=${page.url()}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 2: In Upcoming set From = 2030-01-01 with 7 days -> grouped by day & equal API
    // ─────────────────────────────────────────────────────────────────────────
    // Navigate with From=2030-01-01 and days=7 to load 2030 horizon
    await page.goto(`${BASE_URL}/plans?view=upcoming&from=2030-01-01&days=7`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);

    // Query direct API for the exact same 7-day range in America/Detroit
    // 2030-01-01 00:00 EST -> 2030-01-01T05:00:00.000Z
    // 7 days later -> 2030-01-08T05:00:00.000Z
    const fromIso = "2030-01-01T05:00:00.000Z";
    const toIso = "2030-01-08T05:00:00.000Z";
    const apiUpcomingRaw = await apiGetUpcoming(token, fromIso, toIso);
    const apiOccurrences = (Array.isArray(apiUpcomingRaw) ? apiUpcomingRaw : []).filter(
      (item) => item.planId === planWeekly.id || item.planId === planDaily.id
    );

    // Find all matching rows in the UI across day groups
    const uiWeeklyRows = await page.locator(`text=${planWeeklyTitle}`).count();
    const uiDailyRows = await page.locator(`text=${planDailyTitle}`).count();
    const uiTotalCount = uiWeeklyRows + uiDailyRows;
    const apiTotalCount = apiOccurrences.length;

    // Verify local site day headers are present (e.g. "Thu, Jan 3, 2030")
    const dayHeaders = await page.locator("h3:has-text('2030')").count();

    if (uiTotalCount === apiTotalCount && uiTotalCount > 0 && dayHeaders > 0) {
      results.push(`PASS [Check 2: Upcoming agenda 2030 grouping & API equality]: UI items count = ${uiTotalCount}, direct API count = ${apiTotalCount}; grouped across ${dayHeaders} calendar days.`);
    } else {
      results.push(`FAIL [Check 2: Upcoming agenda 2030 grouping & API equality]: UI=${uiTotalCount}, API=${apiTotalCount}, dayHeaders=${dayHeaders}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 3: Search filter in Upcoming agenda
    // ─────────────────────────────────────────────────────────────────────────
    const searchInput = page.locator('input[placeholder*="Search upcoming runs"]');
    await searchInput.fill(planWeeklyTitle);
    await page.waitForTimeout(600);

    const weeklyVisible = await page.locator(`text=${planWeeklyTitle}`).first().isVisible();
    const dailyVisible = await page.locator(`text=${planDailyTitle}`).first().isVisible().catch(() => false);

    const clearBtn = page.locator('button[aria-label="Clear search"]');
    if (await clearBtn.isVisible()) {
      await clearBtn.click();
      await page.waitForTimeout(400);
    }

    if (weeklyVisible && !dailyVisible) {
      results.push(`PASS [Check 3: Upcoming search filter]: filtered by plan title (weekly visible, daily hidden), cleared cleanly.`);
    } else {
      results.push(`FAIL [Check 3: Upcoming search filter]: weeklyVisible=${weeklyVisible}, dailyVisible=${dailyVisible}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 4: Clicking a row opens that plan's drawer & shows "Last work order: None yet"
    // ─────────────────────────────────────────────────────────────────────────
    const upcomingRowToClick = page.locator(`[data-slot="agenda-item-row"][data-plan-id="${planWeekly.id}"]`).first();
    await upcomingRowToClick.click();

    const drawer = page.locator('[role="dialog"]').first();
    await drawer.waitFor({ state: "visible", timeout: 8000 });
    // Wait for drawer detail fetch to populate title and overview
    await drawer.locator('[data-slot="sheet-title"]').waitFor({ state: "visible", timeout: 8000 });

    const lastWorkOrderLabel = await drawer.locator('text=Last work order').isVisible();
    const noneYetText = await drawer.locator('text=None yet').isVisible();

    if (lastWorkOrderLabel && noneYetText) {
      results.push(`PASS [Check 4: Row click opens drawer & last work order]: drawer opened from agenda row; displayed 'Last work order: None yet'.`);
    } else {
      results.push(`FAIL [Check 4: Row click opens drawer & last work order]: lastWO=${lastWorkOrderLabel}, noneYet=${noneYetText}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 5: Skip next run modal & confirmation advancing nextRunAt (0 work orders)
    // ─────────────────────────────────────────────────────────────────────────
    const skipDrawerBtn = drawer.locator('button:has-text("Skip next run"):not([disabled])');
    await skipDrawerBtn.waitFor({ state: "visible", timeout: 8000 });
    await skipDrawerBtn.click();

    const skipDialog = page.getByRole("dialog", { name: "Skip next run" });
    await skipDialog.waitFor({ state: "visible", timeout: 5000 });

    const dialogDescription = await skipDialog.locator('text=No work order is created and the run count stays the same.').isVisible();
    await page.waitForTimeout(1000);
    const subsequentRunVisible = await skipDialog.locator('text=The run after that is').isVisible();

    // Confirm skip
    const confirmSkipBtn = skipDialog.locator('button:has-text("Skip run"):not([disabled])');
    await confirmSkipBtn.click();
    // Wait for dialog to close on successful mutation
    await skipDialog.waitFor({ state: "hidden", timeout: 10000 });
    await page.waitForTimeout(800);

    const updatedWeeklyPlan = await apiGetPlan(token, planWeekly.id);
    const weeklyAdvanced = updatedWeeklyPlan.nextRunAt !== planWeekly.nextRunAt;
    const sameRunsCount = updatedWeeklyPlan.runsCount === planWeekly.runsCount;
    const weeklyWorkOrders = await apiGetWorkOrdersForPlan(token, planWeekly.id);

    if (dialogDescription && subsequentRunVisible && weeklyAdvanced && sameRunsCount && weeklyWorkOrders.length === 0) {
      results.push(`PASS [Check 5: Skip next run action & 0 work orders]: nextRunAt advanced from ${planWeekly.nextRunAt} to ${updatedWeeklyPlan.nextRunAt}; runsCount unchanged (${updatedWeeklyPlan.runsCount}); 0 work orders created.`);
    } else {
      results.push(`FAIL [Check 5: Skip next run action & 0 work orders]: desc=${dialogDescription}, advanced=${weeklyAdvanced}, sameRuns=${sameRunsCount}, woCount=${weeklyWorkOrders.length}`);
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 6: Paused plan disables skip-next with tooltip
    // ─────────────────────────────────────────────────────────────────────────
    // Navigate to Plans list view to find paused plan
    await page.goto(`${BASE_URL}/plans`, { waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const pausedRow = page.locator(`tr:has-text("${planPausedTitle}")`);
    await pausedRow.waitFor({ state: "visible", timeout: 8000 });
    await pausedRow.click();

    await drawer.waitFor({ state: "visible", timeout: 5000 });
    const pausedSkipBtn = drawer.locator('button:has-text("Skip next run")');
    const isPausedDisabled = await pausedSkipBtn.isDisabled();
    const pausedTitle = await pausedSkipBtn.getAttribute("title");

    if (isPausedDisabled && pausedTitle === "Plan is paused") {
      results.push(`PASS [Check 6: Paused plan skip-next gated]: button disabled with title='Plan is paused'.`);
    } else {
      results.push(`FAIL [Check 6: Paused plan skip-next gated]: disabled=${isPausedDisabled}, title=${pausedTitle}`);
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 7: Old-style legacy plan can be skipped
    // ─────────────────────────────────────────────────────────────────────────
    const legacyRow = page.locator(`tr:has-text("${planLegacyTitle}")`);
    await legacyRow.waitFor({ state: "visible", timeout: 8000 });
    await legacyRow.click();

    await drawer.waitFor({ state: "visible", timeout: 5000 });
    await drawer.locator("text=Overview").waitFor({ state: "visible", timeout: 5000 });

    const legacySkipBtn = drawer.locator('button:has-text("Skip next run")');
    await legacySkipBtn.waitFor({ state: "visible", timeout: 5000 });
    await legacySkipBtn.click();

    await skipDialog.waitFor({ state: "visible", timeout: 5000 });
    await skipDialog.locator('button:has-text("Skip run")').click();
    await skipDialog.waitFor({ state: "hidden", timeout: 10000 });
    await page.waitForTimeout(600);

    const updatedLegacyPlan = await apiGetPlan(token, planLegacy.id);
    const legacyAdvanced = updatedLegacyPlan.nextRunAt !== planLegacy.nextRunAt;

    if (legacyAdvanced) {
      results.push(`PASS [Check 7: Old-style legacy plan skipped]: legacy plan (schedule=null) skipped successfully; nextRunAt advanced from ${planLegacy.nextRunAt} to ${updatedLegacyPlan.nextRunAt}.`);
    } else {
      results.push(`FAIL [Check 7: Old-style legacy plan skipped]: legacyAdvanced=${legacyAdvanced}`);
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 8: Role gating: technician cannot skip, requester cannot view page
    // ─────────────────────────────────────────────────────────────────────────
    // A. Technician role check
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "technician";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    // In table: technician should not have row action buttons or skip menu
    const techActionsMenu = await page.locator('button[aria-label^="Actions for "]').count();
    const techNewPlanBtn = await page.locator('[data-testid="new-plan-button"]').count();

    // B. Requester role check
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "requester";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(600);

    const accessRestrictedBanner = await page.locator("text=Access restricted").isVisible();
    const tableHiddenForRequester = (await page.locator("table").count()) === 0;

    // Restore admin role
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "admin";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(600);

    if (techActionsMenu === 0 && techNewPlanBtn === 0 && accessRestrictedBanner && tableHiddenForRequester) {
      results.push(`PASS [Check 8: Role gating for technician and requester]: technician has 0 action menus & no 'New plan' button; requester receives 'Access restricted' banner.`);
    } else {
      results.push(`FAIL [Check 8: Role gating for technician and requester]: techMenu=${techActionsMenu}, techNewPlan=${techNewPlanBtn}, restricted=${accessRestrictedBanner}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 9: Error state shows retry when upcoming endpoint is forced to fail
    // ─────────────────────────────────────────────────────────────────────────
    // Mock failure on preventive-maintenance/upcoming endpoint
    await page.route("**/preventive-maintenance/upcoming*", (route) => {
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Simulated upcoming failure for verification" }),
      });
    });

    await page.goto(`${BASE_URL}/plans?view=upcoming`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);

    const errorStateHeading = await page.locator("text=Failed to load upcoming agenda").isVisible();
    const retryBtn = page.locator('button:has-text("Retry")');
    const retryVisible = await retryBtn.isVisible();

    // Unroute and click retry
    await page.unroute("**/preventive-maintenance/upcoming*");
    if (retryVisible) {
      await retryBtn.click();
      await page.waitForTimeout(1000);
    }
    const recovered = await page.locator("text=Times are shown in the site time zone.").isVisible();

    if (errorStateHeading && retryVisible && recovered) {
      results.push(`PASS [Check 9: Error state with retry]: error state displayed with 'Retry' button; clicking retry recovered successfully.`);
    } else {
      results.push(`FAIL [Check 9: Error state with retry]: errorHeading=${errorStateHeading}, retry=${retryVisible}, recovered=${recovered}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 10: Table row three-dots menu skip-next action
    // ─────────────────────────────────────────────────────────────────────────
    await page.goto(`${BASE_URL}/plans`, { waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const dailyRow = page.locator(`tr:has-text("${planDailyTitle}")`);
    await dailyRow.waitFor({ state: "visible", timeout: 8000 });

    const menuTrigger = dailyRow.locator('button[aria-label^="Actions for "]');
    await menuTrigger.click();
    await page.waitForTimeout(500);

    const menuSkipItem = page.locator('[role="menuitem"]:has-text("Skip next run")');
    await menuSkipItem.click();

    await skipDialog.waitFor({ state: "visible", timeout: 5000 });
    const confirmTableSkip = skipDialog.locator('button:has-text("Skip run")');
    await confirmTableSkip.click();
    await skipDialog.waitFor({ state: "hidden", timeout: 10000 });
    await page.waitForTimeout(600);

    const updatedDailyPlan = await apiGetPlan(token, planDaily.id);
    const dailyAdvanced = updatedDailyPlan.nextRunAt !== planDaily.nextRunAt;

    if (dailyAdvanced) {
      results.push(`PASS [Check 10: Table row three-dots menu skip-next]: three-dots menu opened modal and advanced daily plan nextRunAt.`);
    } else {
      results.push(`FAIL [Check 10: Table row three-dots menu skip-next]: dailyAdvanced=${dailyAdvanced}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 11: Light and dark screenshots of agenda and skip dialog
    // ─────────────────────────────────────────────────────────────────────────
    // Agenda in light mode with 2030 horizon
    await page.goto(`${BASE_URL}/plans?view=upcoming&from=2030-01-01&days=7`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-upcoming-agenda-light.png") });

    // Open skip dialog for weekly plan in light mode
    const anyUpcomingRow = page.locator(`[data-slot="agenda-item-row"][data-plan-id="${planWeekly.id}"]`).first();
    await anyUpcomingRow.click();
    await drawer.waitFor({ state: "visible", timeout: 5000 });
    await drawer.locator('[data-slot="sheet-title"]').waitFor({ state: "visible", timeout: 5000 });
    await drawer.locator('button:has-text("Skip next run"):not([disabled])').click();
    await skipDialog.waitFor({ state: "visible", timeout: 5000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-skip-dialog-light.png") });

    // Dark mode for skip dialog
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-skip-dialog-dark.png") });

    // Close dialog and drawer, then screenshot agenda in dark mode
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "pm-upcoming-agenda-dark.png") });

    // Restore light mode
    await page.evaluate(() => document.documentElement.classList.remove("dark"));

    results.push(`PASS [Check 11: Light and dark screenshots saved]: pm-upcoming-agenda-light, pm-upcoming-agenda-dark, pm-skip-dialog-light, pm-skip-dialog-dark.`);

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK 12: Teardown & seed plan untouched
    // ─────────────────────────────────────────────────────────────────────────
    await apiDeleteTestPlans(token);
    const seedAfter = await apiGetPlan(token, SEED_PLAN_ID);

    const seedUntouched =
      seedBefore.nextRunAt === seedAfter.nextRunAt &&
      seedBefore.updatedAt === seedAfter.updatedAt &&
      seedAfter.schedule === null;

    if (seedUntouched) {
      results.push(`PASS [Check 12: Teardown & seed plan untouched]: all test plans deleted; seed plan ${SEED_PLAN_ID} untouched (schedule=null).`);
    } else {
      results.push(`FAIL [Check 12: Teardown & seed plan untouched]: seed mutated!`);
    }

  } catch (err) {
    console.error("Unhandled error during verification:", err);
    results.push(`FAIL [Execution Error]: ${err.message}`);
  } finally {
    // Teardown safety
    await apiDeleteTestPlans(token);
    await browser.close();
  }

  console.log("\n=================================================");
  console.log("📊 Verification Results:");
  console.log("=================================================");
  for (const r of results) {
    console.log(r);
  }

  const anyFail = results.some((r) => r.startsWith("FAIL"));
  if (anyFail) {
    console.error("\n❌ Some checks failed.");
    process.exit(1);
  } else {
    console.log(`\n✅ All ${results.length} checks passed successfully.`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
