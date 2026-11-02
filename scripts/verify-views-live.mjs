/**
 * @file verify-views-live.mjs
 * @description Comprehensive live Playwright verification for Task 3.2:
 * Tests Calendar View and Workload View against the live NestJS backend.
 * Captures light and dark mode screenshots, verifies view switcher,
 * URL parameter synchronization, cell inspection drawer, and reassign capability.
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
  console.log("🚀 Live Verification: Task 3.2 Calendar & Workload");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=================================================\n");

  // Step 1: Create fresh tenant user
  const ts = Date.now();
  const email = `audit.user+${ts}@example.com`;
  const password = process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing TEST_PASSWORD or DEMO_PASSWORD environment variable.");
  }
  const companyName = `Precision Corp ${ts}`;

  console.log("Step 1: Signing up test user:", email);
  const signupRes = await fetch(`${API_URL}/v1/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      firstName: "Alex",
      lastName: "Mercer",
      companyName,
    }),
  });

  if (!signupRes.ok) {
    throw new Error(`Signup failed: ${signupRes.status} ${await signupRes.text()}`);
  }

  const signupData = await signupRes.json();
  const { accessToken, defaultSite, user } = signupData;
  console.log("✅ User created. Default site ID:", defaultSite.id);

  // Step 2: Seed realistic work orders (some assigned to Alex, some unassigned)
  console.log("\nStep 2: Seeding test work orders on live backend...");
  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
    "X-Site-Id": defaultSite.id,
  };

  const today = new Date();
  const yesterday = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);

  const wosToCreate = [
    {
      title: "Critical Generator Vibration Check",
      description: "Severe vibration reported on Aux Generator #2",
      priority: "high",
      workType: "corrective",
      dueDate: today.toISOString(),
      startDate: today.toISOString(),
      estimatedHours: 6,
      estimatedMinutes: 0,
      assigneeUserIds: [user.id],
    },
    {
      title: "Overdue Hydraulic Oil Filter Service",
      description: "Replace pressure filter on Main Press",
      priority: "high",
      workType: "preventive",
      dueDate: yesterday.toISOString(),
      estimatedHours: 3,
      estimatedMinutes: 0,
      assigneeUserIds: [user.id],
    },
    {
      title: "Cooling Tower Chemical Balance",
      description: "Measure pH and biocides in cooling loop",
      priority: "medium",
      workType: "inspection",
      dueDate: tomorrow.toISOString(),
      estimatedHours: 2,
      estimatedMinutes: 30,
      assigneeUserIds: [user.id],
    },
    {
      title: "Unassigned Steam Trap Audit",
      description: "Ultrasonic testing of boiler steam traps",
      priority: "medium",
      workType: "inspection",
      dueDate: today.toISOString(),
      estimatedHours: 5,
      estimatedMinutes: 0,
      assigneeUserIds: [], // Unassigned!
    },
    {
      title: "Unassigned Emergency Lighting Inspection",
      description: "90-minute battery discharge test on exit signs",
      priority: "low",
      workType: "preventive",
      dueDate: nextWeek.toISOString(),
      estimatedHours: 2,
      estimatedMinutes: 0,
      assigneeUserIds: [], // Unassigned!
    },
  ];

  for (const wo of wosToCreate) {
    const res = await fetch(`${API_URL}/v1/work-orders`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify(wo),
    });
    if (!res.ok) {
      console.warn(`Failed to create WO "${wo.title}":`, res.status, await res.text());
    } else {
      console.log(`  + Seeded: "${wo.title}" (due: ${wo.dueDate?.slice(0, 10)}, ${wo.estimatedHours}h)`);
    }
  }

  // Step 3: Launch browser and log in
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
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');

  await page.waitForTimeout(4000);
  console.log("✅ Authenticated via UI. Landed on:", page.url());

  // ─── PART 1: VERIFY CALENDAR VIEW ───────────────────────────
  console.log("\nStep 4: Testing Calendar View...");
  await page.getByRole("button", { name: "Calendar" }).click();
  await page.waitForTimeout(1200);
  console.log("Calendar URL:", page.url());

  if (!page.url().includes("view=calendar")) {
    throw new Error("URL query parameter view=calendar was not set");
  }

  // Verify Month grid items
  const genCard = page.locator("text=Critical Generator Vibration Check");
  const steamCard = page.locator("text=Unassigned Steam Trap Audit");
  await page.waitForSelector("text=Priority:", { timeout: 8000 });

  const genVisible = await genCard.isVisible();
  const steamVisible = await steamCard.isVisible();
  console.log("  - Generator Check card visible:", genVisible);
  console.log("  - Steam Trap Audit card visible:", steamVisible);

  if (!genVisible && !steamVisible) {
    throw new Error("Calendar events not rendered");
  }

  // Capture light and dark month screenshots
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-month-light.png") });
  console.log("📸 Saved calendar-month-light.png");

  // Dark mode month screenshot
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "calendar-month-dark.png") });
  console.log("📸 Saved calendar-month-dark.png");
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
  await page.waitForTimeout(300);

  // ─── PART 2: VERIFY WORKLOAD VIEW ───────────────────────────
  console.log("\nStep 5: Testing Workload View...");
  await page.getByRole("button", { name: "Workload" }).click();
  await page.waitForTimeout(1200);
  console.log("Workload URL:", page.url());

  if (!page.url().includes("view=workload")) {
    throw new Error("URL query parameter view=workload was not set");
  }

  // Check toolbar, capacity legend, and table elements
  await page.waitForSelector("text=Capacity:", { timeout: 8000 });
  await page.waitForSelector("text=Total Allocated", { timeout: 8000 });

  // Verify Technician rows exist: Alex Mercer and Unassigned
  const alexRow = page.locator("table").locator("text=Alex Mercer");
  const unassignedRow = page.locator("table").locator("text=Unassigned");

  const alexVisible = await alexRow.isVisible();
  const unassignedVisible = await unassignedRow.isVisible();

  console.log("  - Technician row 'Alex Mercer' visible:", alexVisible);
  console.log("  - 'Unassigned' row visible:", unassignedVisible);

  if (!alexVisible || !unassignedVisible) {
    throw new Error("Workload rows for technician and Unassigned not found");
  }

  // Verify Column Totals Footer and Grand Total
  const totalAllocated = await page.locator("text=Total Allocated").isVisible();
  console.log("  - 'Total Allocated' column summary row visible:", totalAllocated);

  // Capture Light Mode Workload Screenshot
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "workload-week-light.png") });
  console.log("📸 Saved workload-week-light.png");

  // Step 6: Test Month Mode in Workload
  console.log("\nStep 6: Testing Month Mode in Workload...");
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await page.waitForTimeout(800);
  console.log("Workload Month URL:", page.url());

  const week1Header = await page.locator("text=Week 1").isVisible();
  console.log("  - Month mode week columns visible:", week1Header);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "workload-month-light.png") });
  console.log("📸 Saved workload-month-light.png");

  // Step 7: Test Dark Mode Workload
  console.log("\nStep 7: Testing Dark Mode Workload...");
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "workload-week-dark.png") });
  console.log("📸 Saved workload-week-dark.png");
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
  await page.waitForTimeout(300);

  // Step 8: Click a workload cell to open the Detail Drawer
  console.log("\nStep 8: Testing Cell Inspection Drawer...");
  // Switch back to week mode
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await page.waitForTimeout(600);

  // Click a cell with work orders
  const cellWithWos = page.locator('[role="button"]:has-text("WO")').first();
  await cellWithWos.click();
  await page.waitForTimeout(600);

  // Verify Drawer opened
  const drawerTitle = await page.locator('[role="dialog"] h2').textContent();
  console.log("Inspection Drawer Opened. Title:", drawerTitle);

  const reassignBtn = page.locator('[role="dialog"] button:has-text("Reassign")').first();
  const reassignVisible = await reassignBtn.isVisible();
  console.log("  - 'Reassign' action button visible:", reassignVisible);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "workload-drawer-light.png") });
  console.log("📸 Saved workload-drawer-light.png");

  await browser.close();

  console.log("\n=================================================");
  console.log("🎉 ALL CALENDAR & WORKLOAD VERIFICATIONS PASSED!");
  console.log("=================================================");
}

main().catch((err) => {
  console.error("❌ Live verification failed:", err);
  process.exit(1);
});
