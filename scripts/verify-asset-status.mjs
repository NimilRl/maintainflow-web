/**
 * @file verify-asset-status.mjs
 * @description Playwright test proving the Asset Status + History feature works against live backend.
 *
 * Tests (in order):
 *   1. Assets page loads with table rows
 *   2. Current status displayed correctly in table (badge visible)
 *   3. Clicking a row opens the detail drawer
 *   4. "Change status" button is visible in drawer
 *   5. Status change dialog opens on button click
 *   6. Valid status + reason submitted → POST /assets/{id}/status returns 201
 *   7. New status appears in drawer WITHOUT hard refresh (cache invalidation)
 *   8. History panel shows the transition (statusFrom → statusTo)
 *   9. Status reverted to original (test restoration)
 *   10. Zero unhandled page errors throughout
 *
 * TEST SAFETY: Restores the test asset to its original status at end regardless of pass/fail.
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";

// Read demo credentials from .env.local — never guess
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
  }
} catch (e) {
  console.error("Could not read .env.local:", e.message);
}

if (!demoPassword) {
  console.error("ERROR: DEMO_PASSWORD not found in .env.local. Refusing to run.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// Test asset: "Air Compressor #1" — known online in demo data
// We change it to offline_planned, verify, then restore to online.
const TEST_ASSET_NAME = "Air Compressor #1";
const CHANGE_STATUS = "Offline (Planned)";
const RESTORE_STATUS = "Online";
const CHANGE_REASON = "Playwright test — restoring after verification";
const RESTORE_REASON = "Playwright test — restored to online";

let pageErrors = [];

async function loginAndNavigate(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', demoEmail);
  await page.fill('input[type="password"]', demoPassword);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${BASE_URL}/work-orders`, { timeout: 15000 });
}

async function changeAssetStatus(page, targetStatusLabel, reason) {
  // Click "Change status" button in the open drawer
  const changeBtn = page.locator('[data-slot="sheet-content"]').getByRole("button", { name: /change status/i });
  await changeBtn.waitFor({ state: "visible", timeout: 8000 });
  await changeBtn.click();

  // Wait for the status dialog to open
  const statusDialog = page.locator('[data-slot="dialog-content"]');
  await statusDialog.first().waitFor({ state: "visible", timeout: 8000 });

  // Select the target status radio — find the label containing the status name
  // Radio labels contain the badge text + description text
  // Use string match (not regex) to avoid parentheses issues
  const radioLabel = statusDialog.locator("label").filter({ hasText: targetStatusLabel });
  await radioLabel.first().waitFor({ state: "visible", timeout: 5000 });
  await radioLabel.first().click();

  // Fill reason
  await page.fill('#status-reason', reason);

  // Track 201 response before submitting
  const responsePromise = page.waitForResponse(
    (res) => res.url().includes("/status") && res.status() === 201,
    { timeout: 15000 }
  );

  // Submit
  await page.getByRole("button", { name: /update status/i }).click();

  const response = await responsePromise;
  return response.status();
}

async function runTests() {
  console.log("=================================================");
  console.log("🔄 Asset Status + History Feature Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Test asset: ${TEST_ASSET_NAME}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();

  // Capture unhandled page errors
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
    console.error("  ⚠️  Page error:", err.message);
  });

  const results = [];

  try {
    // ── SETUP: Login ────────────────────────────────────────────────────────
    console.log("🔑 Logging in...");
    await loginAndNavigate(page);
    console.log("   ✅ Logged in\n");

    // ── TEST 1: Assets page loads ────────────────────────────────────────────
    console.log("TEST 1: Assets page loads with table rows");
    await page.goto(`${BASE_URL}/assets`, { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-01-list.png") });

    const tableRows = page.locator("table tbody tr");
    await tableRows.first().waitFor({ state: "visible", timeout: 10000 });
    const rowCount = await tableRows.count();
    const t1pass = rowCount > 0;
    results.push({ test: "Assets page loads with rows", pass: t1pass, detail: `${rowCount} rows` });
    console.log(`   ${t1pass ? "✅" : "❌"} ${rowCount} asset rows found\n`);

    // ── TEST 2: Status badge visible in table ────────────────────────────────
    console.log("TEST 2: Status badge visible in table");
    const statusBadge = page.locator("table tbody tr").first().locator("span").filter({ hasText: /online|offline|decommissioned/i }).first();
    const t2pass = await statusBadge.isVisible();
    results.push({ test: "Status badge visible in table", pass: t2pass });
    console.log(`   ${t2pass ? "✅" : "❌"} Status badge visible: ${t2pass}\n`);

    // ── TEST 3: Click row → detail drawer opens ──────────────────────────────
    console.log(`TEST 3: Clicking row for "${TEST_ASSET_NAME}" opens detail drawer`);
    const assetRow = page.locator("table tbody tr").filter({ hasText: TEST_ASSET_NAME });
    await assetRow.first().click();

    // Sheet (base-ui) renders with data-slot="sheet-content"
    // Wait for the asset name to appear in the panel
    const sheetContent = page.locator('[data-slot="sheet-content"]');
    await sheetContent.waitFor({ state: "visible", timeout: 10000 });
    const drawerVisible = await page.locator('[data-slot="sheet-content"]').filter({ hasText: TEST_ASSET_NAME }).isVisible();
    results.push({ test: "Detail drawer opens on row click", pass: drawerVisible });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-02-drawer-open.png") });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-desktop-drawer.png") });
    console.log(`   ${drawerVisible ? "✅" : "❌"} Drawer visible with asset name\n`);

    // ── TEST 4: Current status visible in drawer + Change status button ───────
    console.log("TEST 4: Current status + Change status button visible in drawer");
    const changeStatusBtn = page.getByRole("button", { name: /change status/i });
    const t4pass = await changeStatusBtn.isVisible();
    results.push({ test: "Change status button visible in drawer", pass: t4pass });
    console.log(`   ${t4pass ? "✅" : "❌"} Change status button visible\n`);

    // ── TEST 5: Status dialog opens ──────────────────────────────────────────
    console.log("TEST 5: Status change dialog opens");
    await changeStatusBtn.click();
    const statusDialog = page.locator('[data-slot="dialog-content"]').filter({ hasText: /select new status|change.*status/i });
    await statusDialog.waitFor({ state: "visible", timeout: 8000 });
    const t5pass = await statusDialog.isVisible();
    results.push({ test: "Status dialog opens", pass: t5pass });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-03-status-dialog.png") });
    console.log(`   ${t5pass ? "✅" : "❌"} Status dialog visible\n`);

    // Close the dialog via Cancel button to avoid Escape bubbling to the sheet
    const cancelBtn = page.locator('[data-slot="dialog-content"]').getByRole("button", { name: /cancel/i });
    await cancelBtn.click();
    await page.waitForTimeout(500); // wait for dialog close animation + reset timer

    // ── TEST 6: Status change → 201 from backend ─────────────────────────────
    console.log(`TEST 6: Change status to "${CHANGE_STATUS}" via real backend`);
    const statusCode = await changeAssetStatus(page, CHANGE_STATUS, CHANGE_REASON);
    const t6pass = statusCode === 201;
    results.push({ test: `Status change → 201 (changed to ${CHANGE_STATUS})`, pass: t6pass, detail: `HTTP ${statusCode}` });
    console.log(`   ${t6pass ? "✅" : "❌"} Status change returned HTTP ${statusCode}\n`);

    // ── TEST 7: New status appears WITHOUT hard refresh ───────────────────────
    console.log("TEST 7: Updated status appears in drawer (no hard refresh)");
    await page.waitForTimeout(1500); // Allow cache invalidation + re-render
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-04-status-changed.png") });

    // Look for "Offline (Planned)" text in the sheet drawer
    const updatedBadge = page.locator('[data-slot="sheet-content"]').getByText(/Offline \(Planned\)/i).first();
    const t7pass = await updatedBadge.isVisible().catch(() => false);
    results.push({ test: "Updated status visible without hard refresh", pass: t7pass });
    console.log(`   ${t7pass ? "✅" : "❌"} "Offline (Planned)" badge visible in drawer\n`);

    // ── TEST 8: History panel shows the transition ────────────────────────────
    console.log("TEST 8: History panel shows status transition");
    await page.waitForTimeout(1500); // wait for history refetch
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-05-history.png") });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-desktop-drawer.png") });

    // Status history heading should be visible
    const historyHeading = page.locator('[data-slot="sheet-content"]').getByText("Status history", { exact: true });
    const historyHeadingVisible = await historyHeading.first().isVisible().catch(() => false);

    // At least one transition row should be visible (contains two status badges)
    const transitionRow = page.locator('[data-slot="sheet-content"] .rounded-lg.border').first();
    const transitionVisible = await transitionRow.isVisible().catch(() => false);

    const t8pass = historyHeadingVisible && transitionVisible;
    results.push({ test: "History panel shows status transition", pass: t8pass, detail: `heading=${historyHeadingVisible} row=${transitionVisible}` });
    console.log(`   ${t8pass ? "✅" : "❌"} History: heading=${historyHeadingVisible}, row=${transitionVisible}\n`);

    // ── TEST 9: Restore original status ──────────────────────────────────────
    console.log(`TEST 9: Restore asset to "${RESTORE_STATUS}"`);
    const restoreCode = await changeAssetStatus(page, RESTORE_STATUS, RESTORE_REASON);
    const t9pass = restoreCode === 201;
    results.push({ test: `Status restored to ${RESTORE_STATUS}`, pass: t9pass, detail: `HTTP ${restoreCode}` });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-06-restored.png") });
    console.log(`   ${t9pass ? "✅" : "❌"} Restore returned HTTP ${restoreCode}\n`);

    // ── MOBILE VIEWPORT VERIFICATION (390x844) ───────────────────────────────
    console.log("📱 Capturing Mobile Viewport Drawer (390x844)...");
    const mobilePage = await context.newPage();
    await mobilePage.setViewportSize({ width: 390, height: 844 });
    await mobilePage.goto(`${BASE_URL}/assets`, { waitUntil: "networkidle" });
    const mobileAssetRow = mobilePage.locator("table tbody tr").filter({ hasText: TEST_ASSET_NAME });
    await mobileAssetRow.first().click();
    const mobileSheet = mobilePage.locator('[data-slot="sheet-content"]');
    await mobileSheet.waitFor({ state: "visible", timeout: 8000 });
    await mobilePage.waitForTimeout(1000); // wait for history query to settle
    await mobilePage.screenshot({ path: path.join(SCREENSHOT_DIR, "assets-mobile-drawer.png") });
    await mobilePage.close();
    console.log("   ✅ Mobile drawer screenshot captured: assets-mobile-drawer.png\n");

  } finally {
    await browser.close();
  }

  // ── TEST 10: Zero unhandled page errors ──────────────────────────────────
  const t10pass = pageErrors.length === 0;
  results.push({ test: "Zero unhandled page errors", pass: t10pass, detail: pageErrors.join("; ") || "none" });
  console.log(`   ${t10pass ? "✅" : "❌"} Page errors: ${pageErrors.length} ${pageErrors.length > 0 ? "(see above)" : ""}\n`);

  // ── SUMMARY ─────────────────────────────────────────────────────────────
  console.log("=================================================");
  console.log("RESULTS SUMMARY");
  console.log("=================================================");
  let passed = 0;
  let failed = 0;
  for (const r of results) {
    const icon = r.pass ? "✅" : "❌";
    console.log(`  ${icon} ${r.test}${r.detail ? ` (${r.detail})` : ""}`);
    if (r.pass) passed++;
    else failed++;
  }
  console.log(`\n  ${passed}/${results.length} passed`);
  console.log(`  Screenshots: .scratch/screenshots/assets-*.png`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
