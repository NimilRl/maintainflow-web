import { chromium } from "playwright";
import path from "path";

const BASE_URL = "http://localhost:4000";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");

async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const authStoragePath = path.join(SCREENSHOT_DIR, "auth_state.json");
  const context = await browser.newContext({
    storageState: authStoragePath,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/work-orders`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Click User Avatar dropdown trigger in header
  const userTrigger = page.locator('header').first().locator('button[data-slot="dropdown-menu-trigger"]');
  await userTrigger.click();
  await page.waitForTimeout(500);

  const menuVisible = await page.locator('[data-slot="dropdown-menu-content"]').isVisible();
  console.log("Avatar menu visible on 390px:", menuVisible);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "batch1_390px_avatar_menu.png") });
  console.log("📸 Saved batch1_390px_avatar_menu.png");

  // Now click Theme Switcher compact trigger inside the menu
  const themeTrigger = page.locator('button[aria-label="Theme switcher"]');
  if (await themeTrigger.isVisible()) {
    console.log("Compact theme switcher visible inside mobile avatar menu: ✅ YES");
    await themeTrigger.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "batch1_390px_theme_dropdown_open.png") });
    console.log("📸 Saved batch1_390px_theme_dropdown_open.png");
  } else {
    console.log("Theme switcher trigger visible: ❌ NO");
  }

  await context.close();
  await browser.close();
}

main().catch(console.error);
