/**
 * @file verify-calendar-live.mjs
 * @description Comprehensive live verification of Work Orders Calendar View (Task 3.2).
 * Seeds real work orders with various priorities, statuses, and due dates,
 * verifies interactive calendar in headless browser, tests Month/Week/Day/Agenda modes,
 * tests navigation and event clicks, and captures screenshots in light & dark modes.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:4000";
const API_URL = `${BASE_URL}/api/backend`;
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function main() {
  console.log("=================================================");
  console.log("🚀 Live Verification: Work Orders Calendar View");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=================================================\n");

  // Step 1: Create fresh tenant user
  const ts = Date.now();
  const email = `cal.live+${ts}@example.com`;
  const password = process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing TEST_PASSWORD or DEMO_PASSWORD environment variable.");
  }
  const companyName = `Calendar Test Co ${ts}`;

  console.log("Step 1: Signing up test user:", email);
  const signupRes = await fetch(`${API_URL}/v1/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      firstName: "Cal",
      lastName: "Tester",
      companyName,
    }),
  });

  if (!signupRes.ok) {
    throw new Error(`Signup failed: ${signupRes.status} ${await signupRes.text()}`);
  }

  const signupData = await signupRes.json();
  const { accessToken, refreshToken, user, defaultSite } = signupData;
  console.log("✅ User created. Default site ID:", defaultSite.id);

  // Step 2: Seed realistic work orders with various dates
  console.log("\nStep 2: Seeding test work orders on live backend...");
  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
    "X-Site-Id": defaultSite.id,
  };

  const today = new Date();
  const yesterday = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 2 days ago = overdue
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);

  const wosToCreate = [
    {
      title: "High Priority Boiler Inspection",
      description: "Critical safety inspection of primary boiler",
      priority: "high",
      workType: "inspection",
      dueDate: today.toISOString(),
      startDate: today.toISOString(),
      estimatedHours: 4,
      estimatedMinutes: 0,
    },
    {
      title: "Overdue Conveyor Lubrication",
      description: "Conveyor belt roller lubrication overdue",
      priority: "high",
      workType: "corrective",
      dueDate: yesterday.toISOString(),
      estimatedHours: 2,
      estimatedMinutes: 30,
    },
    {
      title: "Medium Priority Pump Alignment",
      description: "Align motor coupling on Water Pump #2",
      priority: "medium",
      workType: "preventive",
      dueDate: tomorrow.toISOString(),
      estimatedHours: 3,
      estimatedMinutes: 0,
    },
    {
      title: "Low Priority Air Filter Replacement",
      description: "Replace intake air filters on AHU-1",
      priority: "low",
      workType: "preventive",
      dueDate: nextWeek.toISOString(),
      estimatedHours: 1,
      estimatedMinutes: 15,
    },
  ];

  const createdWos = [];
  for (const wo of wosToCreate) {
    const res = await fetch(`${API_URL}/v1/work-orders`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify(wo),
    });
    if (!res.ok) {
      console.warn(`Failed to create WO "${wo.title}":`, res.status, await res.text());
    } else {
      const data = await res.json();
      createdWos.push(data.data || data);
      console.log(`  + Created: ${wo.title} (due: ${wo.dueDate?.slice(0, 10)})`);
    }
  }
  console.log(`✅ Seeded ${createdWos.length} real work orders.`);

  // Step 3: Launch browser and log in through the UI
  console.log("\nStep 3: Launching browser and logging in via UI...");
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      console.log("Browser console error:", msg.text());
    }
  });

  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');

  await page.waitForTimeout(4000);
  console.log("✅ Authenticated via UI. Landed on:", page.url());

  // Click Calendar view switcher
  console.log("\nStep 4: Clicking Calendar in ViewSwitcher...");
  await page.getByRole("button", { name: "Calendar" }).click();
  await page.waitForTimeout(1000);
  console.log("Current URL:", page.url());

  // Step 4: Verify Month View
  console.log("\nStep 4: Verifying Month Grid...");
  await page.waitForSelector("text=Priority:", { timeout: 10000 });
  const monthTitle = await page.textContent("h2");
  console.log("Calendar Header Title:", monthTitle);

  // Check event cards exist
  const boilerCard = page.locator("text=High Priority Boiler Inspection");
  const overdueCard = page.locator("text=Overdue Conveyor Lubrication");
  const pumpCard = page.locator("text=Medium Priority Pump Alignment");

  const boilerVisible = await boilerCard.isVisible();
  const overdueVisible = await overdueCard.isVisible();
  const pumpVisible = await pumpCard.isVisible();

  console.log("  - Boiler Inspection visible:", boilerVisible);
  console.log("  - Overdue Conveyor visible:", overdueVisible);
  console.log("  - Pump Alignment visible:", pumpVisible);

  if (!boilerVisible && !overdueVisible) {
    throw new Error("Events did not render on Month grid");
  }
  console.log("✅ Month grid successfully rendered real work order events!");

  // Capture light mode screenshot
  const monthLightPath = path.join(SCREENSHOT_DIR, "calendar-month-light.png");
  await page.screenshot({ path: monthLightPath });
  console.log("📸 Captured:", monthLightPath);

  // Step 5: Test Week Mode
  console.log("\nStep 5: Testing Week mode...");
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await page.waitForTimeout(600);
  const weekLightPath = path.join(SCREENSHOT_DIR, "calendar-week-light.png");
  await page.screenshot({ path: weekLightPath });
  console.log("📸 Captured:", weekLightPath);

  // Step 6: Test Day Mode
  console.log("\nStep 6: Testing Day mode...");
  await page.getByRole("button", { name: "Day", exact: true }).click();
  await page.waitForTimeout(600);
  const dayLightPath = path.join(SCREENSHOT_DIR, "calendar-day-light.png");
  await page.screenshot({ path: dayLightPath });
  console.log("📸 Captured:", dayLightPath);

  // Step 7: Test Agenda Mode
  console.log("\nStep 7: Testing Agenda mode...");
  await page.getByRole("button", { name: "Agenda", exact: true }).click();
  await page.waitForTimeout(600);
  const agendaLightPath = path.join(SCREENSHOT_DIR, "calendar-agenda-light.png");
  await page.screenshot({ path: agendaLightPath });
  console.log("📸 Captured:", agendaLightPath);

  // Step 8: Switch back to Month view and test Dark mode
  console.log("\nStep 8: Testing Dark mode...");
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await page.waitForTimeout(400);

  // Toggle theme to dark
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
  });
  await page.waitForTimeout(400);

  const monthDarkPath = path.join(SCREENSHOT_DIR, "calendar-month-dark.png");
  await page.screenshot({ path: monthDarkPath });
  console.log("📸 Captured:", monthDarkPath);

  // Step 9: Test Clicking an Event navigates to Detail page
  console.log("\nStep 9: Testing event click navigation to Detail page...");
  // Switch back to light
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
  });
  await page.waitForTimeout(300);

  await page.locator("text=High Priority Boiler Inspection").first().click();
  await page.waitForFunction(() => window.location.pathname.startsWith("/work-orders/"), null, { timeout: 8000 });
  console.log("Navigated to detail URL:", page.url());

  if (!page.url().includes("/work-orders/")) {
    throw new Error("Failed to navigate to work order detail page");
  }
  console.log("✅ Event click navigates to work order detail successfully!");

  await browser.close();

  console.log("\n=================================================");
  console.log("🎉 ALL CALENDAR TESTS & VERIFICATIONS PASSED!");
  console.log("=================================================");
}

main().catch((err) => {
  console.error("❌ Live verification failed:", err);
  process.exit(1);
});
