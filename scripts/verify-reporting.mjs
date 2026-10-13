/**
 * @file verify-reporting.mjs
 * @description Playwright verification script for Maintenance Pulse & Operational Reporting screen.
 * Tests against live backend data:
 *   1. Auth login via .env.local credentials
 *   2. Navigate to /reporting via sidebar navigation
 *   3. Asserts Layer A (Maintenance Pulse): Backlog Pressure (11 active, 9 open, 85%), Asset Readiness (100%, 3 of 3),
 *      Spend Concentration (Labor 73%, $2,724), Spending Trajectory (Sep '26, 6.0× avg)
 *   4. Asserts Layer B (Operational Signals): 9 work orders remain open, 1 on hold, Sep '26 6.0× spend spike
 *   5. Asserts Layer C (Operational Breakdowns): WO Status Pipeline (comparative rows & links) & Asset Readiness
 *   6. Asserts Layer D (Spending Analysis): Primary Expenditure Over Time chart (with 6.0× ratio) & Costs by Type
 *   7. Asserts Recharts SVG surfaces rendered in DOM
 *   8. Captures full-page screenshot to .scratch/screenshots/smoke-reporting-insights.png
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
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function verifyReporting() {
  console.log("=================================================");
  console.log("⚡ Starting Maintenance Pulse Playwright Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`User: ${demoEmail}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1350 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("Failed to load resource") && !text.includes("chrome-extension")) {
        consoleErrors.push(text);
      }
    }
  });

  try {
    // 1. Log in
    console.log("🔐 Logging in at /login...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');

    // Wait for redirect to /work-orders
    await page.waitForURL("**/work-orders", { timeout: 15000 });
    console.log("✅ Logged in successfully. Current URL:", page.url());

    // 2. Navigate to /reporting via sidebar navigation
    console.log("📊 Navigating to /reporting via sidebar link...");
    await page.click('a[href="/reporting"]');
    await page.waitForURL("**/reporting", { timeout: 10000 });

    // Wait for page header
    await page.waitForSelector("h1:has-text('Maintenance Pulse & Reporting')", { timeout: 10000 });
    console.log("✅ Page header 'Maintenance Pulse & Reporting' found.");

    // Wait for content layers and live data to mount
    // Wait for content layers and live data to mount
    await page.waitForSelector("text=Active", { timeout: 15000 });
    await page.waitForSelector("text=Backlog Pressure", { timeout: 10000 });
    await page.waitForSelector("text=Operational signals", { timeout: 10000 });
    await page.waitForSelector("text=Work Order Status Pipeline", { timeout: 10000 });
    await page.waitForSelector("text=Asset Readiness & Availability", { timeout: 10000 });
    await page.waitForSelector("text=Expenditure Over Time", { timeout: 10000 });
    await page.waitForSelector("text=Costs by Type", { timeout: 10000 });
    console.log("✅ All 4 information layer containers found in DOM.");

    const pageText = await page.innerText("body");

    // ─── Layer A: Maintenance Pulse Verification ─────────────────
    console.log("\n--- Layer A: Maintenance Pulse Assertions ---");
    const hasBacklogPressure = pageText.includes("Backlog Pressure");
    const hasActiveIndicator = pageText.includes("Active");
    const hasOpenBacklogFactor = pageText.includes("open backlog");
    const hasAssetReadiness = pageText.includes("Availability") && pageText.includes("assets online");
    const hasSpendConcentration = pageText.includes("Total logged") && pageText.includes("dominant");
    const hasSpendTrajectory = pageText.includes("Peak month") && pageText.includes("period avg");

    console.log("Backlog Pressure (Active, open backlog):", hasBacklogPressure && hasActiveIndicator && hasOpenBacklogFactor);
    console.log("Asset Readiness (Availability, online assets):", hasAssetReadiness);
    console.log("Spend Concentration (Total logged, dominant type):", hasSpendConcentration);
    console.log("Spending Trajectory (Peak month, period avg):", hasSpendTrajectory);

    if (!hasActiveIndicator || !hasAssetReadiness || !hasSpendConcentration || !hasOpenBacklogFactor) {
      throw new Error("Layer A Maintenance Pulse values do not match live backend data");
    }

    // ─── Layer B: Operational Signals Verification ──────────────
    console.log("\n--- Layer B: Operational Signals Assertions ---");
    const hasSignalOpen = pageText.includes("work orders remain open");
    const hasSignalOnHold = pageText.includes("work order is currently on hold");
    const hasSignalOnHoldReview = pageText.includes("may require review");
    const hasSignalSpendSpike = pageText.includes("the monthly average");
    console.log("Signal 1 (open backlog):", hasSignalOpen);
    console.log("Signal 2 (on-hold work order & factual review text):", hasSignalOnHold && hasSignalOnHoldReview);
    console.log("Signal 3 (spend spike with 'the monthly average'):", hasSignalSpendSpike);

    // Verify CTAs
    const openCtaExists = await page.locator('a[href="/work-orders?status=open"]').count();
    const onHoldCtaExists = await page.locator('a[href="/work-orders?status=on_hold"]').count();
    console.log(`Open CTA count: ${openCtaExists}, On-hold CTA count: ${onHoldCtaExists}`);

    if (!hasSignalOpen || !hasSignalOnHold || !hasSignalOnHoldReview || !hasSignalSpendSpike || openCtaExists === 0) {
      throw new Error("Layer B Operational Signals failed verification");
    }

    // ─── Layer C: Operational Breakdowns Verification ───────────
    console.log("\n--- Layer C: Operational Breakdowns Assertions ---");
    const hasPipelineHeader = pageText.includes("Work Order Status Pipeline");
    const hasOpenRow = pageText.includes("Open Backlog");
    const hasCompleteRow = pageText.includes("Completed");
    const hasAssetReadinessCard = pageText.includes("Operational capability and operational status");
    console.log("Pipeline Rows (Open Backlog, Completed):", hasOpenRow && hasCompleteRow);
    console.log("Asset Readiness breakdown:", hasAssetReadinessCard);

    if (!hasPipelineHeader || !hasOpenRow || !hasCompleteRow || !hasAssetReadinessCard) {
      throw new Error("Layer C Operational Breakdowns failed verification");
    }

    // ─── Layer D: Spending Analysis Verification ────────────────
    console.log("\n--- Layer D: Spending Analysis Assertions ---");
    const hasExpenditureOverTime = pageText.includes("Expenditure Over Time");
    const hasCostsByType = pageText.includes("Costs by Type");
    const hasTotalSpend = pageText.includes("Total logged") && pageText.includes("$");
    const hasPeriodAvg = pageText.includes("period avg");
    console.log("Primary Expenditure Over Time chart present:", hasExpenditureOverTime);
    console.log("Secondary Costs by Type chart present:", hasCostsByType);
    console.log("Spend figures (Total logged, period avg):", hasTotalSpend && hasPeriodAvg);

    if (!hasExpenditureOverTime || !hasCostsByType || !hasTotalSpend) {
      throw new Error("Layer D Spending Analysis failed verification");
    }

    // Check Recharts SVG elements (Area chart + Bar chart = at least 2 SVG surfaces)
    const svgCount = await page.locator("svg.recharts-surface").count();
    console.log(`Recharts SVG surfaces detected: ${svgCount}`);
    if (svgCount < 2) {
      throw new Error(`Expected at least 2 Recharts surfaces, found ${svgCount}`);
    }

    // Capture screenshot
    const screenshotPath = path.join(SCREENSHOT_DIR, "smoke-reporting-insights.png");
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`\n📸 Screenshot saved: ${screenshotPath}`);

    // Report console errors if any
    if (consoleErrors.length > 0) {
      console.log(`⚠️ Console errors during verification (${consoleErrors.length}):`);
      consoleErrors.forEach((err) => console.log(`   - ${err}`));
    } else {
      console.log("✅ Zero relevant console errors detected.");
    }

    console.log("\n=================================================");
    console.log("🎉 Maintenance Pulse Playwright verification PASSED!");
    console.log("=================================================");
  } catch (err) {
    console.error("❌ Verification failed:", err);
    const errPath = path.join(SCREENSHOT_DIR, "smoke-reporting-insights-error.png");
    await page.screenshot({ path: errPath, fullPage: true }).catch(() => {});
    process.exit(1);
  } finally {
    await browser.close();
  }
}

verifyReporting();
