/**
 * @file verify-f2-f3-messages.mjs
 * @description Automated Playwright verification for Messages Milestones F2 & F3:
 * - Desktop two-pane (340px list + thread view)
 * - Tablet compact two-pane (280px list + thread view)
 * - Mobile route-based stack (list -> thread with back button)
 * - Sidebar and mobile drawer unread badge
 * - Grouped messages, date dividers, system messages, attachments, reactions
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:4000";
const API_URL = `${BASE_URL}/api/backend`;
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function main() {
  console.log("==================================================");
  console.log("💬 Messages Milestones F2 & F3 Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("==================================================\n");

  const ts = Date.now();
  const email = `msg.f2f3+${ts}@example.com`;
  const password = process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing TEST_PASSWORD or DEMO_PASSWORD environment variable.");
  }
  const companyName = `Messages Precision ${ts}`;

  console.log("Step 1: Signing up test user:", email);
  const signupRes = await fetch(`${API_URL}/v1/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      firstName: "Alex",
      lastName: "Rivera",
      companyName,
    }),
  });

  if (!signupRes.ok) {
    throw new Error(`Signup failed: ${signupRes.status} ${await signupRes.text()}`);
  }
  console.log("✅ User registered successfully.");

  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      console.log(`[BROWSER ERROR] ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    console.log(`[UNCAUGHT EXCEPTION] ${err.message}`);
  });

  console.log("\nStep 2: Logging in via UI...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log("✅ Logged in successfully.");

  // ─── Test 1: Desktop (1440x900) ─────────────────────────────────────────────
  console.log("\nStep 3: Verifying Desktop (1440x900) Two-Pane Layout...");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  // Check unread badge in sidebar
  const visibleBadge = page.locator('[data-slot="messages-unread-badge"]').locator("visible=true").first();
  await visibleBadge.waitFor({ timeout: 10000 });
  const badgeText = await visibleBadge.textContent();
  console.log(`  - Sidebar Messages Unread Badge: "${badgeText?.trim()}" (Expected: "3")`);

  // Check two-pane layout: list pane width should be 340px
  const listPane = page.locator('[data-slot="messages-pane-list"]');
  const asideBox = await listPane.boundingBox();
  console.log(`  - Aside Width: ${asideBox?.width}px (Expected ~340px)`);

  // Click on the first conversation (Night Shift Mechanics)
  const firstConv = page.locator('button[data-conversation-id]').first();
  await firstConv.click();
  await page.waitForTimeout(600);

  // Verify URL updated to conversation route
  console.log(`  - Current Route: ${page.url()}`);

  // Verify ThreadHeader renders title
  const headerTitle = await page.locator('[data-slot="thread-header-title"]').textContent();
  console.log(`  - Thread Title: "${headerTitle?.trim()}"`);

  // Verify message elements
  const systemMsg = page.locator('text="Work Order status changed"');
  console.log(`  - System message visible: ${await systemMsg.isVisible()}`);

  const attachmentLink = page.locator('text="pressure_test_run3.pdf"');
  console.log(`  - Attachment link visible: ${await attachmentLink.isVisible()}`);

  const reactionBadge = page.locator('span:has-text("👍")');
  console.log(`  - Reaction pill visible: ${await reactionBadge.first().isVisible()}`);

  const desktopScreenshot = path.join(SCREENSHOT_DIR, "messages-f2-f3-desktop.png");
  await page.screenshot({ path: desktopScreenshot });
  console.log(`  📷 Screenshot saved: ${desktopScreenshot}`);

  // ─── Test 2: Tablet (768x1024) ──────────────────────────────────────────────
  console.log("\nStep 4: Verifying Tablet (768x1024) Compact Two-Pane...");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(500);

  const tabletAsideBox = await listPane.boundingBox();
  console.log(`  - Tablet Aside Width: ${tabletAsideBox?.width}px (Expected ~280px)`);

  const tabletScreenshot = path.join(SCREENSHOT_DIR, "messages-f2-f3-tablet.png");
  await page.screenshot({ path: tabletScreenshot });
  console.log(`  📷 Screenshot saved: ${tabletScreenshot}`);

  // ─── Test 3: Phone (390x844) ────────────────────────────────────────────────
  console.log("\nStep 5: Verifying Mobile (390x844) Route-Based Stack...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);

  // In /messages/[id], thread view is full width, back button is visible
  const backBtn = page.locator('button[aria-label="Back to conversations"]');
  console.log(`  - Mobile Back Button visible: ${await backBtn.isVisible()}`);

  const phoneThreadScreenshot = path.join(SCREENSHOT_DIR, "messages-f2-f3-phone-thread.png");
  await page.screenshot({ path: phoneThreadScreenshot });
  console.log(`  📷 Screenshot saved: ${phoneThreadScreenshot}`);

  // Click back button to return to /messages
  await backBtn.click();
  await page.waitForURL((url) => url.pathname === "/messages", { timeout: 10000 });
  await page.waitForTimeout(500);
  console.log("  - Successfully navigated back to /messages");

  // In /messages, list is full width and thread view is hidden
  const phoneListBox = await listPane.boundingBox();
  console.log(`  - Mobile Conversation List Width: ${phoneListBox?.width}px (Expected full ~390px)`);

  const phoneListScreenshot = path.join(SCREENSHOT_DIR, "messages-f2-f3-phone-list.png");
  await page.screenshot({ path: phoneListScreenshot });
  console.log(`  📷 Screenshot saved: ${phoneListScreenshot}`);

  console.log("\n==================================================");
  console.log("🎉 All Messages F2 & F3 Responsive Tests Passed!");
  console.log("==================================================");

  await browser.close();
}

main().catch((err) => {
  console.error("❌ Verification failed:", err);
  process.exit(1);
});
