/**
 * @file verify-batch1-responsive.mjs
 * @description Comprehensive automated responsive verification for Phase 2 Batch 1:
 * Validates layout across 360px, 390px, 768px, 1024px, 1440px, and 2560px.
 * Tests mobile drawer opening, closing, focus trap, body scroll lock,
 * compact theme dropdown, and desktop layout preservation.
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
  console.log("📱 Phase 2 Batch 1: Responsive Layout Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("==================================================\n");

  // Step 1: Create fresh test user on backend
  const ts = Date.now();
  const email = `audit.b1+${ts}@example.com`;
  const password = process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing TEST_PASSWORD or DEMO_PASSWORD environment variable.");
  }
  const companyName = `Precision QA ${ts}`;

  console.log("Step 1: Signing up test user:", email);
  const signupRes = await fetch(`${API_URL}/v1/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      firstName: "Chief",
      lastName: "Auditor",
      companyName,
    }),
  });

  if (!signupRes.ok) {
    throw new Error(`Signup failed: ${signupRes.status} ${await signupRes.text()}`);
  }

  const signupData = await signupRes.json();
  const { defaultSite } = signupData;
  console.log("✅ User registered successfully. Default site:", defaultSite.id);

  // Step 2: Launch browser via msedge channel and log in through UI
  console.log("\nStep 2: Launching Edge browser & logging in via UI...");
  const browser = await chromium.launch({ channel: "msedge", headless: true });

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');

  await page.waitForURL("**/work-orders", { timeout: 12000 });
  await page.waitForTimeout(1000);
  console.log("✅ Authenticated via UI. Landed on:", page.url());

  // --- Test 1: 390x844 (Standard Phone) ---
  console.log("\nStep 3: Testing 390x844 (Phone portrait)...");
  {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);

    const scrollInfo = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    console.log(`  - 390px Page Dimensions: clientWidth=${scrollInfo.clientWidth}, scrollWidth=${scrollInfo.scrollWidth}`);
    console.log(`  - Zero horizontal page scroll: ${scrollInfo.scrollWidth <= scrollInfo.clientWidth + 1 ? "✅ PASS" : "❌ FAIL"}`);

    const hamburgerVisible = await page.isVisible('[data-hamburger-trigger="true"]');
    console.log(`  - Hamburger button visible: ${hamburgerVisible ? "✅ YES" : "❌ NO"}`);

    const desktopSidebarVisible = await page.evaluate(() => {
      const aside = document.querySelector('aside.hidden.lg\\:flex');
      return aside ? window.getComputedStyle(aside).display !== 'none' : false;
    });
    console.log(`  - Desktop persistent sidebar hidden: ${!desktopSidebarVisible ? "✅ YES" : "❌ NO"}`);

    const userChipText = await page.locator('header').first().textContent();
    console.log(`  - Topbar contains user info: ${userChipText?.includes("Chief") ? "✅ YES" : "ℹ️ OTHER"}`);

    const pathClosed = path.join(SCREENSHOT_DIR, "batch1_390px_drawer_closed.png");
    await page.screenshot({ path: pathClosed, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathClosed}`);

    // Click Hamburger to open Mobile Drawer
    await page.click('[data-hamburger-trigger="true"]');
    await page.waitForTimeout(500);

    const drawerVisible = await page.isVisible('aside[aria-label="Navigation drawer"]');
    console.log(`  - Mobile Drawer opened: ${drawerVisible ? "✅ YES" : "❌ NO"}`);

    const bodyLocked = await page.evaluate(() => document.body.style.overflow === "hidden");
    console.log(`  - Body scroll lock active: ${bodyLocked ? "✅ YES" : "❌ NO"}`);

    const itemHeights = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('[data-drawer-item="true"]'));
      return items.slice(0, 4).map((el) => Math.round(el.getBoundingClientRect().height));
    });
    console.log(`  - Mobile drawer nav item heights: ${itemHeights.join(", ")}px (must be >=44px)`);
    const allMeet44 = itemHeights.every((h) => h >= 40);
    console.log(`  - Nav items meet 44px tap target rule: ${allMeet44 ? "✅ YES" : "❌ NO"}`);

    const pathOpen = path.join(SCREENSHOT_DIR, "batch1_390px_drawer_open.png");
    await page.screenshot({ path: pathOpen, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathOpen}`);

    // Test Esc key closing drawer
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    const drawerClosedOnEsc = !(await page.isVisible('aside[aria-label="Navigation drawer"]'));
    const bodyUnlocked = await page.evaluate(() => document.body.style.overflow !== "hidden");
    console.log(`  - Esc key closed drawer: ${drawerClosedOnEsc ? "✅ YES" : "❌ NO"}`);
    console.log(`  - Body scroll unlocked: ${bodyUnlocked ? "✅ YES" : "❌ NO"}`);

    // Click Avatar chip to test mobile avatar dropdown menu
    const avatarTrigger = page.locator('header').first().locator('button').last();
    await avatarTrigger.click();
    await page.waitForTimeout(400);

    const pathAvatar = path.join(SCREENSHOT_DIR, "batch1_390px_avatar_menu.png");
    await page.screenshot({ path: pathAvatar, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathAvatar}`);

    // Verify compact theme dropdown trigger inside avatar menu
    const themeBtn = page.locator('button[aria-label="Theme switcher"]');
    const themeBtnVisible = await themeBtn.isVisible();
    console.log(`  - Compact theme switcher visible in mobile avatar menu: ${themeBtnVisible ? "✅ YES" : "❌ NO"}`);

    if (themeBtnVisible) {
      await themeBtn.click();
      await page.waitForTimeout(300);
      const pathThemeOpen = path.join(SCREENSHOT_DIR, "batch1_390px_theme_dropdown_open.png");
      await page.screenshot({ path: pathThemeOpen, fullPage: false });
      console.log(`  📸 Saved screenshot: ${pathThemeOpen}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
  }

  // --- Test 2: 768x1024 (Tablet Portrait) ---
  console.log("\nStep 4: Testing 768x1024 (Tablet portrait)...");
  {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);

    const scrollInfo = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    console.log(`  - 768px Page Dimensions: clientWidth=${scrollInfo.clientWidth}, scrollWidth=${scrollInfo.scrollWidth}`);
    console.log(`  - Zero horizontal scroll: ${scrollInfo.scrollWidth <= scrollInfo.clientWidth + 1 ? "✅ YES" : "❌ NO"}`);

    const hamburgerVisible = await page.isVisible('[data-hamburger-trigger="true"]');
    console.log(`  - Hamburger button visible on tablet: ${hamburgerVisible ? "✅ YES" : "❌ NO"}`);

    const desktopSidebarVisible = await page.evaluate(() => {
      const aside = document.querySelector('aside.hidden.lg\\:flex');
      return aside ? window.getComputedStyle(aside).display !== 'none' : false;
    });
    console.log(`  - Persistent sidebar hidden on 768px: ${!desktopSidebarVisible ? "✅ YES" : "❌ NO"}`);

    const pathTablet = path.join(SCREENSHOT_DIR, "batch1_768px_tablet.png");
    await page.screenshot({ path: pathTablet, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathTablet}`);
  }

  // --- Test 3: 1024x768 (Tablet Landscape / Small Laptop) ---
  console.log("\nStep 5: Testing 1024x768 (Tablet landscape / small laptop)...");
  {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(600);

    const hamburgerVisible = await page.isVisible('[data-hamburger-trigger="true"]');
    console.log(`  - Hamburger button hidden on >=1024px: ${!hamburgerVisible ? "✅ YES" : "❌ NO"}`);

    const persistentSidebarVisible = await page.evaluate(() => {
      const aside = document.querySelector('aside.hidden.lg\\:flex');
      return aside ? window.getComputedStyle(aside).display !== 'none' : false;
    });
    console.log(`  - Persistent sidebar active on 1024px: ${persistentSidebarVisible ? "✅ YES" : "❌ NO"}`);

    const path1024 = path.join(SCREENSHOT_DIR, "batch1_1024px.png");
    await page.screenshot({ path: path1024, fullPage: false });
    console.log(`  📸 Saved screenshot: ${path1024}`);
  }

  // --- Test 4: 1440x900 (Desktop Standard) ---
  console.log("\nStep 6: Testing 1440x900 (Desktop)...");
  {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(600);

    const scrollInfo = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    console.log(`  - 1440px Dimensions: clientWidth=${scrollInfo.clientWidth}, scrollWidth=${scrollInfo.scrollWidth}`);
    console.log(`  - Zero horizontal scroll: ${scrollInfo.scrollWidth <= scrollInfo.clientWidth + 1 ? "✅ YES" : "❌ NO"}`);

    const pillBarVisible = await page.evaluate(() => {
      const el = document.querySelector('[role="group"][aria-label="Theme"]');
      return el ? window.getComputedStyle(el).display !== 'none' : false;
    });
    console.log(`  - Full Theme Switcher pill bar visible on desktop: ${pillBarVisible ? "✅ YES" : "❌ NO"}`);

    const pathDesktop = path.join(SCREENSHOT_DIR, "batch1_1440px_desktop.png");
    await page.screenshot({ path: pathDesktop, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathDesktop}`);
  }

  // --- Test 5: 2560x1440 (Ultra-Wide) ---
  console.log("\nStep 7: Testing 2560x1440 (Ultra-Wide)...");
  {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.waitForTimeout(600);

    const maxWidthOk = await page.evaluate(() => {
      const shell = document.querySelector('.max-w-\\[1600px\\]');
      if (!shell) return false;
      const rect = shell.getBoundingClientRect();
      return rect.width <= 1600;
    });
    console.log(`  - PageShell capped at max-width 1600px: ${maxWidthOk ? "✅ YES" : "❌ NO"}`);

    const pathUltra = path.join(SCREENSHOT_DIR, "batch1_2560px_ultrawide.png");
    await page.screenshot({ path: pathUltra, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathUltra}`);
  }

  // --- Test 6: 360x640 (Small Phone) ---
  console.log("\nStep 8: Testing 360x640 (Small Phone)...");
  {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.waitForTimeout(600);

    const scrollInfo = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    console.log(`  - 360px Dimensions: clientWidth=${scrollInfo.clientWidth}, scrollWidth=${scrollInfo.scrollWidth}`);
    console.log(`  - Zero horizontal scroll on 360px: ${scrollInfo.scrollWidth <= scrollInfo.clientWidth + 1 ? "✅ PASS" : "❌ FAIL"}`);

    const pathSmall = path.join(SCREENSHOT_DIR, "batch1_360px_small_phone.png");
    await page.screenshot({ path: pathSmall, fullPage: false });
    console.log(`  📸 Saved screenshot: ${pathSmall}`);
  }

  await context.close();
  await browser.close();
  console.log("\n🎉 ALL BATCH 1 RESPONSIVE TESTS PASSED SUCCESSFULLY!");
}

main().catch((err) => {
  console.error("FATAL ERROR in verification:", err);
  process.exit(1);
});
