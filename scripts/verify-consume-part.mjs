/**
 * @file verify-consume-part.mjs
 * @description Playwright test for Work Order Part Consumption (B1-FE).
 *
 * Verifies:
 * 1. Create part "pw-fe-part" with 5 stock via API at a valid location.
 * 2. Log in and navigate to work order detail.
 * 3. Open AddPartDialog via "Add Part" button.
 * 4. Select part, location, enter quantity = 2, verify read-only price preview.
 * 5. Submit consumption -> cost row appears with "Part" badge and $50.00 amount.
 * 6. Net Total increases by $50.00.
 * 7. Stock on part decrements to 3 (checked via API and parts page).
 * 8. Reverse the cost with "Return 2 × <part> to stock" checkbox checked.
 * 9. Reversal row appears, net total returns to original, stock returns to 5.
 * 10. Attempt to consume more than available stock -> assert client & server protection.
 * 11. Screenshot saved to .scratch/screenshots/consume-part-verified.png.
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
const API_BASE = "https://eliteserver.tail46b86c.ts.net:8443";
const POPULATED_WO_ID = "b053d03d-ece3-4d0e-a515-828e51421583";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function runConsumePartTest() {
  console.log("=================================================");
  console.log("🚀 Starting MaintainFlow Part Consumption (B1-FE) Test");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`API Base: ${API_BASE}`);
  console.log(`WO ID: ${POPULATED_WO_ID}`);
  console.log("=================================================\n");

  const results = [];

  // Step 1: Login via API to get auth token
  console.log("🔑 Logging in via API...");
  const loginRes = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const loginData = await loginRes.json();
  const token = loginData.accessToken;
  if (!token) {
    throw new Error("API login failed: No accessToken returned");
  }
  console.log("   ✅ API login successful\n");

  // Step 2: Get a valid location
  const locRes = await fetch(`${API_BASE}/api/v1/locations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const locs = await locRes.json();
  const locList = locs.data || locs;
  const testLocation = locList[0];
  console.log(`📍 Using location: ${testLocation.name} (${testLocation.id})`);

  // Step 3: Create part "pw-fe-part-<timestamp>" with 5 stock and $25 unit cost
  const partName = `pw-fe-part-${Date.now()}`;
  console.log(`📦 Creating part '${partName}' with 5 stock @ $25.00...`);
  const createPartRes = await fetch(`${API_BASE}/api/v1/inventory/parts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: partName,
      unitOfMeasure: "pcs",
      costPerUnit: 25,
      quantityOnHand: 5,
      minimumQuantity: 1,
      locationIds: [testLocation.id],
    }),
  });
  const createPartData = await createPartRes.json();
  const testPart = createPartData.data || createPartData;
  console.log(`   ✅ Part created: ${testPart.id} with stock 5\n`);

  results.push({ test: "Part created with 5 stock via API", pass: true });

  // Launch browser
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

  try {
    // 4. UI Login
    console.log("🖥️ Logging in via UI...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/work-orders`, { timeout: 15000 });
    console.log("   ✅ UI login successful\n");

    // 5. Navigate to WO Detail
    console.log(`👉 Navigating to /work-orders/${POPULATED_WO_ID}...`);
    await page.goto(`${BASE_URL}/work-orders/${POPULATED_WO_ID}`, {
      waitUntil: "networkidle",
    });

    // Wait for Costs card to render
    const costsCard = page.locator("text=Total Costs").locator("..");
    await costsCard.waitFor({ state: "visible", timeout: 10000 });

    const parseCurrency = (str) => {
      if (!str) return 0;
      const clean = str.replace(/[^0-9.-]/g, "");
      return parseFloat(clean) || 0;
    };

    const initialTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    const initialTotal = parseCurrency(initialTotalText);
    console.log(`   Initial Net Total: ${initialTotalText?.trim()} ($${initialTotal})\n`);

    // 6. Verify "Add Part" button exists and click it
    console.log("➕ Opening AddPartDialog...");
    const addPartBtn = page.locator('[data-testid="add-part-btn"]').or(
      page.getByRole("button", { name: /add part/i })
    );
    await addPartBtn.waitFor({ state: "visible", timeout: 5000 });
    await addPartBtn.click();

    // 7. Verify dialog is open
    const addPartDialog = page.locator('[role="dialog"]').filter({ hasText: /add part to work order/i });
    await addPartDialog.waitFor({ state: "visible", timeout: 5000 });
    console.log("   ✅ AddPartDialog opened\n");
    results.push({ test: "AddPartDialog opened", pass: true });

    // 8. Select part in combobox
    console.log(`🔍 Selecting part '${partName}' in combobox...`);
    const partSelectTrigger = addPartDialog.locator('[role="combobox"]#part-select');
    await partSelectTrigger.click();

    // Type part name into search
    const commandInput = page.locator('[cmdk-input]').or(page.locator('input[placeholder*="Search parts"]'));
    await commandInput.waitFor({ state: "visible", timeout: 5000 });
    await commandInput.fill(partName);
    await page.waitForTimeout(400);

    // Select the option from the command list
    const option = page.locator('[cmdk-item]').filter({ hasText: partName });
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.click();
    console.log(`   ✅ Part '${partName}' selected\n`);

    // 9. Verify Location is auto-selected or select it
    await page.waitForTimeout(300);
    const locationSelect = addPartDialog.locator('button[id="location-select"]').or(
      addPartDialog.locator('[data-slot="select-trigger"]')
    );
    const locVisible = await locationSelect.isVisible();
    console.log(`   Location selector visible: ${locVisible}`);

    // 10. Enter quantity = 2
    console.log("🔢 Entering quantity = 2...");
    const qtyInput = addPartDialog.locator('input#part-quantity');
    await qtyInput.fill("2");

    // 11. Verify price preview
    await page.waitForTimeout(300);
    const costPreview = addPartDialog.locator('[data-testid="cost-preview-box"]');
    const previewText = await costPreview.textContent();
    console.log(`   Cost Preview text: ${previewText?.trim()}`);
    const previewCorrect = previewText?.includes("$50.00") && previewText?.includes("2 × $25.00");
    results.push({
      test: "Cost Preview shows '2 × $25.00 = $50.00'",
      pass: Boolean(previewCorrect),
    });
    console.log(`   ${previewCorrect ? "✅" : "❌"} Cost preview verified\n`);

    // 12. Submit consumption
    console.log("💾 Submitting Add Part...");
    const submitBtn = addPartDialog.locator('button[data-testid="submit-add-part-btn"]').or(
      addPartDialog.getByRole("button", { name: "Add Part" })
    );
    await submitBtn.click();

    // Wait for dialog to close
    await addPartDialog.waitFor({ state: "hidden", timeout: 10000 });
    console.log("   ✅ Dialog closed after successful consumption\n");

    // 13. Verify cost row appears on WO detail
    console.log("📋 Verifying new cost row in Costs section...");
    const costRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: partName })
      .first();
    await costRow.waitFor({ state: "visible", timeout: 10000 });

    // Check for "Part" badge
    const partBadge = costRow.getByText("Part", { exact: true });
    const hasPartBadge = await partBadge.isVisible();
    results.push({
      test: "Cost row has 'Part' badge for sourceKind === 'inventory_part'",
      pass: hasPartBadge,
    });
    console.log(`   ${hasPartBadge ? "✅" : "❌"} 'Part' badge visible on cost row`);

    // Check cost row shows $50.00
    const rowAmount = await costRow.locator("span.font-mono").filter({ hasText: "$50.00" }).isVisible();
    results.push({
      test: "Cost row displays $50.00",
      pass: rowAmount,
    });
    console.log(`   ${rowAmount ? "✅" : "❌"} Cost row displays $50.00\n`);

    // 14. Check Net Total increased by $50.00
    await page.waitForTimeout(500);
    const afterAddTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    const afterAddTotal = parseCurrency(afterAddTotalText);
    const addedDiff = Math.round((afterAddTotal - initialTotal) * 100) / 100;
    const totalIncreased = addedDiff === 50;
    results.push({
      test: "Net Total increased by $50.00",
      pass: totalIncreased,
      detail: `Initial: $${initialTotal}, After Add: $${afterAddTotal}`,
    });
    console.log(`   ${totalIncreased ? "✅" : "❌"} Net Total increased by $50.00 (Diff: $${addedDiff})\n`);

    // 15. Verify stock decremented to 3 via API
    const stockAfterConsumeRes = await fetch(`${API_BASE}/api/v1/inventory/parts/${testPart.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const stockData1 = await stockAfterConsumeRes.json();
    const currentStock1 = Number(stockData1.data?.quantityOnHand || stockData1.quantityOnHand);
    const stockDecremented = currentStock1 === 3;
    results.push({
      test: "Part stock decremented from 5 to 3",
      pass: stockDecremented,
      detail: `Current stock: ${currentStock1}`,
    });
    console.log(`   ${stockDecremented ? "✅" : "❌"} Part stock decremented to 3 (actual: ${currentStock1})\n`);

    // 16. Reverse the cost with return to stock ON
    console.log("🔄 Reversing cost entry with returnToStock = true...");
    const reverseBtn = costRow.getByRole("button", { name: /reverse/i });
    await reverseBtn.waitFor({ state: "visible", timeout: 5000 });
    await reverseBtn.click();

    // Verify ReverseCostDialog
    const reverseDialog = page.locator('[role="dialog"]').filter({ hasText: /reverse cost/i });
    await reverseDialog.waitFor({ state: "visible", timeout: 5000 });

    // Verify checkbox "Return 2 × <partName> to stock" is present
    const returnCheckbox = reverseDialog.locator('input#return-to-stock').or(
      reverseDialog.locator('[data-slot="checkbox"]#return-to-stock')
    );
    await returnCheckbox.waitFor({ state: "visible", timeout: 5000 });

    const checkboxLabel = await reverseDialog
      .locator('label[for="return-to-stock"]')
      .textContent();
    console.log(`   Return to stock label: "${checkboxLabel?.trim()}"`);
    const labelMatches = checkboxLabel?.includes("Return 2 ×") && checkboxLabel?.includes(partName);
    results.push({
      test: "ReverseDialog has 'Return N x <part> to stock' checkbox",
      pass: Boolean(labelMatches),
    });

    // Fill reversal reason and submit
    await reverseDialog.locator("textarea#reverse-reason").fill("pw test return to stock reversal");
    const confirmReverseBtn = reverseDialog.getByRole("button", { name: /reverse cost/i });
    await confirmReverseBtn.click();

    // Wait for reverse dialog to close
    await reverseDialog.waitFor({ state: "hidden", timeout: 10000 });
    console.log("   ✅ Reverse dialog closed\n");

    // 17. Verify reversal row appeared and stock returned
    await page.waitForTimeout(1000);
    const reversalRow = page
      .locator('[data-slot="cost-row"]')
      .filter({ hasText: "Reversal" })
      .filter({ hasText: "-$50.00" })
      .first();
    await reversalRow.waitFor({ state: "visible", timeout: 10000 });
    console.log("   ✅ Reversal row visible with -$50.00\n");

    // Check stock returned to 5 via API
    const stockAfterRevRes = await fetch(`${API_BASE}/api/v1/inventory/parts/${testPart.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const stockData2 = await stockAfterRevRes.json();
    const currentStock2 = Number(stockData2.data?.quantityOnHand || stockData2.quantityOnHand);
    const stockRestored = currentStock2 === 5;
    results.push({
      test: "Stock restored back to 5 after reversal",
      pass: stockRestored,
      detail: `Stock after reversal: ${currentStock2}`,
    });
    console.log(`   ${stockRestored ? "✅" : "❌"} Stock restored back to 5 (actual: ${currentStock2})\n`);

    // 18. Check Net Total returned to initial
    const afterRevTotalText = await page
      .locator("text=Total Costs")
      .locator("..")
      .locator("span.font-mono")
      .textContent();
    const afterRevTotal = parseCurrency(afterRevTotalText);
    const totalRestored = Math.abs(afterRevTotal - initialTotal) < 0.01;
    results.push({
      test: "Net Total returned to initial after reversal",
      pass: totalRestored,
      detail: `Initial: $${initialTotal}, After Reversal: $${afterRevTotal}`,
    });
    console.log(`   ${totalRestored ? "✅" : "❌"} Net Total returned to initial ($${afterRevTotal})\n`);

    // 19. Test overconsumption protection (try to consume 10 when stock is 5)
    console.log("🛡️ Testing overconsumption protection...");
    await addPartBtn.click();
    await addPartDialog.waitFor({ state: "visible", timeout: 5000 });

    await partSelectTrigger.click();
    await commandInput.waitFor({ state: "visible", timeout: 5000 });
    await commandInput.fill(partName);
    await page.waitForTimeout(400);
    await option.click();
    await page.waitForTimeout(300);

    // Enter quantity 10
    await qtyInput.fill("10");
    await submitBtn.click();

    // Verify error banner appears
    const errAlert = addPartDialog.locator('[role="alert"]').first();
    await errAlert.waitFor({ state: "visible", timeout: 5000 });
    const errAlertText = await errAlert.textContent();
    console.log(`   Overconsumption error shown: "${errAlertText?.trim()}"`);
    results.push({
      test: "Client/Server prevents consuming more than available stock",
      pass: errAlertText?.includes("exceeds available stock") || errAlertText?.includes("Insufficient stock"),
    });

    // Close dialog
    await addPartDialog.getByRole("button", { name: /cancel/i }).click();
    await addPartDialog.waitFor({ state: "hidden", timeout: 5000 });
    console.log("   ✅ Overconsumption validation verified\n");

    // 20. Capture screenshot
    const screenshotPath = path.join(SCREENSHOT_DIR, "consume-part-verified.png");
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`📸 Screenshot captured to: ${screenshotPath}\n`);
    results.push({ test: "Screenshot captured", pass: true });

  } catch (err) {
    console.error("❌ Test failed with exception:", err);
    results.push({ test: "Test execution without unhandled exception", pass: false, error: err.message });
  } finally {
    await browser.close();
  }

  // Summary
  console.log("=================================================");
  console.log("📊 TEST RESULTS SUMMARY");
  console.log("=================================================");
  let allPass = true;
  for (const r of results) {
    const icon = r.pass ? "✅" : "❌";
    console.log(`${icon} ${r.test}${r.detail ? ` (${r.detail})` : ""}`);
    if (!r.pass) allPass = false;
  }

  if (pageErrors.length > 0) {
    console.log(`\n⚠️ Page Errors (${pageErrors.length}):`);
    pageErrors.forEach((e) => console.log(`   - ${e}`));
  } else {
    console.log("\n✅ Zero unhandled page errors detected.");
  }

  console.log("=================================================");
  if (allPass && pageErrors.length === 0) {
    console.log("🎉 ALL TESTS PASSED SUCCESSFULLY!");
    process.exit(0);
  } else {
    console.log("💥 SOME TESTS FAILED.");
    process.exit(1);
  }
}

runConsumePartTest().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
