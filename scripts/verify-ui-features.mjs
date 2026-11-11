import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

if (fs.existsSync(".env.local")) {
  for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([^=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) {
      process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

const FRONTEND_URL = process.env.TEST_FRONTEND_URL || "http://localhost:4000";
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || "admin@demo.com";
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || process.env.DEMO_PASSWORD;
const ARTIFACT_DIR = "C:\\Users\\this\\.gemini\\antigravity\\brain\\a6355c2d-5e40-4947-94ed-18be57344638";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");

function copyToArtifact(sourcePath, filename) {
  if (fs.existsSync(ARTIFACT_DIR)) {
    try {
      fs.copyFileSync(sourcePath, path.join(ARTIFACT_DIR, filename));
    } catch {}
  }
}

async function capture(page, filename) {
  const targetPath = path.join(SCREENSHOT_DIR, filename);
  await page.screenshot({ path: targetPath, fullPage: false });
  console.log(`📸 Captured: ${filename}`);
  copyToArtifact(targetPath, filename);
}

async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Login
  await page.goto(`${FRONTEND_URL}/login`);
  await page.fill("#email", ADMIN_EMAIL);
  await page.fill("#password", ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });

  // Navigate to messages
  await page.goto(`${FRONTEND_URL}/messages/demo-dm-001`);
  await page.waitForTimeout(2000);

  await capture(page, "messages-dm-with-attachment-reaction.png");

  // Hover over message bubble to capture reaction button and hover action bar
  const messageBubble = page.locator('[data-slot="message-bubble"]').last();
  if (await messageBubble.count() > 0) {
    await messageBubble.hover();
    await page.waitForTimeout(300);
    await capture(page, "messages-hover-reaction-trigger.png");

    const reactionTrigger = page.locator('[data-slot="message-reaction-trigger"]').last();
    if (await reactionTrigger.count() > 0) {
      await reactionTrigger.click();
      await page.waitForTimeout(400);
      await capture(page, "messages-reaction-picker-open.png");

      // Click thumbs up
      const thumbsUp = page.locator('[data-slot="message-reaction-picker"] button[title="👍"]').first();
      if (await thumbsUp.count() > 0) {
        await thumbsUp.click();
        await page.waitForTimeout(600);
        await capture(page, "messages-reaction-pill-added.png");
      }
    }
  }

  // Navigate to group conversation demo-channel-001
  await page.goto(`${FRONTEND_URL}/messages/demo-channel-001`);
  await page.waitForTimeout(1500);
  await capture(page, "messages-group-channel-view.png");

  // Click Group filter in sidebar
  const groupFilter = page.locator('button:text-is("Group")');
  if (await groupFilter.count() > 0) {
    await groupFilter.click();
    await page.waitForTimeout(500);
    await capture(page, "messages-group-filter-active.png");
  }

  await browser.close();
  console.log("✅ Verification UI screenshots completed!");
}

main().catch(console.error);

