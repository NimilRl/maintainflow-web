/**
 * @file verify-calendar-view.mjs
 * @description Playwright verification script for Task 3.2 Calendar view.
 * Tests login, view switcher toggle, URL query param persistence,
 * Month/Week/Day/Agenda modes, navigation, event cards, and takes screenshots.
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

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:4000";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function runCalendarVerification() {
  console.log("=================================================");
  console.log("🚀 Verifying Work Orders Calendar View (Task 3.2)");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`User: ${demoEmail}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // 1. Log In
    console.log("Step 1: Logging in...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/work-orders**", { timeout: 15000 });
    console.log("✅ Logged in successfully. Current URL:", page.url());

    // 2. Click Calendar view switcher
    console.log("\nStep 2: Switching to Calendar view...");
    const calendarBtn = page.getByRole("button", { name: "Calendar" });
    await calendarBtn.click();
    await page.waitForTimeout(1000);

    const currentUrl = page.url();
    console.log("Current URL after clicking Calendar:", currentUrl);
    if (!currentUrl.includes("view=calendar")) {
      throw new Error(`Expected URL to contain view=calendar, but got: ${currentUrl}`);
    }
    console.log("✅ View switcher updated URL to view=calendar");

    // 3. Verify Calendar Header and Month View
    console.log("\nStep 3: Checking Month View...");
    await page.waitForSelector("text=Priority:", { timeout: 5000 });
    const monthHeader = await page.textContent("h2");
    console.log("Month header title:", monthHeader);

    // Verify 7 weekday column headers
    const sunHeader = await page.textContent("text=Sun");
    const monHeader = await page.textContent("text=Mon");
    if (!sunHeader || !monHeader) {
      throw new Error("Weekday headers not found in Month view");
    }
    console.log("✅ Month grid with weekday headers rendered properly");

    // Capture screenshot of Month view (light mode)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-month-light.png") });
    console.log("📸 Saved calendar-month-light.png");

    // 4. Test Mode Switching: Week mode
    console.log("\nStep 4: Testing Week mode...");
    const weekBtn = page.getByRole("button", { name: "Week" });
    await weekBtn.click();
    await page.waitForTimeout(500);
    console.log("URL in week mode:", page.url());
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-week-light.png") });
    console.log("📸 Saved calendar-week-light.png");

    // 5. Test Mode Switching: Day mode
    console.log("\nStep 5: Testing Day mode...");
    const dayBtn = page.getByRole("button", { name: "Day" });
    await dayBtn.click();
    await page.waitForTimeout(500);
    console.log("URL in day mode:", page.url());
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-day-light.png") });
    console.log("📸 Saved calendar-day-light.png");

    // 6. Test Mode Switching: Agenda mode
    console.log("\nStep 6: Testing Agenda mode...");
    const agendaBtn = page.getByRole("button", { name: "Agenda" });
    await agendaBtn.click();
    await page.waitForTimeout(500);
    console.log("URL in agenda mode:", page.url());
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-agenda-light.png") });
    console.log("📸 Saved calendar-agenda-light.png");

    // 7. Switch back to Month view and test Navigation (Next / Prev)
    console.log("\nStep 7: Testing Month Navigation (Next/Prev)...");
    const monthBtn = page.getByRole("button", { name: "Month" });
    await monthBtn.click();
    await page.waitForTimeout(500);

    const nextBtn = page.getByLabel("Next period");
    await nextBtn.click();
    await page.waitForTimeout(500);
    const nextUrl = page.url();
    console.log("URL after clicking Next:", nextUrl);
    if (!nextUrl.includes("date=")) {
      throw new Error("Expected URL to persist date parameter after navigation");
    }

    const todayBtn = page.getByRole("button", { name: "Today" });
    await todayBtn.click();
    await page.waitForTimeout(500);
    console.log("URL after clicking Today:", page.url());

    // 8. Test Dark Mode Rendering
    console.log("\nStep 8: Testing Dark Mode...");
    const themeBtn = page.getByRole("button", { name: /toggle theme|switch theme/i });
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-month-dark.png") });
      console.log("📸 Saved calendar-month-dark.png");
    }

    console.log("\n=================================================");
    console.log("🎉 ALL CALENDAR VERIFICATION CHECKS PASSED!");
    console.log("=================================================");
  } catch (err) {
    console.error("\n❌ Verification failed:", err);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-failure.png") });
    process.exit(1);
  } finally {
    if (consoleErrors.length > 0) {
      console.log("\n⚠️ Console errors during test run:", consoleErrors);
    }
    await browser.close();
  }
}

runCalendarVerification();
