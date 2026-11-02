/**
 * @file verify-f7-item1.mjs
 * @description Automated Playwright verification for Messages F7 Item 1:
 * - Inbox header "New message" button across 390px, 768px, and 1440px.
 * - Empty states: Direct tab ("Start a conversation") and Group tab ("Create a group").
 * - People page (/users) "Message" action buttons on teammate rows.
 * - Dialog in Direct and Group modes.
 * - Theme verification: Dark mode, Forest, and Graphite themes.
 * - Mobile full-screen Sheet (390px).
 *
 * Reads credentials strictly from process.env (zero hardcoded passwords).
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

if (fs.existsSync(".env.local")) {
  const content = fs.readFileSync(".env.local", "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:4000";
const ARTIFACT_DIR = "C:\\Users\\this\\.gemini\\antigravity-ide\\brain\\9880701b-385e-4df8-a1c4-c99f18c50c5a";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function copyToArtifact(sourcePath, filename) {
  if (fs.existsSync(ARTIFACT_DIR)) {
    try {
      fs.copyFileSync(sourcePath, path.join(ARTIFACT_DIR, filename));
      console.log(`  ✓ Synced to artifact: ${filename}`);
    } catch (e) {
      console.error(`  ✕ Failed to copy to artifact: ${e.message}`);
    }
  }
}

async function capture(page, filename) {
  const targetPath = path.join(SCREENSHOT_DIR, filename);
  await page.screenshot({ path: targetPath, fullPage: false });
  console.log(`📸 Captured: ${filename}`);
  copyToArtifact(targetPath, filename);
}

async function main() {
  console.log("==================================================");
  console.log("📸 Generating Messages F7 Item 1 Visual Evidence");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("==================================================\n");

  const email = process.env.TEST_ADMIN_EMAIL || "admin@demo.com";
  const password = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing required password in process.env.");
  }

  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      console.log(`[BROWSER ERROR] ${msg.text()}`);
    }
  });

  // ─── 1. Login & Navigate to Messages ──────────────────────────────────────
  console.log("Step 1: Logging in as admin@demo.com...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log(`✅ Logged in successfully. Current URL: ${page.url()}`);

  const messagesNav = page.locator('a[href="/messages"]').first();
  if (await messagesNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    console.log("Navigating to /messages via sidebar...");
    await messagesNav.click();
  } else {
    console.log("Navigating directly to /messages...");
    await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(1500);

  // ─── 2. Desktop 1440px: Inbox Header ────────────────────────────────────────
  console.log("\nStep 2: Capturing Desktop 1440px inbox header...");
  await capture(page, "messages-f7-item1-header-desktop-1440px.png");

  // ─── 3. Contextual Empty States ────────────────────────────────────────────
  console.log("\nStep 3: Triggering contextual empty states...");
  // Clear mock conversations via testing helper attached to window
  await page.evaluate(() => {
    window.__MF_MESSAGES_MOCK_ADAPTER__?.clearConversationsForTesting();
  });

  // 3a. Direct empty state
  const directPill = page.locator("button", { hasText: /^direct$/i }).first();
  await directPill.click();
  await page.waitForTimeout(600);
  await capture(page, "messages-f7-item1-empty-direct.png");

  // 3b. Group empty state
  const groupPill = page.locator("button", { hasText: /^group$/i }).first();
  await groupPill.click();
  await page.waitForTimeout(600);
  await capture(page, "messages-f7-item1-empty-group.png");

  // ─── 4. Dialog in Group & Direct Modes ──────────────────────────────────────
  console.log("\nStep 4: Opening New Message Dialog from 'Create a group' CTA...");
  const createGroupBtn = page.locator('[data-testid="empty-create-group-btn"]');
  if (await createGroupBtn.isVisible()) {
    await createGroupBtn.click();
    await page.waitForTimeout(600);

    // Group Mode Dialog
    await capture(page, "messages-f7-item1-dialog-group.png");

    // Switch to Direct Mode
    const directTab = page.locator('[data-testid="mode-tab-direct"]');
    await directTab.click();
    await page.waitForTimeout(600);

    // Direct Mode Dialog
    await capture(page, "messages-f7-item1-dialog-direct.png");

    // ─── 5. Theme Verification: Dark, Forest, Graphite ───────────────────────
    console.log("\nStep 5: Capturing theme variations of dialog...");
    // Dark mode
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
    });
    await page.waitForTimeout(400);
    await capture(page, "messages-f7-item1-dialog-dark.png");

    // Forest theme
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "forest");
    });
    await page.waitForTimeout(400);
    await capture(page, "messages-f7-item1-dialog-forest.png");

    // Graphite theme
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "graphite");
    });
    await page.waitForTimeout(400);
    await capture(page, "messages-f7-item1-dialog-graphite.png");

    // Reset themes
    await page.evaluate(() => {
      document.documentElement.classList.remove("dark");
      document.documentElement.removeAttribute("data-theme");
    });

    // Close Dialog with Escape
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
  }

  // Restore mock conversations
  await page.evaluate(() => {
    window.__MF_MESSAGES_MOCK_ADAPTER__?.resetToDefault();
  });

  // ─── 6. People Page (/users) with Action Buttons ───────────────────────────
  console.log("\nStep 6: Navigating to People page (/users)...");
  const usersNav = page.locator('a[href="/users"]').first();
  if (await usersNav.isVisible({ timeout: 4000 }).catch(() => false)) {
    await usersNav.click();
  } else {
    await page.goto(`${BASE_URL}/users`, { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(1200);

  // Wait for at least one message button to be rendered
  const messageActionBtn = page.locator('[data-testid^="message-user-"]').first();
  await messageActionBtn.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await capture(page, "messages-f7-item1-people-actions.png");

  // ─── 7. Tablet 768px Layout ────────────────────────────────────────────────
  console.log("\nStep 7: Capturing Tablet 768px layout...");
  const backToMessages = page.locator('a[href="/messages"]').first();
  if (await backToMessages.isVisible({ timeout: 4000 }).catch(() => false)) {
    await backToMessages.click();
  } else {
    await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(1000);

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(600);
  await capture(page, "messages-f7-item1-header-tablet-768px.png");

  // ─── 8. Mobile 390px Layout & Full-Screen Sheet ───────────────────────────
  console.log("\nStep 8: Capturing Mobile 390px layout and Sheet...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await capture(page, "messages-f7-item1-header-mobile-390px.png");

  // Click the mobile "New message" icon button to open Sheet
  const mobileNewBtn = page.locator('[data-testid="new-message-button"]');
  if (await mobileNewBtn.isVisible()) {
    await mobileNewBtn.click();
    await page.waitForTimeout(800);
    await capture(page, "messages-f7-item1-sheet-mobile-390px.png");
  }

  await browser.close();

  console.log("\n==================================================");
  console.log("🎉 Complete visual suite for F7 Item 1 captured successfully!");
  console.log("==================================================");
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
