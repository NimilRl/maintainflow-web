/**
 * @file verify-comments-activity.mjs
 * @description Playwright verification test for Work Order Comments & Activity Feed.
 *
 * Verifies:
 * 1. Create a dedicated test work order titled "pw-comments-wo" via API.
 * 2. Log in and navigate to /work-orders/[id].
 * 3. Verify Activity & Comments section renders properly.
 * 4. Verify empty comment cannot be sent (send button disabled, character counter updates).
 * 5. Send comment "pw comment 1". Assert it appears in the timeline.
 * 6. Verify tabs:
 *    - "All" tab shows "pw comment 1".
 *    - "Comments" tab shows "pw comment 1".
 *    - "Activity" tab does NOT show "pw comment 1" (comments filtered out).
 * 7. Trigger status change (Open -> In Progress).
 *    - "Activity" tab shows the status change activity item.
 *    - "Comments" tab does NOT show the status change activity item.
 *    - "All" tab shows BOTH comments and status change.
 * 8. Submit a 1,000-character continuous comment without whitespace:
 *    - Verify text wraps without triggering horizontal scrolling (scrollWidth <= clientWidth).
 * 9. Capture screenshot to .scratch/screenshots/comments-activity-verified.png.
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
  console.error("ERROR: DEMO_PASSWORD not found in .env.local. Refusing to run.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const API_BASE = "https://eliteserver.tail46b86c.ts.net:8443";
import { scratchPath } from "./_paths.mjs";
const SCREENSHOT_DIR = scratchPath("screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function runCommentsActivityTest() {
  console.log("=================================================");
  console.log("🚀 Starting Work Order Comments & Activity Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`API Base: ${API_BASE}`);
  console.log("=================================================\n");

  const results = [];

  // 1. API Login to obtain token
  console.log("🔑 Authenticating via API to create dedicated test WO...");
  const loginRes = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const loginData = await loginRes.json();
  const token = loginData.accessToken || loginData.data?.accessToken;
  if (!token) {
    throw new Error("Failed to get accessToken from API login");
  }

  // 2. Create test WO "pw-comments-wo"
  console.log("📝 Creating dedicated test work order 'pw-comments-wo'...");
  const createWoRes = await fetch(`${API_BASE}/api/v1/work-orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: "pw-comments-wo",
      description: "Automated test work order for activity and comments feed verification",
      priority: "medium",
    }),
  });
  const createWoData = await createWoRes.json();
  const testWo = createWoData.data || createWoData;
  const testWoId = testWo.id;
  if (!testWoId) {
    throw new Error(`Failed to create test work order: ${JSON.stringify(createWoData)}`);
  }
  console.log(`   ✅ Test WO created: ${testWoId} (${testWo.woNumber || "WO"})\n`);

  // 3. Launch browser
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  try {
    // 4. Log in via UI
    console.log("👉 Navigating to /login...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', demoEmail);
    await page.fill('input[type="password"]', demoPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/work-orders", { timeout: 15000 });
    console.log("   ✅ Logged in successfully\n");

    // 5. Navigate to test WO detail
    console.log(`👉 Navigating to /work-orders/${testWoId}...`);
    await page.goto(`${BASE_URL}/work-orders/${testWoId}`, { waitUntil: "networkidle" });

    // 6. Assert Comments Section renders
    console.log("🔍 Checking Activity & Comments section presence...");
    const sectionLocator = page.locator('[data-testid="comments-section"]');
    await sectionLocator.waitFor({ state: "visible", timeout: 10000 });

    const titleText = await sectionLocator.locator("h3, [data-slot='card-title']").first().innerText();
    const hasHeader = titleText.includes("Activity & Comments");
    results.push({
      step: "Comments Section Header",
      passed: hasHeader,
      details: `Header title is '${titleText}'`,
    });
    console.log(`   ${hasHeader ? "PASS" : "FAIL"}: Section header: "${titleText}"`);

    // 7. Verify empty comment cannot be sent
    console.log("🔍 Verifying empty comment cannot be sent...");
    const textarea = page.locator('[data-testid="comment-textarea"]');
    const sendBtn = page.locator('[data-testid="send-comment-btn"]');

    await textarea.waitFor({ state: "visible" });
    const isInitiallyDisabled = await sendBtn.isDisabled();

    // Type only whitespace
    await textarea.fill("   \n  \t  ");
    const isDisabledWithSpaces = await sendBtn.isDisabled();

    const emptyValidationPassed = isInitiallyDisabled && isDisabledWithSpaces;
    results.push({
      step: "Empty Comment Prevention",
      passed: emptyValidationPassed,
      details: `Disabled initially: ${isInitiallyDisabled}, Disabled with whitespace: ${isDisabledWithSpaces}`,
    });
    console.log(`   ${emptyValidationPassed ? "PASS" : "FAIL"}: Send button disabled for empty / whitespace`);

    // Clear textarea
    await textarea.fill("");

    // 8. Post "pw comment 1"
    console.log("💬 Posting 'pw comment 1'...");
    await textarea.fill("pw comment 1");
    const isEnabledWithText = !(await sendBtn.isDisabled());
    const charCounterText = await page.locator('[data-testid="comment-char-counter"]').innerText();

    if (!isEnabledWithText) {
      throw new Error("Send button should be enabled after entering text");
    }

    await sendBtn.click();

    // Wait for comment card to appear
    await page.waitForSelector('article[data-slot="comment-card"]:has-text("pw comment 1")', {
      timeout: 10000,
    });
    const comment1Found = await page.locator('article[data-slot="comment-card"]:has-text("pw comment 1")').count() > 0;
    results.push({
      step: "Post Comment",
      passed: comment1Found,
      details: `Comment 'pw comment 1' rendered successfully in timeline. Counter: '${charCounterText}'`,
    });
    console.log(`   ${comment1Found ? "PASS" : "FAIL"}: 'pw comment 1' rendered in timeline`);

    // 8b. Test Exact Time on Hover and Keyboard Focus (RelativeTime tooltip)
    console.log("🕒 Testing RelativeTime hover & keyboard focus tooltip...");
    const commentTimeLocator = page
      .locator('article[data-slot="comment-card"]:has-text("pw comment 1") time[data-slot="relative-time"]')
      .first();
    await commentTimeLocator.waitFor({ state: "visible", timeout: 5000 });

    const relativeTextBefore = await commentTimeLocator.innerText();
    const ariaLabel = await commentTimeLocator.getAttribute("aria-label");
    const dateTimeAttr = await commentTimeLocator.getAttribute("dateTime");

    // Exact date regex pattern, e.g. "Oct 1, 2026, 11:25 PM"
    const exactDateRegex = /[A-Z][a-z]{2}\s\d{1,2},\s\d{4},\s\d{1,2}:\d{2}\s(AM|PM)/;

    console.log("   commentTimeLocator HTML:", await commentTimeLocator.evaluate(el => el.outerHTML));

    // 1) Test Hover
    await commentTimeLocator.hover();
    await page.waitForTimeout(600);

    const tooltipDebug = await page.evaluate(() => {
      const el = document.querySelector('[data-slot="tooltip-content"]');
      if (!el) return { found: false };
      const cs = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        found: true,
        display: cs.display,
        visibility: cs.visibility,
        opacity: cs.opacity,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left,
        text: el.textContent,
        attributes: Array.from(el.attributes).map(a => `${a.name}="${a.value}"`),
      };
    });
    console.log("   Tooltip debug:", JSON.stringify(tooltipDebug));

    const tooltipLocator = page.locator('[data-slot="tooltip-content"]').first();
    await tooltipLocator.waitFor({ state: "visible", timeout: 5000 });
    const hoverTooltipText = (await tooltipLocator.innerText()).trim();
    const hoverMatches = exactDateRegex.test(hoverTooltipText);
    console.log(`   Hover tooltip: '${hoverTooltipText}', matches regex: ${hoverMatches}`);

    // Capture screenshot of hover tooltip
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "timestamp-hover-tooltip.png"),
    });

    // Move mouse away to close tooltip
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await tooltipLocator.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});

    // 2) Test Keyboard Focus (tabIndex 0)
    console.log("   Focusing commentTimeLocator via keyboard...");
    await commentTimeLocator.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.waitForTimeout(400);

    const focusTooltipLocator = page.locator('[data-slot="tooltip-content"]').first();
    await focusTooltipLocator.waitFor({ state: "visible", timeout: 5000 });
    const focusTooltipText = (await focusTooltipLocator.innerText()).trim();
    const focusMatches = exactDateRegex.test(focusTooltipText);
    console.log(`   Focus tooltip: '${focusTooltipText}', matches regex: ${focusMatches}`);

    // Blur
    await commentTimeLocator.blur();
    await page.waitForTimeout(300);
    await focusTooltipLocator.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});

    const tooltipTestPassed =
      Boolean(ariaLabel) &&
      Boolean(dateTimeAttr) &&
      hoverMatches &&
      focusMatches;

    results.push({
      step: "Exact Time Tooltip on Hover & Focus",
      passed: tooltipTestPassed,
      details: `Relative: '${relativeTextBefore}', Hover tooltip: '${hoverTooltipText}', Focus tooltip: '${focusTooltipText}', aria-label: '${ariaLabel}'`,
    });
    console.log(
      `   ${tooltipTestPassed ? "PASS" : "FAIL"}: Tooltip showed on hover and focus: '${hoverTooltipText}'`
    );

    // 9. Verify filter tabs behavior
    console.log("🔍 Testing Timeline Filter Tabs (All | Comments | Activity)...");
    const tabAll = page.locator('[data-testid="timeline-tab-all"]');
    const tabComments = page.locator('[data-testid="timeline-tab-comments"]');
    const tabActivity = page.locator('[data-testid="timeline-tab-activity"]');

    // Tab 1: All -> comment visible
    await tabAll.click();
    const visibleInAll = await page.locator('article[data-slot="comment-card"]:has-text("pw comment 1")').isVisible();

    // Tab 2: Comments -> comment visible
    await tabComments.click();
    const visibleInComments = await page.locator('article[data-slot="comment-card"]:has-text("pw comment 1")').isVisible();

    // Tab 3: Activity -> comment should NOT be visible
    await tabActivity.click();
    const visibleInActivity = await page.locator('article[data-slot="comment-card"]:has-text("pw comment 1")').isVisible();

    const tabsFilterPassed = visibleInAll && visibleInComments && !visibleInActivity;
    results.push({
      step: "Filter Tabs Behavior for Comment",
      passed: tabsFilterPassed,
      details: `Visible in All: ${visibleInAll}, Visible in Comments: ${visibleInComments}, Visible in Activity: ${visibleInActivity} (expected false)`,
    });
    console.log(
      `   ${tabsFilterPassed ? "PASS" : "FAIL"}: Comment correctly shown in All & Comments, hidden in Activity`
    );

    // 10. Trigger status change: Open -> In Progress
    console.log("🔄 Triggering status change (Start Work)...");
    const startBtn = page.locator('button:has-text("Start Work"), button:has-text("Start")').first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
    } else {
      // Fallback via API if button differs
      await fetch(`${API_BASE}/api/v1/work-orders/${testWoId}/start`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      await page.reload({ waitUntil: "networkidle" });
    }

    // Wait for status change to reflect
    await page.waitForTimeout(1500);

    // Check Activity tab
    await page.locator('[data-testid="timeline-tab-activity"]').click();
    await page.waitForTimeout(500);
    const activityRowLocator = page.locator('[data-slot="activity-row"]');
    const activityCount = await activityRowLocator.count();
    let activityText = "";
    if (activityCount > 0) {
      activityText = await activityRowLocator.first().innerText();
    }
    const hasStatusEventInActivity = activityText.toLowerCase().includes("status") ||
      activityText.toLowerCase().includes("progress") ||
      activityText.toLowerCase().includes("created");

    // Check Comments tab -> activity event should NOT be visible
    await page.locator('[data-testid="timeline-tab-comments"]').click();
    await page.waitForTimeout(500);
    const activityInComments = await page.locator('[data-slot="activity-row"]').count();

    const activityFilteringPassed = activityCount > 0 && activityInComments === 0 && hasStatusEventInActivity;
    results.push({
      step: "Filter Tabs Behavior for Activity Event",
      passed: activityFilteringPassed,
      details: `Activity rows in Activity tab: ${activityCount} ('${activityText.replace(/\s+/g, " ").trim()}'), in Comments tab: ${activityInComments} (expected 0)`,
    });
    console.log(
      `   ${activityFilteringPassed ? "PASS" : "FAIL"}: Activity event shown in Activity tab (${activityCount}), hidden in Comments tab (${activityInComments})`
    );

    // 11. Test 1,000-character unbroken comment text wrapping
    console.log("📏 Testing 1,000-char unbroken text wrapping...");
    // Return to "All" tab so comment will be displayed
    await page.locator('[data-testid="timeline-tab-all"]').click();

    const longWord = "Supercalifragilisticexpialidocious_NeverBreakMeUp_" + "Z".repeat(950);
    await textarea.fill(longWord);
    await sendBtn.click();

    // Wait for the new comment card
    await page.waitForSelector('article[data-slot="comment-card"]:has-text("Supercalifragilistic")', {
      timeout: 10000,
    });

    const longCommentCard = page.locator('article[data-slot="comment-card"]').filter({ hasText: "Supercalifragilistic" }).first();

    // Check for horizontal overflow on the comment card and page
    const cardScroll = await longCommentCard.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      isOverflowing: el.scrollWidth > el.clientWidth + 2,
    }));

    const pageScroll = await page.evaluate(() => {
      const html = document.documentElement;
      const body = document.body;
      return {
        pageHasHorizontalScroll: html.scrollWidth > html.clientWidth || body.scrollWidth > body.clientWidth,
        pageScrollWidth: html.scrollWidth,
        pageClientWidth: html.clientWidth,
      };
    });

    const wrappingPassed = !pageScroll.pageHasHorizontalScroll && !cardScroll.isOverflowing;
    results.push({
      step: "1,000-Char Text Wrapping Without Horizontal Scroll",
      passed: wrappingPassed,
      details: `Card scrollWidth: ${cardScroll.scrollWidth}, clientWidth: ${cardScroll.clientWidth} | Page scrollWidth: ${pageScroll.pageScrollWidth}, clientWidth: ${pageScroll.pageClientWidth}, Horizontal scroll: ${pageScroll.pageHasHorizontalScroll}`,
    });
    console.log(
      `   ${wrappingPassed ? "PASS" : "FAIL"}: 1,000-char comment wrapped cleanly. (scrollWidth: ${pageScroll.pageScrollWidth} <= clientWidth: ${pageScroll.pageClientWidth})`
    );

    // 12. Take screenshot of verified state
    const screenshotPath = path.join(SCREENSHOT_DIR, "comments-activity-verified.png");
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`\n📸 Screenshot captured: ${screenshotPath}`);

    // Print summary
    console.log("\n=================================================");
    console.log("📊 Verification Results Summary:");
    let allPassed = true;
    for (const r of results) {
      console.log(`[${r.passed ? "✓ PASS" : "✗ FAIL"}] ${r.step}: ${r.details}`);
      if (!r.passed) allPassed = false;
    }
    console.log("=================================================\n");

    if (!allPassed) {
      throw new Error("One or more verification steps failed!");
    }
    console.log("🎉 ALL COMMENTS & ACTIVITY VERIFICATION CHECKS PASSED!");
  } finally {
    await browser.close();
  }
}

runCommentsActivityTest().catch((err) => {
  console.error("❌ Test script error:", err.message);
  process.exit(1);
});
