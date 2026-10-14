/**
 * @file verify-cost-reversal.mjs
 * @description Playwright test for Work Order Cost Ledger & Reversal feature.
 *
 * Verifies:
 * 1. WO Detail loads costs from GET /api/v1/work-orders/:id/costs
 * 2. Add Cost creates a new row with positive amount
 * 3. Net Total updates accordingly
 * 4. Reverse dialog opens on clicking "Reverse"
 * 5. Dialog shows required copy: "This adds a reversing entry. The original stays for audit."
 * 6. Submitting without reason triggers visible validation error
 * 7. Entering reason and submitting reverses the cost via POST /costs/:costId/reverse
 * 8. Reversal row appears: muted, "Reversal" badge, negative amount (-$50.00), reason shown
 * 9. Original row updates: "Reversed" badge, strikethrough amount
 * 10. No Reverse button is offered on reversed rows or reversal rows (cannot reverse twice)
 * 11. Net Total returns to its earlier value
 * 12. Captures screenshot to .scratch/screenshots/costs-reversal-verified.png
 * 13. Zero unhandled page errors
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";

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
const POPULATED_WO_ID = "b053d03d-ece3-4d0e-a515-828e51421583";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function runCostReversalTest() {
  console.log("=================================================");
  console.log("🚀 Starting MaintainFlow Cost Ledger & Reversal Test");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`WO ID: ${POPULATED_WO_ID}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const pageErrors = [];
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
    console.error("  ⚠️ Page error:", err.message);
  });

  const results = [];

  try {
    // 1. Login
    console.log("🔑 Logging in...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/work-orders`, { timeout: 15000 });
    console.log("   ✅ Logged in successfully\n");

    // 2. Navigate to WO Detail
    console.log(`👉 Navigating to /work-orders/${POPULATED_WO_ID}...`);
    await page.goto(`${BASE_URL}/work-orders/${POPULATED_WO_ID}`, {
      waitUntil: "networkidle",
    });

    // Wait for Costs card to render
    const costsCard = page.locator("text=Total Costs").locator("..");
    await costsCard.waitFor({ state: "visible", timeout: 10000 });

    // Read initial Total Costs
    const initialTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    console.log(`   Initial Net Total: ${initialTotalText?.trim()}`);

    // Parse initial numeric value
    const parseCurrency = (str) => {
      if (!str) return 0;
      const clean = str.replace(/[^0-9.-]/g, "");
      return parseFloat(clean) || 0;
    };
    const initialTotal = parseCurrency(initialTotalText);

    // 3. Add Cost
    const testCostDesc = `pw-test-cost-${Date.now()}`;
    const testReversalReason = `pw-test-reversal-${Date.now()}`;

    console.log(`➕ Adding a test cost entry ('${testCostDesc}', $50.00)...`);
    const addCostBtn = page.getByRole("button", { name: /add cost/i });
    await addCostBtn.click();

    // Fill form
    await page.fill('input[id="cost-description"]', testCostDesc);
    await page.fill('input[id="cost-quantity"]', "1");
    await page.fill('input[id="cost-unit-cost"]', "50.00");

    // Submit cost
    const saveCostBtn = page.getByRole("button", { name: /save cost/i });
    await saveCostBtn.click();

    // Wait for the new cost row to appear
    const costRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: testCostDesc })
      .filter({ hasText: "$50.00" })
      .first();
    await costRow.waitFor({ state: "visible", timeout: 10000 });
    console.log("   ✅ New cost row visible with $50.00\n");

    results.push({ test: "Cost entry added and rendered", pass: true });

    // Verify Net Total increased
    await page.waitForTimeout(500);
    const afterAddTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    const afterAddTotal = parseCurrency(afterAddTotalText);
    console.log(`   Net Total after Add: ${afterAddTotalText?.trim()}`);
    const addedDiff = Math.round((afterAddTotal - initialTotal) * 100) / 100;
    const tAddPass = addedDiff === 50;
    results.push({
      test: "Net Total increased by $50.00",
      pass: tAddPass,
      detail: `Diff: $${addedDiff}`,
    });
    console.log(`   ${tAddPass ? "✅" : "❌"} Net Total increased by $50.00\n`);

    // 4. Reverse the cost
    console.log(`🔄 Clicking Reverse button on '${testCostDesc}'...`);
    const targetRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: testCostDesc })
      .filter({ hasNotText: /reversal/i })
      .first();
    const reverseBtn = targetRow.getByRole("button", { name: /reverse/i });
    await reverseBtn.waitFor({ state: "visible", timeout: 5000 });
    await reverseBtn.click();

    // 5. Verify ReverseCostDialog opened and check copy
    console.log("📋 Verifying ReverseCostDialog content and validation...");
    const dialog = page.locator('[role="dialog"]').filter({ hasText: /reverse cost/i });
    await dialog.waitFor({ state: "visible", timeout: 5000 });

    const auditCopyVisible = await dialog
      .getByText("This adds a reversing entry. The original stays for audit.")
      .isVisible();
    results.push({
      test: "Dialog copy 'This adds a reversing entry. The original stays for audit.' visible",
      pass: auditCopyVisible,
    });
    console.log(`   ${auditCopyVisible ? "✅" : "❌"} Audit copy confirmed\n`);

    // 6. Test required reason validation error
    const confirmReverseBtn = dialog.getByRole("button", { name: /reverse cost/i });
    await confirmReverseBtn.click();

    // Check for visible validation banner / field error
    const errorAlert = dialog.locator('[role="alert"]').or(dialog.locator("p.text-destructive"));
    await errorAlert.first().waitFor({ state: "visible", timeout: 5000 });
    const validationErrorVisible = await errorAlert.first().isVisible();
    results.push({
      test: "Visible validation error shown when submitting without reason",
      pass: validationErrorVisible,
    });
    console.log(
      `   ${validationErrorVisible ? "✅" : "❌"} Validation error shown when reason empty\n`
    );

    // 7. Enter reason and submit
    console.log(`✍️ Entering reason '${testReversalReason}' and submitting reversal...`);
    await dialog.locator("textarea#reverse-reason").fill(testReversalReason);

    // Track 201 response from reverse endpoint
    const reverseResponsePromise = page.waitForResponse(
      (res) => res.url().includes("/reverse") && res.status() === 201,
      { timeout: 15000 }
    );

    await confirmReverseBtn.click();
    const reverseResponse = await reverseResponsePromise;
    console.log(`   ✅ Reversal endpoint returned HTTP ${reverseResponse.status()}\n`);

    // Wait for dialog to close and cache to refresh
    await dialog.waitFor({ state: "hidden", timeout: 5000 });
    await page.waitForTimeout(1500);

    // 8. Assert Reversal row appears: muted, "Reversal" badge, negative amount (-$50.00), reason shown
    console.log("🔍 Verifying Reversal row display...");
    const reversalRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: "Reversal" })
      .filter({ hasText: testCostDesc })
      .first();
    await reversalRow.waitFor({ state: "visible", timeout: 5000 });

    const reversalBadge = reversalRow.locator("span").filter({ hasText: /^reversal$/i }).first();
    const hasReversalBadge = await reversalBadge.isVisible();

    const negativeAmount = reversalRow.locator("span").filter({ hasText: "-$50.00" }).first();
    const hasNegativeAmount = await negativeAmount.isVisible();

    const reasonText = reversalRow.locator(`text=${testReversalReason}`).first();
    const hasReasonText = await reasonText.isVisible();

    const tReversalRowPass = hasReversalBadge && hasNegativeAmount && hasReasonText;
    results.push({
      test: "Reversal row shows 'Reversal' badge, -$50.00, and reason",
      pass: tReversalRowPass,
      detail: `badge=${hasReversalBadge}, negativeAmount=${hasNegativeAmount}, reason=${hasReasonText}`,
    });
    console.log(`   ${tReversalRowPass ? "✅" : "❌"} Reversal row verified\n`);

    // 9. Assert Original row shows "Reversed" badge and strikethrough amount
    console.log("🔍 Verifying Original row is marked 'Reversed' with strikethrough...");
    const originalRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: "Reversed" })
      .filter({ hasText: testCostDesc })
      .first();
    await originalRow.waitFor({ state: "visible", timeout: 5000 });

    const reversedBadge = originalRow.locator("span").filter({ hasText: /^reversed$/i }).first();
    const hasReversedBadge = await reversedBadge.isVisible();

    const strikethroughAmount = originalRow.locator("span.line-through").filter({ hasText: "$50.00" }).first();
    const hasStrikethrough = await strikethroughAmount.isVisible();

    const tReversedPass = hasReversedBadge && hasStrikethrough;
    results.push({
      test: "Original row shows 'Reversed' badge and strikethrough amount",
      pass: tReversedPass,
      detail: `badge=${hasReversedBadge}, strikethrough=${hasStrikethrough}`,
    });
    console.log(`   ${tReversedPass ? "✅" : "❌"} Original row marked as Reversed\n`);

    // 10. Assert no second reverse offered (neither row has a Reverse button)
    console.log("🔍 Verifying no Reverse button is offered on reversed rows...");
    const pwRows = page.locator('[data-slot="cost-row"]').filter({ hasText: testCostDesc });
    const reverseButtonsOnPw = pwRows.getByRole("button", { name: /reverse/i });
    const reverseBtnCount = await reverseButtonsOnPw.count();
    const noSecondReverse = reverseBtnCount === 0;
    results.push({
      test: "No second reverse button offered on reversed or reversal rows",
      pass: noSecondReverse,
      detail: `count=${reverseBtnCount}`,
    });
    console.log(`   ${noSecondReverse ? "✅" : "❌"} No second reverse offered\n`);

    // 11. Assert Net Total returned to earlier value
    console.log("🔍 Verifying Net Total returned to earlier value...");
    const finalTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    const finalTotal = parseCurrency(finalTotalText);
    console.log(`   Final Net Total: ${finalTotalText?.trim()} (Initial was ${initialTotalText?.trim()})`);
    const totalRestored = Math.abs(finalTotal - initialTotal) < 0.01;
    results.push({
      test: "Net Total returns to earlier value (reversal nets out)",
      pass: totalRestored,
      detail: `final=${finalTotal}, initial=${initialTotal}`,
    });
    console.log(`   ${totalRestored ? "✅" : "❌"} Net Total returned to initial value\n`);

    // 12. Screenshot
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "costs-reversal-verified.png"),
      fullPage: false,
    });
    console.log("   📸 Screenshot saved: .scratch/screenshots/costs-reversal-verified.png\n");

  } finally {
    await browser.close();
  }

  // 13. Page errors
  const zeroPageErrors = pageErrors.length === 0;
  results.push({
    test: "Zero unhandled page errors",
    pass: zeroPageErrors,
    detail: pageErrors.join("; ") || "none",
  });

  // Summary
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

  if (failed > 0) {
    process.exit(1);
  }
}

runCostReversalTest().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
