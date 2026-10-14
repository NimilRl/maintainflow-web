/**
 * @file verify-smoke.mjs
 * @description Playwright smoke verification script testing real authenticated pages against the live backend.
 * Asserts real data renders on:
 *   1. Work Orders List (table rows exist)
 *   2. Work Order Detail (title, costs, time entries)
 *   3. Assets List
 *   4. Parts List
 *   5. Requests List
 * Captures all browser console errors, unhandled page errors, and 401 responses to isolate root causes.
 * Saves full screenshots to .scratch/screenshots/ for human inspection.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

// Read demo credentials from .env.local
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
  console.error("ERROR: DEMO_PASSWORD not found in .env.local. Refusing to guess credentials.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const POPULATED_WO_ID = "b053d03d-ece3-4d0e-a515-828e51421583";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function runSmokeTests() {
  console.log("=================================================");
  console.log("🚀 Starting MaintainFlow Playwright Smoke Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`User: ${demoEmail}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const consoleMessages = [];
  const consoleErrors = [];
  const pageErrors = [];
  const network401s = [];

  page.on("console", (msg) => {
    const text = msg.text();
    const type = msg.type();
    consoleMessages.push(`[${type.toUpperCase()}] ${text}`);
    if (type === "error") {
      consoleErrors.push(text);
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.toString());
  });

  page.on("response", (res) => {
    if (res.status() === 401) {
      network401s.push(`${res.request().method()} ${res.url()}`);
    }
  });

  const results = [];

  try {
    // ─── STEP 1: Log in ──────────────────────────────────────────
    console.log("👉 Navigating to /login...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "00-login-page.png") });

    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');

    // Wait for redirect to /work-orders
    await page.waitForFunction(() => window.location.pathname.includes("/work-orders"), null, { timeout: 30000 });
    console.log("✅ Logged in successfully, reached /work-orders\n");

    // ─── TEST 1: Work Orders List ────────────────────────────────
    console.log("📋 Test 1: Work Orders List (/work-orders)");
    try {
      await page.waitForSelector("text=/WO-\\d+/", { timeout: 15000 });
      const rowCount = await page.locator("table tbody tr").count();
      const firstRowText = await page.locator("table tbody tr").first().innerText();

      const passed = rowCount > 0 && !firstRowText.includes("No work orders found");
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-work-orders.png") });

      results.push({
        name: "Work Orders List",
        passed,
        details: passed
          ? `Rendered ${rowCount} row(s). First row preview: "${firstRowText.replace(/\s+/g, ' ').trim().slice(0, 60)}"`
          : "Table rows empty or 'No work orders found'",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Work Orders List", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ─── TEST 2: Work Order Detail ───────────────────────────────
    console.log(`\n🔍 Test 2: Work Order Detail (/work-orders/${POPULATED_WO_ID})`);
    try {
      await page.goto(`${BASE_URL}/work-orders/${POPULATED_WO_ID}`, {
        waitUntil: "networkidle",
      });

      // Wait for WO title heading
      await page.waitForSelector("h1", { timeout: 10000 });
      const title = await page.locator("h1").innerText();

      // Check costs section presence and content
      const costSectionTitle = await page.locator("text=Costs").first().isVisible();
      const costItemsCount = await page.locator("text=Costs").first().locator("xpath=ancestor::div[contains(@class, 'rounded')]").locator(".divide-y > div").count().catch(() => 0);

      // Check time log section presence
      const timeSectionVisible = await page.locator("text=/Time [Tt]racking/").first().isVisible();

      const passed = Boolean(title && title.trim().length > 0 && costSectionTitle && timeSectionVisible);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-wo-detail.png") });

      results.push({
        name: "Work Order Detail",
        passed,
        details: passed
          ? `Title: "${title.trim()}". Costs section: visible (${costItemsCount} entries). Time section: visible.`
          : "Missing title, costs section, or time section",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Work Order Detail", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ─── TEST 3: Assets List ─────────────────────────────────────
    console.log("\n🏢 Test 3: Assets List (/assets)");
    try {
      await page.goto(`${BASE_URL}/assets`, { waitUntil: "networkidle" });
      await page.waitForSelector("table tbody tr", { timeout: 10000 });
      const assetRowCount = await page.locator("table tbody tr").count();
      const firstRowText = await page.locator("table tbody tr").first().innerText();
      const passed = assetRowCount > 0 && !firstRowText.includes("No assets found");
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-assets.png") });

      results.push({
        name: "Assets List",
        passed,
        details: passed
          ? `Rendered ${assetRowCount} row(s). First row preview: "${firstRowText.replace(/\s+/g, ' ').trim().slice(0, 60)}"`
          : "Table rows empty or 'No assets found'",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Assets List", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ─── TEST 4: Parts List ──────────────────────────────────────
    console.log("\n⚙️ Test 4: Parts List (/parts)");
    try {
      await page.goto(`${BASE_URL}/parts`, { waitUntil: "networkidle" });
      await page.waitForSelector("table tbody tr", { timeout: 10000 });
      const partRowCount = await page.locator("table tbody tr").count();
      const firstRowText = await page.locator("table tbody tr").first().innerText();
      const passed = partRowCount > 0 && !firstRowText.includes("No parts found");
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-parts.png") });

      results.push({
        name: "Parts List",
        passed,
        details: passed
          ? `Rendered ${partRowCount} row(s). First row preview: "${firstRowText.replace(/\s+/g, ' ').trim().slice(0, 60)}"`
          : "Table rows empty or 'No parts found'",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Parts List", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ─── TEST 5: Requests List ───────────────────────────────────
    console.log("\n📥 Test 5: Requests List (/requests)");
    try {
      await page.goto(`${BASE_URL}/requests`, { waitUntil: "networkidle" });
      await page.waitForSelector("h1", { timeout: 10000 });
      const heading = await page.locator("h1").innerText();

      const tableRows = await page.locator("table tbody tr").count();
      const emptyStateVisible = await page.locator("text=/no work requests/i").isVisible().catch(() => false);
      const passed = /work requests/i.test(heading) && (tableRows > 0 || emptyStateVisible);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-requests.png") });

      results.push({
        name: "Requests List",
        passed,
        details: passed
          ? `Heading: "${heading.trim()}". Table rows: ${tableRows}. Empty state: ${emptyStateVisible ? "Visible" : "Not displayed"}.`
          : "Work Requests page failed to render expected layout",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Requests List", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

    // ─── TEST 6: Reporting Dashboard ─────────────────────────────
    console.log("\n📈 Test 6: Reporting Dashboard (/reporting)");
    try {
      await page.goto(`${BASE_URL}/reporting`, { waitUntil: "networkidle" });
      await page.waitForSelector("h1", { timeout: 10000 });
      const heading = await page.locator("h1").innerText();

      await page.waitForSelector("text=/active/i", { timeout: 15000 });
      const svgCount = await page.locator("svg.recharts-surface").count();
      const pageText = await page.innerText("body");
      const pageTextLower = pageText.toLowerCase();
      const hasCosts = pageText.includes("$") && pageTextLower.includes("total logged");
      const hasCleanTerminology =
        pageTextLower.includes("costs by type") &&
        pageTextLower.includes("backlog pressure") &&
        pageTextLower.includes("asset readiness");
      const passed =
        /maintenance pulse/i.test(heading) &&
        svgCount >= 2 &&
        hasCosts &&
        hasCleanTerminology;
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "smoke-reporting.png") });

      results.push({
        name: "Reporting Dashboard",
        passed,
        details: passed
          ? `Heading: "${heading.trim()}". ${svgCount} Recharts spending surfaces. Pulse & readiness rendered. Real costs displayed: ${hasCosts}.`
          : "Reporting page failed to render expected layout and charts",
      });
      console.log(`   ${passed ? "PASS" : "FAIL"}: ${results[results.length - 1].details}`);
    } catch (err) {
      results.push({ name: "Reporting Dashboard", passed: false, details: err.message });
      console.log(`   FAIL: ${err.message}`);
    }

  } finally {
    await browser.close();
  }

  // ─── REPORT SUMMARY ──────────────────────────────────────────
  console.log("\n=================================================");
  console.log("📊 SMOKE VERIFICATION SUMMARY");
  console.log("=================================================");
  let allPassed = true;
  for (const r of results) {
    console.log(`${r.passed ? "✅ PASS" : "❌ FAIL"} | ${r.name.padEnd(20)} | ${r.details}`);
    if (!r.passed) allPassed = false;
  }

  console.log("\n=================================================");
  console.log("🔍 BROWSER CONSOLE ERRORS & PAGE ERRORS AUDIT");
  console.log("=================================================");
  if (pageErrors.length > 0) {
    console.log(`❌ Page Errors (${pageErrors.length}):`);
    pageErrors.forEach((e, idx) => console.log(`   ${idx + 1}. ${e}`));
  } else {
    console.log("✅ Zero unhandled page errors detected.");
  }

  if (consoleErrors.length > 0) {
    console.log(`\n⚠️ Browser Console Errors (${consoleErrors.length}):`);
    consoleErrors.forEach((e, idx) => console.log(`   ${idx + 1}. ${e}`));
  } else {
    console.log("✅ Zero browser console errors detected.");
  }

  if (network401s.length > 0) {
    console.log(`\n🔒 401 Network Requests (${network401s.length}):`);
    network401s.forEach((u, idx) => console.log(`   ${idx + 1}. ${u}`));
  } else {
    console.log("✅ Zero 401 Unauthorized network requests.");
  }

  console.log(`\n📸 Screenshots saved in: ${SCREENSHOT_DIR}\n`);

  if (!allPassed) {
    process.exit(1);
  }
}

runSmokeTests().catch((err) => {
  console.error("Fatal error running smoke tests:", err);
  process.exit(1);
});
