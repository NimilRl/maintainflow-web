/**
 * @file verify-f-b.mjs
 * @description Visual verification and screenshot capture for Milestone F-B:
 * - 1440px Desktop view (unread pills, sidebar badge, thread)
 * - 768px Tablet view
 * - 390px Mobile view with keyboard open (composer focused, 520px height)
 * - Dark mode
 * - Forest theme
 * - Graphite theme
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
const ARTIFACT_DIR = "C:\\Users\\this\\.gemini\\antigravity\\brain\\a6355c2d-5e40-4947-94ed-18be57344638";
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
  console.log("📸 Generating Milestone F-B Visual Evidence");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("==================================================\n");

  const email = process.env.TEST_ADMIN_EMAIL || process.env.DEMO_EMAIL || "admin@demo.com";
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

  console.log("Step 1: Logging in...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log(`✅ Logged in successfully. Current URL: ${page.url()}`);

  // Navigate to /messages
  await page.goto(`${BASE_URL}/messages`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);

  // Click first conversation to open thread
  const firstConv = page.locator("button[data-conversation-id]").first();
  if (await firstConv.isVisible({ timeout: 5000 }).catch(() => false)) {
    await firstConv.click();
    await page.waitForTimeout(1000);
  }

  // 1. Desktop 1440px
  console.log("\n1. Capturing Desktop 1440px view...");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-1440px.png");

  // 2. Tablet 768px
  console.log("\n2. Capturing Tablet 768px view...");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-768px.png");

  // 3. Mobile 390px with keyboard open (simulated at 520px height)
  console.log("\n3. Capturing Mobile 390px with keyboard open...");
  await page.setViewportSize({ width: 390, height: 520 });
  const textarea = page.locator("textarea").first();
  if (await textarea.isVisible({ timeout: 3000 }).catch(() => false)) {
    await textarea.focus();
    await textarea.fill("Verifying monotonic mark-read with composer visible");
  }
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-390px-keyboard-open.png");

  // Clear textarea
  if (await textarea.isVisible().catch(() => false)) {
    await textarea.fill("");
  }

  // Restore desktop size for theme captures
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);

  // 4. Dark Mode
  console.log("\n4. Capturing Dark mode...");
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.removeAttribute("data-theme");
  });
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-dark.png");

  // 5. Forest Theme
  console.log("\n5. Capturing Forest theme...");
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "forest");
  });
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-forest.png");

  // 6. Graphite Theme
  console.log("\n6. Capturing Graphite theme...");
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "graphite");
  });
  await page.waitForTimeout(800);
  await capture(page, "messages-fb-graphite.png");

  await browser.close();
  console.log("\n✅ All Milestone F-B visual evidence generated successfully!");
}

main().catch((err) => {
  console.error("✕ Error during visual verification:", err);
  process.exit(1);
});

