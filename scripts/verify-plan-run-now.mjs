#!/usr/bin/env node
/**
 * @file verify-plan-run-now.mjs
 * @description Comprehensive Playwright verification suite for CARD 3B-2: "Run now" action
 * Checks:
 *  R1 Admin: row menu shows Run now; dialog text names the plan; Cancel sends 0 requests.
 *  R2 Confirm: exactly 1 POST; toast shows a WO number; API says exactly 1 work order for this plan;
 *     plan nextRunAt and runsCount unchanged vs before (print before/after).
 *  R3 Drawer: "Last work order" shows that WO number without reload.
 *  R4 Double-click on the confirm button: still only 1 WO total for the plan (print the count).
 *  R5 skipIfOpen plan with an open WO: Run now shows the "Not created" message, WO count unchanged.
 *  R6 Paused plan: Run now disabled with title "Plan is paused", 0 requests.
 *  R7 Technician and requester: no Run now anywhere (menu and drawer), 0 requests.
 *  R8 Error state: force a 500 through route interception; message shown, Retry works.
 *  R9 Dark and light screenshots of the dialog saved to .scratch/screenshots (do not commit them).
 *  R10 Cleanup: delete the test plans, and the test work orders you created by exact id;
 *      verify 0 leftovers with prefix and real plans untouched.
 *  End with: SUMMARY: N PASS, M FAIL.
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
const TIMESTAMP = Date.now();
const PLAN_PREFIX = `pw-pm-fe-${TIMESTAMP}-runnow`;

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ─── API Helpers ─────────────────────────────────────────────────────────────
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
    console.error("[cleanup] Error deleting plans:", err.message);
  }
}

async function apiCreatePlan(token, data) {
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

async function apiGetPlan(token, id) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = await r.json();
  return d.data || d;
}

async function apiGetAllPlans(token) {
  const r = await fetchWithRetry(`${API_BASE}/preventive-maintenance`, {
    headers: { Authorization: `Bearer ${token}` },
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

async function apiGetWorkOrdersForPlan(token, planId) {
  const r = await fetchWithRetry(`${API_BASE}/work-orders?pmId=${planId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = await r.json();
  const list = d.data || d;
  if (!Array.isArray(list)) return [];
  return list;
}

async function apiDeleteWorkOrder(token, id) {
  try {
    await fetchWithRetry(`${API_BASE}/work-orders/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    console.error(`[cleanup] Error deleting WO ${id}:`, err.message);
  }
}

// ─── UI Helpers ──────────────────────────────────────────────────────────────
async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForSelector('input[type="email"], input#email', { timeout: 10000 });
  if (page.url().includes("/login")) {
    await page.locator('input[type="email"], input#email').fill(demoEmail);
    await page.locator('input[type="password"], input#password').fill(demoPassword);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  }
}

async function main() {
  console.log("=================================================");
  console.log("🚀 Running CARD 3B-2 'Run now' Verification Suite");
  console.log("=================================================\n");

  const token = await apiLogin();
  console.log("Logged in via API. Cleaning existing test plans...");
  await apiDeleteTestPlans(token);

  // Snapshot real plans before tests
  const initialPlans = await apiGetAllPlans(token);
  const realPlansBefore = initialPlans
    .filter((p) => !p.title.startsWith("pw-pm-fe-"))
    .map((p) => ({ id: p.id, title: p.title, nextRunAt: p.nextRunAt }));

  const createdWorkOrderIds = new Set();
  const results = [];

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    console.log("Logging into web UI...");
    await loginViaUI(page);

    console.log("Navigating to /plans...");
    await page.goto(`${BASE_URL}/plans`);
    await page.waitForSelector("table", { timeout: 15000 });

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R1: Admin: row menu shows Run now; dialog names plan; Cancel sends 0 requests
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R1: Admin row menu, dialog text, and Cancel");
    const r1PlanTitle = `${PLAN_PREFIX}-r1`;
    const r1Plan = await apiCreatePlan(token, {
      title: r1PlanTitle,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    // Find row for r1Plan
    const r1Row = page.locator("tr", { hasText: r1PlanTitle });
    await r1Row.waitFor({ timeout: 10000 });

    // Open row actions dropdown
    const r1ActionsBtn = r1Row.locator('button[aria-label^="Actions for "]');
    await r1ActionsBtn.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const runNowMenuItem = page.locator('[role="menuitem"]:has-text("Run now")');
    const menuShowsRunNow = await runNowMenuItem.isVisible();

    // Listen for POST requests
    let r1PostCount = 0;
    const countR1Req = (req) => {
      if (req.url().includes("/run-now") && req.method() === "POST") r1PostCount++;
    };
    page.on("request", countR1Req);

    // Click "Run now" menu item
    await runNowMenuItem.click();
    const runNowDialog = page.locator('[role="dialog"]:has-text("Run now")');
    await runNowDialog.waitFor({ timeout: 5000 });

    // Verify dialog names the plan
    const dialogText = await runNowDialog.innerText();
    const dialogNamesPlan = dialogText.includes(r1PlanTitle);

    // Click Cancel
    await runNowDialog.locator('button:has-text("Cancel")').click();
    await runNowDialog.waitFor({ state: "hidden", timeout: 5000 });

    page.off("request", countR1Req);

    if (menuShowsRunNow && dialogNamesPlan && r1PostCount === 0) {
      results.push(`PASS [R1 Admin]: row menu shows Run now=${menuShowsRunNow}; dialog text names plan=${dialogNamesPlan}; Cancel sent ${r1PostCount} requests.`);
    } else {
      results.push(`FAIL [R1 Admin]: menuShowsRunNow=${menuShowsRunNow}, dialogNamesPlan=${dialogNamesPlan}, r1PostCount=${r1PostCount}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R2: Confirm: exactly 1 POST; toast shows WO number; API confirms 1 WO; schedule unchanged
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R2: Confirm run now, toast WO number, API WO count & schedule unchanged");
    const r1Before = await apiGetPlan(token, r1Plan.id);
    const beforeNextRunAt = r1Before.nextRunAt;
    const beforeRunsCount = r1Before.runsCount ?? 0;

    // Open Run now dialog again
    await r1ActionsBtn.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.locator('[role="menuitem"]:has-text("Run now")').click();
    await runNowDialog.waitFor({ timeout: 5000 });

    let r2PostCount = 0;
    const countR2Req = (req) => {
      if (req.url().includes("/run-now") && req.method() === "POST") r2PostCount++;
    };
    page.on("request", countR2Req);

    // Click primary "Run now" button
    await runNowDialog.locator('button:has-text("Run now")').click();

    // Wait for toast containing "Work order WO-"
    const toastLocator = page.locator('[data-sonner-toast]:has-text("Work order")');
    await toastLocator.waitFor({ timeout: 10000 });
    const toastText = await toastLocator.innerText();
    page.off("request", countR2Req);

    const woMatch = toastText.match(/WO-\d+/);
    const woNumber = woMatch ? woMatch[0] : "";

    // Query API plan details after run
    await page.waitForTimeout(1000);
    const r1After = await apiGetPlan(token, r1Plan.id);
    const afterNextRunAt = r1After.nextRunAt;
    const afterRunsCount = r1After.runsCount ?? 0;

    // Track created WO
    if (r1After.lastWorkOrder?.id) {
      createdWorkOrderIds.add(r1After.lastWorkOrder.id);
    }
    const planWos = await apiGetWorkOrdersForPlan(token, r1Plan.id);
    for (const wo of planWos) {
      createdWorkOrderIds.add(wo.id);
    }

    const scheduleUnchanged =
      beforeNextRunAt === afterNextRunAt && beforeRunsCount === afterRunsCount;

    if (r2PostCount === 1 && woNumber && planWos.length === 1 && scheduleUnchanged) {
      results.push(`PASS [R2 Confirm]: exactly 1 POST; toast showed ${woNumber}; API count=1; nextRunAt before=${beforeNextRunAt} after=${afterNextRunAt}; runsCount before=${beforeRunsCount} after=${afterRunsCount}.`);
    } else {
      results.push(`FAIL [R2 Confirm]: r2PostCount=${r2PostCount}, woNumber=${woNumber}, planWos=${planWos.length}, scheduleUnchanged=${scheduleUnchanged}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R3: Drawer: "Last work order" shows that WO number without reload
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R3: Drawer shows WO number without reload");
    // Click row cell to open drawer (without full page reload)
    await r1Row.locator("td").first().click();
    const drawer = page.locator('[data-slot="sheet-content"]');
    await drawer.waitFor({ timeout: 8000 });

    const woLink = drawer.locator(`a:has-text("${woNumber}")`);
    await woLink.waitFor({ timeout: 8000 });
    const drawerShowsWo = await woLink.isVisible();

    // Close drawer
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden", timeout: 5000 });

    if (drawerShowsWo) {
      results.push(`PASS [R3 Drawer]: "Last work order" shows ${woNumber} in drawer without reload.`);
    } else {
      results.push(`FAIL [R3 Drawer]: drawerShowsWo=${drawerShowsWo}, expected=${woNumber}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R4: Double-click on the confirm button: still only 1 WO total for the plan
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R4: Double-click guard on confirm button");
    const r4PlanTitle = `${PLAN_PREFIX}-r4`;
    const r4Plan = await apiCreatePlan(token, {
      title: r4PlanTitle,
      skipIfOpen: false,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const r4Row = page.locator("tr", { hasText: r4PlanTitle });
    await r4Row.waitFor({ timeout: 10000 });
    await r4Row.locator('button[aria-label^="Actions for "]').click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.locator('[role="menuitem"]:has-text("Run now")').click();

    const r4Dialog = page.locator('[role="dialog"]:has-text("Run now")');
    await r4Dialog.waitFor({ timeout: 5000 });
    const r4ConfirmBtn = r4Dialog.locator('button:has-text("Run now")');

    // Rapid double click
    await Promise.allSettled([
      r4ConfirmBtn.click(),
      r4ConfirmBtn.click({ delay: 50 }),
    ]);

    // Wait for resolution
    await page.waitForTimeout(2000);
    const r4Wos = await apiGetWorkOrdersForPlan(token, r4Plan.id);
    for (const wo of r4Wos) {
      createdWorkOrderIds.add(wo.id);
    }

    const r4AfterPlan = await apiGetPlan(token, r4Plan.id);
    if (r4AfterPlan.lastWorkOrder?.id) {
      createdWorkOrderIds.add(r4AfterPlan.lastWorkOrder.id);
    }

    if (r4Wos.length === 1) {
      results.push(`PASS [R4 Double-click]: double-clicked confirm button; API confirmed total WO count = ${r4Wos.length}.`);
    } else {
      results.push(`FAIL [R4 Double-click]: total WO count = ${r4Wos.length}, expected 1`);
    }

    // Close dialog if still open
    if (await r4Dialog.isVisible()) {
      await page.keyboard.press("Escape");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R5: skipIfOpen plan with an open WO: Run now shows "Not created" message
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R5: skipIfOpen plan with open WO shows 'Not created' message");
    const r5PlanTitle = `${PLAN_PREFIX}-r5`;
    const r5Plan = await apiCreatePlan(token, {
      title: r5PlanTitle,
      skipIfOpen: true,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    // Run once via API to create open WO
    const r5Run1Res = await fetchWithRetry(`${API_BASE}/preventive-maintenance/${r5Plan.id}/run-now`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const r5Run1Data = await r5Run1Res.json();
    if (r5Run1Data.data?.workOrderId) {
      createdWorkOrderIds.add(r5Run1Data.data.workOrderId);
    }

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const r5Row = page.locator("tr", { hasText: r5PlanTitle });
    await r5Row.waitFor({ timeout: 10000 });
    await r5Row.locator('button[aria-label^="Actions for "]').click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.locator('[role="menuitem"]:has-text("Run now")').click();

    const r5Dialog = page.locator('[role="dialog"]:has-text("Run now")');
    await r5Dialog.waitFor({ timeout: 5000 });
    await r5Dialog.locator('button:has-text("Run now")').click();

    // Look for info message / toast
    const notCreatedToast = page.locator('[data-sonner-toast]:has-text("Not created")');
    await notCreatedToast.waitFor({ timeout: 10000 });
    const notCreatedText = await notCreatedToast.innerText();

    const r5Wos = await apiGetWorkOrdersForPlan(token, r5Plan.id);
    const r5Blocked = notCreatedText.includes("Not created") && r5Wos.length === 1;

    if (r5Blocked) {
      results.push(`PASS [R5 skipIfOpen]: info message displayed: "${notCreatedText.trim()}"; WO count unchanged = ${r5Wos.length}.`);
    } else {
      results.push(`FAIL [R5 skipIfOpen]: notCreatedText="${notCreatedText}", r5Wos=${r5Wos.length}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R6: Paused plan: Run now disabled with title "Plan is paused", 0 requests
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R6: Paused plan: Run now disabled with title 'Plan is paused'");
    const r6PlanTitle = `${PLAN_PREFIX}-r6`;
    const r6Plan = await apiCreatePlan(token, {
      title: r6PlanTitle,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    // Pause plan
    await apiTogglePlan(token, r6Plan.id);

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const r6Row = page.locator("tr", { hasText: r6PlanTitle });
    await r6Row.waitFor({ timeout: 10000 });

    let r6ReqCount = 0;
    const countR6Req = (req) => {
      if (req.url().includes("/run-now") && req.method() === "POST") r6ReqCount++;
    };
    page.on("request", countR6Req);

    // Check row menu
    await r6Row.locator('button[aria-label^="Actions for "]').click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    const r6MenuItem = page.locator('[role="menuitem"]:has-text("Run now")');
    const isMenuDisabled = (await r6MenuItem.getAttribute("disabled")) !== null ||
                           (await r6MenuItem.getAttribute("data-disabled")) !== null ||
                           (await r6MenuItem.getAttribute("aria-disabled")) === "true";
    const menuTitle = (await r6MenuItem.getAttribute("title")) || "";

    // Close menu
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    // Open drawer
    await r6Row.locator("td").first().click();
    const r6Drawer = page.locator('[role="dialog"][data-side="right"]');
    await r6Drawer.waitFor({ timeout: 5000 });

    const r6DrawerBtn = r6Drawer.locator('button:has-text("Run now")');
    const isDrawerDisabled = await r6DrawerBtn.isDisabled();
    const drawerTitle = (await r6DrawerBtn.getAttribute("title")) || "";

    // Close drawer
    await page.keyboard.press("Escape");
    page.off("request", countR6Req);

    const r6Passed =
      isMenuDisabled &&
      menuTitle.includes("Plan is paused") &&
      isDrawerDisabled &&
      drawerTitle.includes("Plan is paused") &&
      r6ReqCount === 0;

    if (r6Passed) {
      results.push(`PASS [R6 Paused plan]: Run now disabled in menu (title="${menuTitle}") and drawer (title="${drawerTitle}"); ${r6ReqCount} requests sent.`);
    } else {
      results.push(`FAIL [R6 Paused plan]: isMenuDisabled=${isMenuDisabled}, menuTitle="${menuTitle}", isDrawerDisabled=${isDrawerDisabled}, drawerTitle="${drawerTitle}", r6ReqCount=${r6ReqCount}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R7: Technician and requester: no Run now anywhere (menu and drawer), 0 requests
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R7: Role gating: Technician and Requester");
    let r7ReqCount = 0;
    const countR7Req = (req) => {
      if (req.url().includes("/run-now")) r7ReqCount++;
    };
    page.on("request", countR7Req);

    // 1. Technician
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

    const techActionsMenuCount = await page.locator('button[aria-label^="Actions for "]').count();

    // Click row to open drawer
    const sampleRow = page.locator("table tbody tr").first();
    await sampleRow.locator("td").first().click();
    await page.waitForSelector('[role="dialog"][data-side="right"]', { timeout: 5000 });
    const techDrawerRunNowCount = await page.locator('[role="dialog"][data-side="right"] button:has-text("Run now")').count();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);

    // 2. Requester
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

    const requesterRestricted = await page.locator("text=Access restricted").isVisible();
    const requesterTableCount = await page.locator("table").count();

    // Restore Admin role
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "admin";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });
    page.off("request", countR7Req);

    const r7Passed =
      techActionsMenuCount === 0 &&
      techDrawerRunNowCount === 0 &&
      requesterRestricted &&
      requesterTableCount === 0 &&
      r7ReqCount === 0;

    if (r7Passed) {
      results.push(`PASS [R7 Technician and requester]: technician menu=${techActionsMenuCount}, drawer=${techDrawerRunNowCount}; requester restricted=${requesterRestricted}; requests=${r7ReqCount}.`);
    } else {
      results.push(`FAIL [R7 Technician and requester]: techActionsMenuCount=${techActionsMenuCount}, techDrawerRunNowCount=${techDrawerRunNowCount}, requesterRestricted=${requesterRestricted}, r7ReqCount=${r7ReqCount}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R8: Error state: force a 500 through route interception; message shown, Retry works
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R8: Error state with 500 route interception & Retry");
    const r8PlanTitle = `${PLAN_PREFIX}-r8`;
    const r8Plan = await apiCreatePlan(token, {
      title: r8PlanTitle,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const r8Row = page.locator("tr", { hasText: r8PlanTitle });
    await r8Row.waitFor({ timeout: 10000 });
    await r8Row.locator('button[aria-label^="Actions for "]').click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.locator('[role="menuitem"]:has-text("Run now")').click();

    const r8Dialog = page.locator('[role="dialog"]:has-text("Run now")');
    await r8Dialog.waitFor({ timeout: 5000 });

    // Intercept with 500
    const interceptRoute = async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Internal server error (simulated)" } }),
      });
    };
    await page.route("**/preventive-maintenance/*/run-now*", interceptRoute);

    // Click Run now (triggers 500)
    await r8Dialog.locator('button:has-text("Run now")').click();

    // Verify error message and Retry button appear in dialog
    const errorAlert = r8Dialog.locator('[role="alert"]');
    await errorAlert.waitFor({ timeout: 6000 });
    const errText = await errorAlert.innerText();

    const retryBtn = r8Dialog.locator('button:has-text("Retry")');
    const hasRetry = await retryBtn.isVisible();

    // Unroute 500 intercept
    await page.unroute("**/preventive-maintenance/*/run-now*", interceptRoute);

    // Click Retry
    await retryBtn.click();

    // Wait for success toast and dialog close
    const r8Toast = page.locator('[data-sonner-toast]:has-text("Work order")');
    await r8Toast.waitFor({ timeout: 10000 });
    await r8Dialog.waitFor({ state: "hidden", timeout: 6000 });

    const r8After = await apiGetPlan(token, r8Plan.id);
    if (r8After.lastWorkOrder?.id) {
      createdWorkOrderIds.add(r8After.lastWorkOrder.id);
    }
    const r8Wos = await apiGetWorkOrdersForPlan(token, r8Plan.id);
    for (const wo of r8Wos) {
      createdWorkOrderIds.add(wo.id);
    }

    if (errText.includes("Internal server error") && hasRetry && r8Wos.length === 1) {
      results.push(`PASS [R8 Error state]: 500 simulated, dialog showed "${errText.trim()}", Retry succeeded with 1 WO.`);
    } else {
      results.push(`FAIL [R8 Error state]: errText="${errText}", hasRetry=${hasRetry}, r8Wos=${r8Wos.length}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R9: Dark and light screenshots of the dialog saved to .scratch/screenshots
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R9: Light and dark screenshots of Run now dialog");
    const r9PlanTitle = `${PLAN_PREFIX}-r9`;
    await apiCreatePlan(token, {
      title: r9PlanTitle,
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-01-01T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 10000 });

    const r9Row = page.locator("tr", { hasText: r9PlanTitle });
    await r9Row.waitFor({ timeout: 10000 });
    await r9Row.locator('button[aria-label^="Actions for "]').click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.locator('[role="menuitem"]:has-text("Run now")').click();

    const r9Dialog = page.locator('[role="dialog"]:has-text("Run now")');
    await r9Dialog.waitFor({ timeout: 5000 });

    // Light screenshot
    const lightPath = path.join(SCREENSHOT_DIR, "pm-run-now-dialog-light.png");
    await page.screenshot({ path: lightPath });

    // Dark screenshot
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.waitForTimeout(300);
    const darkPath = path.join(SCREENSHOT_DIR, "pm-run-now-dialog-dark.png");
    await page.screenshot({ path: darkPath });

    // Restore light
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    await page.keyboard.press("Escape");
    await r9Dialog.waitFor({ state: "hidden", timeout: 5000 });

    const lightExists = fs.existsSync(lightPath);
    const darkExists = fs.existsSync(darkPath);

    if (lightExists && darkExists) {
      results.push(`PASS [R9 Screenshots]: saved pm-run-now-dialog-light.png and pm-run-now-dialog-dark.png.`);
    } else {
      results.push(`FAIL [R9 Screenshots]: lightExists=${lightExists}, darkExists=${darkExists}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CHECK R10: Cleanup: delete test plans, delete test work orders; real plans untouched
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n▶ CHECK R10: Cleanup test plans and test work orders");
    await apiDeleteTestPlans(token);

    // Delete created work orders by exact ID
    for (const woId of createdWorkOrderIds) {
      await apiDeleteWorkOrder(token, woId);
    }

    const plansAfterCleanup = await apiGetAllPlans(token);
    const leftoverTestPlans = plansAfterCleanup.filter((p) =>
      p.title && p.title.startsWith("pw-pm-fe-")
    );

    const realPlansAfter = plansAfterCleanup.filter(
      (p) => !p.title.startsWith("pw-pm-fe-")
    );

    let realPlansUntouched = true;
    for (const before of realPlansBefore) {
      const match = realPlansAfter.find((p) => p.id === before.id);
      if (!match || match.nextRunAt !== before.nextRunAt) {
        realPlansUntouched = false;
        break;
      }
    }

    const r10Passed = leftoverTestPlans.length === 0 && realPlansUntouched;

    if (r10Passed) {
      results.push(`PASS [R10 Cleanup]: ${leftoverTestPlans.length} leftover test plans; deleted ${createdWorkOrderIds.size} test work orders; real plans untouched (${realPlansBefore.map((p) => p.title).join(", ")}).`);
    } else {
      results.push(`FAIL [R10 Cleanup]: leftoverTestPlans=${leftoverTestPlans.length}, realPlansUntouched=${realPlansUntouched}`);
    }

  } catch (err) {
    console.error("Unhandled error during verification:", err);
    results.push(`FAIL [Execution Error]: ${err.message}`);
  } finally {
    // Safety cleanup in finally
    await apiDeleteTestPlans(token);
    for (const woId of createdWorkOrderIds) {
      await apiDeleteWorkOrder(token, woId);
    }
    await browser.close();
  }

  console.log("\n=================================================");
  console.log("📊 Verification Results:");
  console.log("=================================================");
  for (const r of results) {
    console.log(r);
  }

  const passCount = results.filter((r) => r.startsWith("PASS")).length;
  const failCount = results.filter((r) => r.startsWith("FAIL")).length;

  console.log(`\nSUMMARY: ${passCount} PASS, ${failCount} FAIL`);

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
