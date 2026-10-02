/**
 * @file verify-plans.mjs
 * @description Playwright E2E verification for the /plans (Preventive Maintenance) page.
 *
 * Safety rules:
 *  - Test plans are titled "pw-pm-fe-<timestamp>" with frequency "daily" or "custom 30".
 *  - All created test plans are DELETED in teardown via API, even on failure.
 *  - Never creates, edits, toggles or deletes the seed plan "Montly oil change"
 *    (id b21b53b6-113b-42af-b226-336b19d177a4).
 *  - Never calls /jobs/status.
 *
 * Component facts used for selectors:
 *  - MaintenancePlansTable: inline icon buttons aria-label="Edit <title>" / "Delete <title>"
 *    (no dropdown menu). Switch aria-label "Deactivate plan" / "Activate plan".
 *  - DeletePlanDialog: plain Dialog (role="dialog"), confirm button text "Delete plan".
 *  - PlanDetailsDrawer: Sheet (role="dialog"), contains text "Generated work orders" / "No work orders yet".
 *  - PlanFormDialog: Dialog with combobox[role="combobox"] for frequency.
 *  - Next run column is table td index 2 (0-based).
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";

// ─── Credentials ─────────────────────────────────────────────────────────────
let demoPassword = "";
let demoEmail = "admin@demo.com";
try {
  const envContent = fs.readFileSync(".env.local", "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DEMO_PASSWORD=")) {
      demoPassword = trimmed.replace("DEMO_PASSWORD=", "").trim();
    }
    if (trimmed.startsWith("DEMO_EMAIL=")) {
      demoEmail = trimmed.replace("DEMO_EMAIL=", "").trim();
    }
    if (trimmed.startsWith("NEXT_PUBLIC_API_BASE_URL=")) {
      // captured for teardown API calls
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
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
const DEMO_PLAN_TITLE = "Montly oil change";
const TIMESTAMP = Date.now();
const TEST_PLAN_TITLE = `pw-pm-fe-${TIMESTAMP}`;

// Disable TLS cert verification for API teardown calls to self-signed cert
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// ─── API teardown helpers ─────────────────────────────────────────────────────
async function apiLogin() {
  const r = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const d = await r.json();
  return d.access_token || d.accessToken || d.token;
}

async function apiDeleteTestPlans(token) {
  try {
    const r = await fetch(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const raw = await r.json();
    const list = Array.isArray(raw) ? raw : raw.data || raw.items || [];
    const testPlans = list.filter((p) => p.title?.startsWith("pw-pm-fe-"));
    for (const p of testPlans) {
      const d = await fetch(`${API_BASE}/preventive-maintenance/${p.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log(`   🗑️  API delete "${p.title}" → ${d.status}`);
    }
    if (testPlans.length === 0) console.log("   ℹ️  No test plans found via API.");
  } catch (e) {
    console.warn("   ⚠️  API teardown error:", e.message);
  }
}

// ─── Page helpers ─────────────────────────────────────────────────────────────
function planRow(page, title) {
  return page.locator("table tbody tr").filter({ hasText: title }).first();
}

async function goToPlans(page) {
  await page.goto(`${BASE_URL}/plans`, { waitUntil: "domcontentloaded" });
  // Wait for the table to appear (either rows or empty state)
  await page.waitForSelector("table, [data-testid='empty-state']", { timeout: 15000 }).catch(() => null);
  await page.waitForTimeout(1500);
}

async function openNewPlanDialog(page) {
  await page.getByRole("button", { name: /new plan/i }).click();
  await page.waitForSelector('[role="dialog"]', { timeout: 10000 });
  await page.waitForTimeout(300);
}

async function fillFrequency(page, frequency) {
  // Combobox button inside the dialog
  const freqBtn = page.locator('[role="dialog"]').locator('button[role="combobox"]').first();
  await freqBtn.click();
  await page.waitForTimeout(400);
  // Options rendered in a listbox portal
  const option = page.locator('[role="listbox"]').getByRole("option", { name: new RegExp(`^${frequency}$`, "i") });
  await option.click({ timeout: 8000 });
  await page.waitForTimeout(300);
}

async function fillPlanForm(page, { title, frequency, intervalDays } = {}) {
  const dialog = page.locator('[role="dialog"]').last();
  if (title !== undefined) {
    const inp = dialog.locator('input[name="title"]');
    await inp.clear();
    await inp.fill(title);
  }
  if (frequency !== undefined) {
    await fillFrequency(page, frequency);
  }
  if (intervalDays !== undefined) {
    const inp = dialog.locator('input[name="intervalDays"]');
    await inp.clear();
    await inp.fill(String(intervalDays));
  }
}

async function submitPlanForm(page) {
  const dialog = page.locator('[role="dialog"]').last();
  await dialog.getByRole("button", { name: /save|create/i }).last().click();
}

async function waitForDialogClose(page) {
  // Wait until all dialogs are closed
  await page.waitForFunction(
    () => document.querySelectorAll('[role="dialog"]').length === 0,
    null,
    { timeout: 10000 },
  ).catch(() => null);
  await page.waitForTimeout(800);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function runPlanTests() {
  console.log("=================================================");
  console.log("🗓️  MaintainFlow /plans Playwright Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Test plan title: ${TEST_PLAN_TITLE}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.toString()));

  const results = [];
  let apiToken = null;
  let planCreated = false;

  try {
    // ── Login ──────────────────────────────────────────────────────
    console.log("👉 Logging in (browser)...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => !window.location.pathname.includes("/login"), null, { timeout: 30000 });
    console.log("✅ Logged in\n");

    // API token for teardown
    apiToken = await apiLogin();

    // ── Navigate to /plans ─────────────────────────────────────────
    await goToPlans(page);

    // ── Screenshot: light mode ─────────────────────────────────────
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "plans-light.png") });
    console.log("📸 Light screenshot saved → tests/screenshots/plans-light.png");

    // ── TEST 1: Create a daily plan ────────────────────────────────
    console.log("\n📋 Test 1: Create daily plan");
    try {
      await openNewPlanDialog(page);
      await fillPlanForm(page, { title: TEST_PLAN_TITLE, frequency: "Daily" });
      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(1000);
      // Confirm the row is visible
      await page.waitForSelector(`text="${TEST_PLAN_TITLE}"`, { timeout: 10000 });
      planCreated = true;

      // Read "Next run" column (td index 2)
      const row = planRow(page, TEST_PLAN_TITLE);
      const nextRunText = (await row.locator("td").nth(2).innerText()).trim();
      console.log(`   nextRunAt cell text: "${nextRunText}"`);

      // The cell format is "MMM d, yyyy" (date only); check it equals tomorrow's date
      // "daily" means server sets nextRunAt = now + 1 day. We verify the DATE is tomorrow or day after.
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      // Also accept "today+2" in case of late-night timezone edge
      const dayAfter = new Date();
      dayAfter.setDate(dayAfter.getDate() + 2);
      const dayAfterStr = dayAfter.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      // Normalize: "Oct 3, 2026" vs "Oct  3, 2026" (single digit has extra space)
      const normalize = (s) => s.replace(/\s+/g, " ").trim();
      const nxt = normalize(nextRunText);
      const passed = nxt === normalize(tomorrowStr) || nxt === normalize(dayAfterStr);
      console.log(`   expected: "${normalize(tomorrowStr)}" or "${normalize(dayAfterStr)}"`);

      results.push({
        name: "Create daily plan → nextRunAt ~1 day out",
        passed,
        details: `cell="${nxt}" expected="${normalize(tomorrowStr)}"`,
      });
    } catch (err) {
      results.push({ name: "Create daily plan → nextRunAt ~1 day out", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 2: Edit to custom 30 ──────────────────────────────────
    console.log("\n✏️  Test 2: Edit plan to custom 30");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      await row.getByRole("button", { name: `Edit ${TEST_PLAN_TITLE}` }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      await fillPlanForm(page, { frequency: "Custom", intervalDays: 30 });
      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(1000);

      const updatedRow = planRow(page, TEST_PLAN_TITLE);
      const nextRunText = (await updatedRow.locator("td").nth(2).innerText()).trim();
      console.log(`   updated nextRunAt cell text: "${nextRunText}"`);

      // Custom 30 → nextRunAt = now + 30 days; date should be ~30 days out
      const expected = new Date();
      expected.setDate(expected.getDate() + 30);
      // Accept ±2 days window for any timezone/scheduler drift
      const lo = new Date(); lo.setDate(lo.getDate() + 28);
      const hi = new Date(); hi.setDate(hi.getDate() + 32);
      const nextRunDate = new Date(nextRunText);
      const passed = nextRunDate >= lo && nextRunDate <= hi;
      console.log(`   expected window: ${lo.toDateString()} – ${hi.toDateString()}`);

      results.push({
        name: "Edit to custom 30 → nextRunAt ~30 days out",
        passed,
        details: `cell="${nextRunText}"`,
      });
    } catch (err) {
      results.push({ name: "Edit to custom 30 → nextRunAt ~30 days out", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 3: Custom interval 0 blocked ─────────────────────────
    console.log("\n🚫 Test 3: Custom interval 0 is blocked");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      await row.getByRole("button", { name: `Edit ${TEST_PLAN_TITLE}` }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      const dialog = page.locator('[role="dialog"]').last();
      // Ensure frequency is Custom (from previous edit)
      // Set interval to 0
      const intervalInput = dialog.locator('input[name="intervalDays"]');
      await intervalInput.clear();
      await intervalInput.fill("0");
      await submitPlanForm(page);
      await page.waitForTimeout(1200);

      // Dialog should still be open
      const dialogStillOpen = await dialog.isVisible();
      const hasError = await dialog
        .locator('[role="alert"], .text-destructive, p.text-destructive')
        .first()
        .isVisible()
        .catch(() => false);

      console.log(`   Dialog still open: ${dialogStillOpen}, error visible: ${hasError}`);
      results.push({
        name: "Custom interval 0 blocked client-side",
        passed: dialogStillOpen,
        details: `Dialog open: ${dialogStillOpen}, error element: ${hasError}`,
      });

      await page.keyboard.press("Escape");
      await page.waitForTimeout(600);
    } catch (err) {
      results.push({ name: "Custom interval 0 blocked client-side", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
      await page.keyboard.press("Escape").catch(() => null);
    }

    // ── TEST 4: "yearly" not in dropdown ──────────────────────────
    console.log("\n🔒 Test 4: 'yearly' not in frequency dropdown");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      await row.getByRole("button", { name: `Edit ${TEST_PLAN_TITLE}` }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      const dialog = page.locator('[role="dialog"]').last();
      const freqBtn = dialog.locator('button[role="combobox"]').first();
      await freqBtn.click();
      await page.waitForTimeout(500);

      const yearlyOption = page.locator('[role="listbox"]').getByRole("option", { name: /yearly|annual/i });
      const yearlyVisible = await yearlyOption.isVisible({ timeout: 1000 }).catch(() => false);

      results.push({
        name: "'yearly' not in frequency dropdown",
        passed: !yearlyVisible,
        details: yearlyVisible ? "FOUND a 'yearly' option (bad)" : "No 'yearly' option (correct ✓)",
      });

      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      await page.keyboard.press("Escape");
      await waitForDialogClose(page);
    } catch (err) {
      results.push({ name: "'yearly' not in frequency dropdown", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
      await page.keyboard.press("Escape").catch(() => null);
      await page.keyboard.press("Escape").catch(() => null);
    }

    // ── TEST 5: Toggle off then on ────────────────────────────────
    console.log("\n🔄 Test 5: Toggle off then on (toast)");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      // Scroll the row into view
      await row.scrollIntoViewIfNeeded();
      // The Switch has role="switch"
      const toggle = row.locator('[role="switch"]').first();
      await toggle.waitFor({ state: "visible", timeout: 10000 });

      // Turn off
      await toggle.click();
      await page.waitForTimeout(1800);
      // Turn on again
      await toggle.click();
      await page.waitForTimeout(2500);

      // Look for any toast (Sonner renders data-sonner-toast)
      const toasts = page.locator('[data-sonner-toast]');
      const toastCount = await toasts.count();
      let toastText = "";
      for (let i = 0; i < toastCount; i++) {
        const t = await toasts.nth(i).innerText().catch(() => "");
        toastText += t + " ";
      }
      console.log(`   Toast text found: "${toastText.trim()}"`);

      const passed = toastText.toLowerCase().includes("on") || toastText.toLowerCase().includes("next run") || toastCount > 0;
      results.push({
        name: "Toggle off then on shows toast",
        passed,
        details: `Toast count: ${toastCount}, text: "${toastText.trim()}"`,
      });
    } catch (err) {
      results.push({ name: "Toggle off then on shows toast", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 6: Drawer opens; empty WO section ────────────────────
    console.log("\n📂 Test 6: Drawer opens and WO section shows empty state");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      await row.scrollIntoViewIfNeeded();
      // Click the plan title cell (first td) to open the drawer
      await row.locator("td").first().click({ timeout: 10000 });
      await page.waitForTimeout(2500);

      // Sheet renders as role="dialog"; look for SheetContent with plan title
      const sheet = page.locator('[role="dialog"]').filter({ hasText: TEST_PLAN_TITLE });
      const sheetVisible = await sheet.isVisible({ timeout: 8000 }).catch(() => false);
      console.log(`   Sheet visible: ${sheetVisible}`);

      // Look for "Generated work orders" section header
      const woHeader = page.getByText("Generated work orders", { exact: true });
      const woHeaderVisible = await woHeader.isVisible({ timeout: 5000 }).catch(() => false);
      console.log(`   WO section header visible: ${woHeaderVisible}`);

      // Look for empty state text
      const emptyText = page.getByText("No work orders yet", { exact: true });
      const emptyVisible = await emptyText.isVisible({ timeout: 8000 }).catch(() => false);
      console.log(`   Empty state visible: ${emptyVisible}`);

      results.push({
        name: "Drawer opens + WO empty state visible",
        passed: sheetVisible && emptyVisible,
        details: `Sheet: ${sheetVisible}, WO header: ${woHeaderVisible}, Empty state: ${emptyVisible}`,
      });

      // Close sheet
      await page.keyboard.press("Escape");
      await waitForDialogClose(page);
    } catch (err) {
      results.push({ name: "Drawer opens + WO empty state visible", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
      await page.keyboard.press("Escape").catch(() => null);
    }

    // ── TEST 7: Delete with confirmation ──────────────────────────
    console.log("\n🗑️  Test 7: Delete with confirmation dialog");
    try {
      await goToPlans(page);
      const row = planRow(page, TEST_PLAN_TITLE);
      await row.scrollIntoViewIfNeeded();
      // Delete icon button
      await row.getByRole("button", { name: `Delete ${TEST_PLAN_TITLE}` }).click({ timeout: 10000 });

      // DeletePlanDialog is a plain Dialog (role="dialog") with text "Delete maintenance plan"
      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
      const deleteDialog = page.locator('[role="dialog"]').filter({ hasText: "Delete maintenance plan" });
      const dialogVisible = await deleteDialog.isVisible({ timeout: 5000 }).catch(() => false);
      console.log(`   Delete dialog visible: ${dialogVisible}`);

      // Confirm button text is "Delete plan"
      await deleteDialog.getByRole("button", { name: "Delete plan" }).click({ timeout: 8000 });
      await waitForDialogClose(page);
      await page.waitForTimeout(1500);

      const remaining = await page.locator("table tbody tr").filter({ hasText: TEST_PLAN_TITLE }).count();
      const passed = remaining === 0;
      results.push({
        name: "Delete confirmation removes row",
        passed,
        details: passed ? "Row removed ✓" : `Row still present (count=${remaining})`,
      });
      if (passed) planCreated = false;
    } catch (err) {
      results.push({ name: "Delete confirmation removes row", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 8: Seed plan untouched ───────────────────────────────
    console.log("\n🌱 Test 8: Seed plan 'Montly oil change' untouched");
    try {
      await goToPlans(page);
      const seedExists = await page.locator("table tbody tr").filter({ hasText: DEMO_PLAN_TITLE }).count();
      results.push({
        name: "Seed plan 'Montly oil change' still present",
        passed: seedExists > 0,
        details: seedExists > 0 ? "Row found ✓" : "Row NOT found!",
      });
    } catch (err) {
      results.push({ name: "Seed plan 'Montly oil change' still present", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── Screenshots dark mode ──────────────────────────────────────
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "plans-dark.png") });
    console.log("📸 Dark screenshot saved → tests/screenshots/plans-dark.png");

  } catch (err) {
    console.error("\n💥 Unhandled error:", err.message);
    results.push({ name: "Script runner", passed: false, details: err.message });
  } finally {
    // ── API teardown ───────────────────────────────────────────────
    if (planCreated) {
      console.log(`\n🧹 Teardown: cleaning up test plans via API...`);
      const tok = apiToken || (await apiLogin().catch(() => null));
      if (tok) await apiDeleteTestPlans(tok);
      else console.warn("   ⚠️  Could not get API token for teardown.");
    }

    await browser.close();
  }

  // ── Report ─────────────────────────────────────────────────────
  console.log("\n=================================================");
  console.log("📊 Results");
  console.log("=================================================");
  const passCount = results.filter((r) => r.passed).length;
  const failCount = results.filter((r) => !r.passed).length;
  for (const r of results) {
    console.log(`  ${r.passed ? "✅ PASS" : "❌ FAIL"}: ${r.name}`);
    if (!r.passed || process.env.VERBOSE) console.log(`         ${r.details}`);
  }
  console.log(`\n${passCount}/${results.length} tests passed. ${failCount} failed.\n`);

  if (pageErrors.length) {
    console.log("⚠️  Page errors:");
    pageErrors.forEach((e) => console.log(`   ${e}`));
  }

  if (failCount > 0) process.exit(1);
}

runPlanTests().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
