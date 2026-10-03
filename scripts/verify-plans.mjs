#!/usr/bin/env node
/**
 * @file verify-plans.mjs
 * @description Playwright E2E verification for the /plans (Preventive Maintenance) page.
 *
 * Safety rules:
 *  - Test plans are titled "pw-pm-fe-<timestamp>" with frequency "daily" or "custom 30".
 *  - All created test plans (with 0 generated work orders) are DELETED in teardown via API at start and finish.
 *  - Never creates, edits, toggles or deletes the seed plan "Montly oil change"
 *    (id b21b53b6-113b-42af-b226-336b19d177a4).
 *  - Never calls /jobs/status.
 *
 * Tests:
 *  1. Create daily test plan → nextRunAt ~1 day out
 *  2. Edit ONLY title → request body has no frequency or intervalDays, nextRunAt unchanged
 *  3. Edit ONLY priority → request body has no frequency or intervalDays, nextRunAt unchanged
 *  4. Change frequency to custom 30 → nextRunAt ~30 days out, helper shows "New next run"
 *  5. Open drawer → Run 1 in schedule projection equals Next run
 *  6. Open edit form on plan with no asset/assignee → pickers show empty state; nothing changed then Save closes with NO network call
 *  7. 'yearly' not in frequency dropdown
 *  8. Delete with confirmation dialog
 *  9. Seed plan 'Montly oil change' untouched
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
const SCREENSHOT_DIR = path.resolve(__dirname, "../tests/screenshots");
const DEMO_PLAN_TITLE = "Montly oil change";
const TIMESTAMP = Date.now();
const TEST_PLAN_TITLE = `pw-pm-fe-${TIMESTAMP}`;

// Disable TLS cert verification for API calls to self-signed cert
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
  return d.accessToken || d.data?.accessToken || d.token;
}

async function apiDeleteTestPlans(token) {
  try {
    const r = await fetch(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const raw = await r.json();
    const list = Array.isArray(raw) ? raw : raw.data || raw.items || [];
    const testPlans = list.filter((p) => {
      if (!p.title?.startsWith("pw-pm-fe-")) return false;
      if (p.id === "b21b53b6-113b-42af-b226-336b19d177a4") return false;
      // Do not delete if work orders exist
      if (p.workOrders && Array.isArray(p.workOrders) && p.workOrders.length > 0) return false;
      if (typeof p.generatedWorkOrdersCount === "number" && p.generatedWorkOrdersCount > 0) return false;
      return true;
    });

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
  await page.waitForSelector("table, [data-testid='empty-state']", { timeout: 15000 }).catch(() => null);
  await page.waitForTimeout(1000);
}

async function openNewPlanDialog(page) {
  await page.getByRole("button", { name: /new plan/i }).click();
  await page.waitForSelector('[role="dialog"]', { timeout: 10000 });
  await page.waitForTimeout(300);
}

async function fillFrequency(page, frequency) {
  const dialog = page.locator('[role="dialog"]').last();
  const label = dialog.locator('label:has-text("Frequency")');
  const inputId = await label.getAttribute("for").catch(() => null);
  const freqBtn = inputId ? dialog.locator(`#${inputId}`) : dialog.locator('button[role="combobox"]').first();
  await freqBtn.click();
  await page.waitForTimeout(400);
  const option = page.locator('[role="listbox"]').getByRole("option", { name: new RegExp(`^${frequency}$`, "i") });
  await option.click({ timeout: 8000 });
  await page.waitForTimeout(300);
}

async function fillPriority(page, priority) {
  const dialog = page.locator('[role="dialog"]').last();
  const label = dialog.locator('label:has-text("Priority")');
  const inputId = await label.getAttribute("for").catch(() => null);
  const trigger = inputId ? dialog.locator(`#${inputId}`) : dialog.locator('button[role="combobox"]').nth(1);
  await trigger.click();
  await page.waitForTimeout(400);
  const option = page.locator('[role="listbox"]').getByRole("option", { name: new RegExp(`^${priority}$`, "i") });
  await option.click({ timeout: 8000 });
  await page.waitForTimeout(300);
}

async function fillPlanForm(page, { title, frequency, intervalDays } = {}) {
  const dialog = page.locator('[role="dialog"]').last();
  if (title !== undefined) {
    const inp = dialog.locator('input[name="title"], #plan-title');
    await inp.clear();
    await inp.fill(title);
  }
  if (frequency !== undefined) {
    await fillFrequency(page, frequency);
  }
  if (intervalDays !== undefined) {
    const inp = dialog.locator('input[name="intervalDays"], #plan-interval');
    await inp.clear();
    await inp.fill(String(intervalDays));
  }
}

async function submitPlanForm(page) {
  const dialog = page.locator('[role="dialog"]').last();
  await dialog.getByRole("button", { name: /save|create/i }).last().click();
}

async function waitForDialogClose(page) {
  await page.waitForFunction(
    () => document.querySelectorAll('[role="dialog"]').length === 0,
    null,
    { timeout: 10000 }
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
  let currentTitle = TEST_PLAN_TITLE;
  let initialNextRunText = "";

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

    // Clean leftovers at START of run
    console.log("🧹 Pre-flight: cleaning leftover test plans via API...");
    apiToken = await apiLogin();
    if (apiToken) {
      await apiDeleteTestPlans(apiToken);
    }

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

      await page.waitForSelector(`text="${TEST_PLAN_TITLE}"`, { timeout: 10000 });

      // Read "Next run" column (td index 2)
      const row = planRow(page, TEST_PLAN_TITLE);
      initialNextRunText = (await row.locator("td").nth(2).innerText()).trim();
      console.log(`   nextRunAt cell text: "${initialNextRunText}"`);

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      const dayAfter = new Date();
      dayAfter.setDate(dayAfter.getDate() + 2);
      const dayAfterStr = dayAfter.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      const normalize = (s) => s.replace(/\s+/g, " ").trim();
      const nxt = normalize(initialNextRunText);
      const passed = nxt === normalize(tomorrowStr) || nxt === normalize(dayAfterStr);

      results.push({
        name: "Create daily plan → nextRunAt ~1 day out",
        passed,
        details: `cell="${nxt}" expected="${normalize(tomorrowStr)}"`,
      });
    } catch (err) {
      results.push({ name: "Create daily plan → nextRunAt ~1 day out", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 2: Edit ONLY title ────────────────────────────────────
    console.log("\n✏️  Test 2: Edit ONLY title (no frequency or intervalDays sent, nextRunAt unchanged)");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);

      let capturedPatchBody = null;
      const requestListener = (req) => {
        if (req.method() === "PATCH" && req.url().includes("/preventive-maintenance/")) {
          try {
            capturedPatchBody = req.postDataJSON();
          } catch {
            capturedPatchBody = req.postData();
          }
        }
      };
      page.on("request", requestListener);

      await row.getByRole("button", { name: new RegExp(`Edit ${currentTitle}`, "i") }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      const renamedTitle = `${TEST_PLAN_TITLE}-renamed`;
      await fillPlanForm(page, { title: renamedTitle });
      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(1000);

      page.off("request", requestListener);
      console.log("   Captured PATCH body:", capturedPatchBody);

      currentTitle = renamedTitle;
      const updatedRow = planRow(page, currentTitle);
      const currentNextRunText = (await updatedRow.locator("td").nth(2).innerText()).trim();

      const noScheduleSent =
        capturedPatchBody &&
        capturedPatchBody.frequency === undefined &&
        capturedPatchBody.intervalDays === undefined &&
        capturedPatchBody.title === renamedTitle;
      const nextRunUnchanged = currentNextRunText === initialNextRunText;

      const passed = Boolean(noScheduleSent && nextRunUnchanged);
      results.push({
        name: "Edit ONLY title → no frequency/intervalDays sent, nextRunAt unchanged",
        passed,
        details: `noScheduleSent=${noScheduleSent}, nextRunUnchanged=${nextRunUnchanged} ("${currentNextRunText}")`,
      });
    } catch (err) {
      results.push({
        name: "Edit ONLY title → no frequency/intervalDays sent, nextRunAt unchanged",
        passed: false,
        details: err.message,
      });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 3: Edit ONLY priority ─────────────────────────────────
    console.log("\n⭐ Test 3: Edit ONLY priority (no frequency or intervalDays sent, nextRunAt unchanged)");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);

      let capturedPatchBody = null;
      const requestListener = (req) => {
        if (req.method() === "PATCH" && req.url().includes("/preventive-maintenance/")) {
          try {
            capturedPatchBody = req.postDataJSON();
          } catch {
            capturedPatchBody = req.postData();
          }
        }
      };
      page.on("request", requestListener);

      await row.getByRole("button", { name: new RegExp(`Edit ${currentTitle}`, "i") }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      await fillPriority(page, "High");
      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(1000);

      page.off("request", requestListener);
      console.log("   Captured PATCH body:", capturedPatchBody);

      const updatedRow = planRow(page, currentTitle);
      const currentNextRunText = (await updatedRow.locator("td").nth(2).innerText()).trim();

      const noScheduleSent =
        capturedPatchBody &&
        capturedPatchBody.frequency === undefined &&
        capturedPatchBody.intervalDays === undefined &&
        capturedPatchBody.priority === "high";
      const nextRunUnchanged = currentNextRunText === initialNextRunText;

      const passed = Boolean(noScheduleSent && nextRunUnchanged);
      results.push({
        name: "Edit ONLY priority → no frequency/intervalDays sent, nextRunAt unchanged",
        passed,
        details: `noScheduleSent=${noScheduleSent}, nextRunUnchanged=${nextRunUnchanged} ("${currentNextRunText}")`,
      });
    } catch (err) {
      results.push({
        name: "Edit ONLY priority → no frequency/intervalDays sent, nextRunAt unchanged",
        passed: false,
        details: err.message,
      });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 4: Change frequency to custom 30 ──────────────────────
    console.log("\n📅 Test 4: Change frequency to custom 30 (helper shows 'New next run', next run ~30d)");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);
      await row.getByRole("button", { name: new RegExp(`Edit ${currentTitle}`, "i") }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      const dialog = page.locator('[role="dialog"]').last();
      await fillPlanForm(page, { frequency: "Custom", intervalDays: 30 });
      await page.waitForTimeout(400);

      // Verify helper note contains "New next run"
      const helperText = await dialog.locator("text=/New next run/i").innerText().catch(() => "");
      console.log(`   Helper text found: "${helperText}"`);
      const helperVisible = helperText.toLowerCase().includes("new next run");

      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(1000);

      const updatedRow = planRow(page, currentTitle);
      const nextRunText = (await updatedRow.locator("td").nth(2).innerText()).trim();
      console.log(`   Updated nextRunAt cell text: "${nextRunText}"`);

      const expected = new Date();
      expected.setDate(expected.getDate() + 30);
      const lo = new Date(); lo.setDate(lo.getDate() + 28);
      const hi = new Date(); hi.setDate(hi.getDate() + 32);
      const nextRunDate = new Date(nextRunText);
      const dateInRange = nextRunDate >= lo && nextRunDate <= hi;

      const passed = helperVisible && dateInRange;
      results.push({
        name: "Change frequency to custom 30 → nextRunAt ~30d & helper shows 'New next run'",
        passed,
        details: `helperVisible=${helperVisible}, dateInRange=${dateInRange} ("${nextRunText}")`,
      });
    } catch (err) {
      results.push({
        name: "Change frequency to custom 30 → nextRunAt ~30d & helper shows 'New next run'",
        passed: false,
        details: err.message,
      });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 5: Drawer projection: Run 1 equals Next run ──────────
    console.log("\n📂 Test 5: Drawer projection: Run 1 equals Next run");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);
      await row.scrollIntoViewIfNeeded();

      // Click row to open drawer
      await row.locator("td").first().click({ timeout: 10000 });
      await page.waitForTimeout(1500);

      const drawer = page.locator('[role="dialog"]').filter({ hasText: currentTitle });
      await drawer.waitFor({ state: "visible", timeout: 8000 });

      // Read Next run from Overview section
      const overviewNextRun = (
        await drawer.locator("span:has-text('Next run') + span").innerText()
      ).trim();

      // Read Run 1 from NextRunsPreview
      const run1Date = (
        await drawer
          .locator('[data-slot="next-runs-preview"] [data-run-index="1"] span.font-mono')
          .innerText()
      ).trim();

      console.log(`   Drawer Overview Next run: "${overviewNextRun}"`);
      console.log(`   Drawer Projection Run 1:   "${run1Date}"`);

      const passed = Boolean(overviewNextRun && run1Date && overviewNextRun === run1Date);
      results.push({
        name: "Drawer projection: Run 1 equals Next run",
        passed,
        details: `Overview="${overviewNextRun}", Run 1="${run1Date}" (match=${passed})`,
      });

      await page.keyboard.press("Escape");
      await waitForDialogClose(page);
    } catch (err) {
      results.push({
        name: "Drawer projection: Run 1 equals Next run",
        passed: false,
        details: err.message,
      });
      console.log(`   FAIL: ${err.message}`);
      await page.keyboard.press("Escape").catch(() => null);
    }

    // ── TEST 6: Empty pickers show empty state & No-change Save closes without API call ─
    console.log("\n🔍 Test 6: Empty pickers show empty state & No-change Save closes with NO API call");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);
      await row.getByRole("button", { name: new RegExp(`Edit ${currentTitle}`, "i") }).click({ timeout: 10000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

      const dialog = page.locator('[role="dialog"]').last();

      // Check Asset picker display text
      const assetTrigger = dialog.locator('label:has-text("Asset")').locator("..").locator('button[role="combobox"]');
      const assetTriggerText = (await assetTrigger.innerText()).trim();

      // Check Assigned to picker display text
      const assigneeTrigger = dialog.locator('label:has-text("Assigned to")').locator("..").locator('button[role="combobox"]');
      const assigneeTriggerText = (await assigneeTrigger.innerText()).trim();

      console.log(`   Asset picker text: "${assetTriggerText}"`);
      console.log(`   Assignee picker text: "${assigneeTriggerText}"`);

      const assetEmpty = assetTriggerText.toLowerCase().includes("none") || assetTriggerText.toLowerCase().includes("select");
      const assigneeEmpty = assigneeTriggerText.toLowerCase().includes("none") || assigneeTriggerText.toLowerCase().includes("select");

      // Track network calls on Save
      let apiCallMade = false;
      const patchWatcher = (req) => {
        if (req.method() === "PATCH" && req.url().includes("/preventive-maintenance/")) {
          apiCallMade = true;
        }
      };
      page.on("request", patchWatcher);

      // Click "Save changes" without changing anything
      await submitPlanForm(page);
      await waitForDialogClose(page);
      await page.waitForTimeout(500);

      page.off("request", patchWatcher);
      console.log(`   API call made on no-change Save: ${apiCallMade}`);

      const passed = assetEmpty && assigneeEmpty && !apiCallMade;
      results.push({
        name: "Empty pickers show empty state & Save with no changes makes NO API call",
        passed,
        details: `assetEmpty=${assetEmpty}, assigneeEmpty=${assigneeEmpty}, apiCallMade=${apiCallMade}`,
      });
    } catch (err) {
      results.push({
        name: "Empty pickers show empty state & Save with no changes makes NO API call",
        passed: false,
        details: err.message,
      });
      console.log(`   FAIL: ${err.message}`);
      await page.keyboard.press("Escape").catch(() => null);
    }

    // ── TEST 7: 'yearly' not in dropdown ──────────────────────────
    console.log("\n🔒 Test 7: 'yearly' not in frequency dropdown");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);
      await row.getByRole("button", { name: new RegExp(`Edit ${currentTitle}`, "i") }).click({ timeout: 10000 });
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
    }

    // ── TEST 8: Delete with confirmation ──────────────────────────
    console.log("\n🗑️  Test 8: Delete with confirmation dialog");
    try {
      await goToPlans(page);
      const row = planRow(page, currentTitle);
      await row.scrollIntoViewIfNeeded();

      await row.getByRole("button", { name: new RegExp(`Delete ${currentTitle}`, "i") }).click({ timeout: 10000 });

      await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
      const deleteDialog = page.locator('[role="dialog"]').filter({ hasText: "Delete maintenance plan" });
      await deleteDialog.isVisible({ timeout: 5000 }).catch(() => false); // wait for dialog to settle

      await deleteDialog.getByRole("button", { name: "Delete plan" }).click({ timeout: 8000 });
      await waitForDialogClose(page);
      await page.waitForTimeout(1500);

      const remaining = await page.locator("table tbody tr").filter({ hasText: currentTitle }).count();
      const passed = remaining === 0;
      results.push({
        name: "Delete confirmation removes row",
        passed,
        details: passed ? "Row removed ✓" : `Row still present (count=${remaining})`,
      });
    } catch (err) {
      results.push({ name: "Delete confirmation removes row", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ── TEST 9: Seed plan untouched (verified via API) ────────────
    console.log("\n🌱 Test 9: Seed plan 'Montly oil change' untouched (via API)");
    try {
      const seedToken = apiToken || (await apiLogin());
      const r = await fetch(`${API_BASE}/preventive-maintenance`, {
        headers: { Authorization: `Bearer ${seedToken}` },
      });
      const raw = await r.json();
      const list = Array.isArray(raw) ? raw : raw.data || raw.items || [];
      const seedPlan = list.find((p) => p.id === "b21b53b6-113b-42af-b226-336b19d177a4");
      const passed = Boolean(seedPlan && seedPlan.title === DEMO_PLAN_TITLE);
      results.push({
        name: "Seed plan 'Montly oil change' still present",
        passed,
        details: passed ? `Found in API: "${seedPlan.title}" ✓` : "NOT found in API!",
      });
      if (passed) {
        console.log(`   ✅ Seed plan "${seedPlan.title}" exists in API`);
      } else {
        console.log("   ❌ Seed plan not found in API!");
      }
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
    console.log(`\n🧹 Teardown: cleaning up leftover test plans via API...`);
    const tok = apiToken || (await apiLogin().catch(() => null));
    if (tok) {
      await apiDeleteTestPlans(tok);
    } else {
      console.warn("   ⚠️  Could not get API token for teardown.");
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
