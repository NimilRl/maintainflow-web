import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { scratchPath } from "./_paths.mjs";

async function run() {
  const envContent = fs.readFileSync(".env.local", "utf8");
  const match = envContent.match(/DEMO_PASSWORD=(.*)/);
  const password = match ? match[1].trim() : "";
  if (!password) {
    throw new Error("DEMO_PASSWORD not found in .env.local");
  }

  console.log("Starting browser verification...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 }
  });
  const page = await context.newPage();

  console.log("1. Navigating to login page...");
  await page.goto("http://localhost:3000/login", { waitUntil: "networkidle" });

  console.log("2. Filling login form...");
  await page.fill('input[type="email"], input[name="email"], #email', "admin@demo.com");
  await page.fill('input[type="password"], input[name="password"], #password', password);
  await page.click('button[type="submit"]');

  console.log("3. Waiting for authentication and navigation...");
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log("Current URL after login:", page.url());

  const targetWoId = "b053d03d-ece3-4d0e-a515-828e51421583";
  console.log(`4. Opening work order detail page: /work-orders/${targetWoId}...`);
  await page.goto(`http://localhost:3000/work-orders/${targetWoId}`, { waitUntil: "networkidle" });

  // Verify page title loaded
  const titleText = await page.locator("h1").innerText();
  console.log("Work order title on page:", titleText);

  // Check initial costs display
  const totalCostElement = page.locator("text=Total Costs").locator("..").locator(".font-mono");
  await totalCostElement.waitFor({ state: "visible", timeout: 10000 });
  const initialTotal = await totalCostElement.innerText();
  console.log("Initial total displayed in UI:", initialTotal);

  console.log("5. Clicking Add Cost button...");
  const addCostBtn = page.getByRole("button", { name: "Add Cost" });
  await addCostBtn.click();

  console.log("6. Filling cost form...");
  const testDesc = `Automated Verification Cost ${Date.now()}`;
  await page.fill("#cost-description", testDesc);
  await page.fill("#cost-quantity", "2");
  await page.fill("#cost-unit-cost", "50");

  console.log("7. Clicking Save Cost...");
  const saveBtn = page.getByRole("button", { name: "Save Cost" });
  await saveBtn.click();

  console.log("8. Waiting for cost row to appear in list...");
  const costRow = page.locator(`text=${testDesc}`);
  await costRow.waitFor({ state: "visible", timeout: 10000 });
  console.log("ASSERTION PASSED: Cost row rendered with description:", testDesc);

  // Assert non-zero total updated
  const updatedTotal = await totalCostElement.innerText();
  console.log("Updated total displayed in UI:", updatedTotal);
  if (updatedTotal === "$0.00" || updatedTotal === "$0") {
    throw new Error(`Total did not update, was still ${updatedTotal}`);
  }
  console.log("ASSERTION PASSED: Non-zero total cost is visible:", updatedTotal);

  // Ensure screenshot directory exists
  const screenshotDir = scratchPath("screenshots");
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
  const screenshotPath = path.join(screenshotDir, "work-order-cost-verified.png");
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log("Screenshot saved to:", screenshotPath);

  await browser.close();
  console.log("Browser test completed successfully!");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
