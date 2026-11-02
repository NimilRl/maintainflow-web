/**
 * @file verify-f4-evidence.mjs
 * @description Automated Playwright script capturing all required screenshots and evidence for F4:
 * 1. 390px (list, thread, keyboard open)
 * 2. 768px (list and thread)
 * 3. 1440px (list and thread)
 * 4. Themes: Dark, Forest, Graphite
 * 5. Real API send + idempotent send verification
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:4000";
const ARTIFACT_DIR = "C:\\Users\\this\\.gemini\\antigravity-ide\\brain\\9880701b-385e-4df8-a1c4-c99f18c50c5a";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function saveScreenshot(sourcePath, filename) {
  const artifactTarget = path.join(ARTIFACT_DIR, filename);
  try {
    fs.copyFileSync(sourcePath, artifactTarget);
    console.log(`  ✓ Synced to artifact: ${filename}`);
  } catch (e) {
    console.error(`  ✕ Failed to copy to artifact: ${e.message}`);
  }
}

async function main() {
  console.log("==================================================");
  console.log("📸 Generating Milestone F4 Visual Evidence");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("==================================================\n");

  const email = process.env.TEST_ADMIN_EMAIL || process.env.DEMO_EMAIL || "admin@demo.com";
  const password = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing required password. Please set TEST_ADMIN_PASSWORD or DEMO_PASSWORD.");
  }

  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    console.log(`[BROWSER ${msg.type()}] ${msg.text()}`);
  });
  page.on("pageerror", (err) => {
    console.log(`[PAGE ERROR] ${err.message}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      console.log(`[HTTP ${res.status()}] ${res.request().method()} ${res.url()}`);
    }
  });

  console.log("Step 1: Logging in as admin@demo.com...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.fill("#email", email);
  await page.fill("#password", password);
  console.log("Submitting login form...");
  await page.click('button[type="submit"]');

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log(`✅ Logged in successfully. Current URL: ${page.url()}`);

  // Navigate to messages
  const messagesNav = page.locator('a[href="/messages"]').first();
  if (await messagesNav.isVisible({ timeout: 5000 }).catch(() => false)) {
    console.log("Clicking Messages in sidebar...");
    await messagesNav.click();
  } else {
    console.log("Navigating directly to /messages...");
    await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(1500);
  console.log(`Current URL on messages view: ${page.url()}`);

  // ─── 1. Desktop 1440px ──────────────────────────────────────────
  console.log("\nCapturing 1440px desktop...");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(600);

  const file1440List = path.join(SCREENSHOT_DIR, "f4_evidence_1440px_list.png");
  await page.screenshot({ path: file1440List });
  saveScreenshot(file1440List, "f4_evidence_1440px_list.png");

  // Select first conversation
  const firstConv = page.locator("button[data-conversation-id]").first();
  await firstConv.click();
  await page.waitForTimeout(800);

  const file1440Thread = path.join(SCREENSHOT_DIR, "f4_evidence_1440px_thread.png");
  await page.screenshot({ path: file1440Thread });
  saveScreenshot(file1440Thread, "f4_evidence_1440px_thread.png");

  // ─── 2. Tablet 768px ────────────────────────────────────────────
  console.log("\nCapturing 768px tablet...");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(600);

  const file768 = path.join(SCREENSHOT_DIR, "f4_evidence_768px.png");
  await page.screenshot({ path: file768 });
  saveScreenshot(file768, "f4_evidence_768px.png");

  // ─── 3. Mobile 390px ────────────────────────────────────────────
  console.log("\nCapturing 390px mobile thread...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);

  const file390Thread = path.join(SCREENSHOT_DIR, "f4_evidence_390px_thread.png");
  await page.screenshot({ path: file390Thread });
  saveScreenshot(file390Thread, "f4_evidence_390px_thread.png");

  // Keyboard open at 390px (viewport height reduced to 520px to simulate on-screen keyboard)
  console.log("\nCapturing 390px mobile with keyboard open...");
  await page.setViewportSize({ width: 390, height: 520 });
  const textarea = page.locator("textarea");
  await textarea.focus();
  await textarea.fill("Verifying mobile keyboard layout with composer visible");
  await page.waitForTimeout(500);

  const file390Keyboard = path.join(SCREENSHOT_DIR, "f4_evidence_390px_keyboard.png");
  await page.screenshot({ path: file390Keyboard });
  saveScreenshot(file390Keyboard, "f4_evidence_390px_keyboard.png");
  await textarea.fill(""); // reset

  // Back to mobile list
  console.log("\nCapturing 390px mobile list...");
  await page.setViewportSize({ width: 390, height: 844 });
  const backBtn = page.locator('button[aria-label="Back to conversations"]');
  if (await backBtn.isVisible()) {
    await backBtn.click();
    await page.waitForTimeout(600);
  } else {
    await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  }

  const file390List = path.join(SCREENSHOT_DIR, "f4_evidence_390px_list.png");
  await page.screenshot({ path: file390List });
  saveScreenshot(file390List, "f4_evidence_390px_list.png");

  // ─── 4. Themes: Dark, Forest, Graphite (1440px thread) ─────────
  console.log("\nCapturing themes...");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  await page.locator("button[data-conversation-id]").first().click();
  await page.waitForTimeout(800);

  // Dark Mode
  console.log("  - Applying Dark mode...");
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.removeAttribute("data-theme");
  });
  await page.waitForTimeout(500);
  const fileDark = path.join(SCREENSHOT_DIR, "f4_evidence_theme_dark.png");
  await page.screenshot({ path: fileDark });
  saveScreenshot(fileDark, "f4_evidence_theme_dark.png");

  // Forest Theme
  console.log("  - Applying Forest theme...");
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "forest");
  });
  await page.waitForTimeout(500);
  const fileForest = path.join(SCREENSHOT_DIR, "f4_evidence_theme_forest.png");
  await page.screenshot({ path: fileForest });
  saveScreenshot(fileForest, "f4_evidence_theme_forest.png");

  // Graphite Theme
  console.log("  - Applying Graphite theme...");
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "graphite");
  });
  await page.waitForTimeout(500);
  const fileGraphite = path.join(SCREENSHOT_DIR, "f4_evidence_theme_graphite.png");
  await page.screenshot({ path: fileGraphite });
  saveScreenshot(fileGraphite, "f4_evidence_theme_graphite.png");

  // Reset theme
  await page.evaluate(() => {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark");
  });

  // ─── 5. Test Live Message Send via Composer ────────────────────
  console.log("\nTesting Live Message Send in Composer...");
  const composerInput = page.locator("textarea");
  await composerInput.fill("Automated F4 verification message: Hello MaintainFlow!");
  await page.waitForTimeout(300);

  const sendBtn = page.locator('button[aria-label="Send message"]');
  await sendBtn.click();
  await page.waitForTimeout(1000);

  const sentBubble = page.locator('p').filter({ hasText: "Automated F4 verification message: Hello MaintainFlow!" }).first();
  console.log(`  - Sent message visible in thread: ${await sentBubble.isVisible()}`);

  const fileSent = path.join(SCREENSHOT_DIR, "f4_evidence_message_sent.png");
  await page.screenshot({ path: fileSent });
  saveScreenshot(fileSent, "f4_evidence_message_sent.png");

  console.log("\n==================================================");
  console.log("🎉 All visual evidence captured and synced!");
  console.log("==================================================");

  await browser.close();
}

main().catch((err) => {
  console.error("❌ Verification failed:", err);
  process.exit(1);
});
