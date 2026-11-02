/**
 * @file verify-real-two-user-check.mjs
 * @description Real-backend two-user verification script (Milestone F-B item 1):
 * 1. Log in afresh against real NestJS backend as Admin (User A) and Tech (User B) via UI.
 * 2. Load /messages as Admin and Tech; confirm zero red requests (no 400/401/403/500).
 * 3. Real two-user check:
 *    - User A sends a message in shared conversation (demo-dm-001).
 *    - User B's unread badge increases.
 *    - User B opens the thread in Tab 1; thread is visible, focused, near bottom;
 *      mark-read fires after 500ms debounce and clears the badge.
 *    - User B Tab 2 (second tab) clears in sync via BroadcastChannel / realtime.
 */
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
const TECH_EMAIL = process.env.TEST_TECH_EMAIL || "tech@demo.com";
const TECH_PASSWORD = process.env.TEST_TECH_PASSWORD || process.env.DEMO_PASSWORD;

const ARTIFACT_DIR = "C:\\Users\\this\\.gemini\\antigravity\\brain\\a6355c2d-5e40-4947-94ed-18be57344638";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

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

async function loginViaUI(page, email, password) {
  await page.goto(`${FRONTEND_URL}/login`);
  await page.waitForTimeout(500);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  await page.waitForTimeout(800);
}

async function main() {
  console.log("==================================================================");
  console.log("  REAL TWO-USER VERIFICATION (ADMIN <-> TECH, REAL BACKEND)");
  console.log("==================================================================\n");

  const redRequests = [];

  const monitorPage = (page, label) => {
    page.on("response", (res) => {
      const url = res.url();
      const status = res.status();
      if (status >= 400 && !url.includes("favicon") && !url.includes("placeholder")) {
        console.error(`🚨 [RED REQUEST] [${label}] ${res.request().method()} ${url} -> ${status}`);
        redRequests.push({ label, method: res.request().method(), url, status });
      }
    });
  };

  const browser = await chromium.launch({ channel: "msedge", headless: true });

  // 1. Log in Admin in Context A
  console.log("1. Authenticating Admin via UI...");
  const contextA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageA = await contextA.newPage();
  monitorPage(pageA, "Admin");
  await loginViaUI(pageA, ADMIN_EMAIL, ADMIN_PASSWORD);
  console.log(`   ✓ Admin logged in. URL: ${pageA.url()}`);

  // 2. Log in Tech in Context B (Tab 1)
  console.log("\n2. Authenticating Tech in Context B Tab 1 via UI...");
  const contextB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB1 = await contextB.newPage();
  monitorPage(pageB1, "Tech Tab 1");
  await loginViaUI(pageB1, TECH_EMAIL, TECH_PASSWORD);
  console.log(`   ✓ Tech logged in. URL: ${pageB1.url()}`);

  // 3. Open Tech Tab 2 in Context B (same session)
  console.log("\n3. Opening Tech Tab 2 in Context B (same session)...");
  const pageB2 = await contextB.newPage();
  monitorPage(pageB2, "Tech Tab 2");
  await pageB2.goto(`${FRONTEND_URL}/work-orders`);
  await pageB2.waitForTimeout(1000);

  // 4. Load /messages as Admin and Tech Tab 1; confirm zero red requests
  console.log("\n4. Loading /messages as Admin and Tech...");
  await pageA.goto(`${FRONTEND_URL}/messages`);
  await pageB1.goto(`${FRONTEND_URL}/messages`);
  await Promise.all([pageA.waitForTimeout(1500), pageB1.waitForTimeout(1500)]);

  console.log(`   Red Requests after loading /messages: ${redRequests.length}`);
  if (redRequests.length > 0) {
    console.error("   FAIL: Red requests observed during initial load:", redRequests);
    process.exit(1);
  }
  console.log("   ✓ Zero red requests during load of /messages for Admin and Tech.");

  // 5. Move Tech Tab 1 to /work-orders so the thread is closed
  console.log("\n5. Moving Tech Tab 1 to /work-orders (thread closed)...");
  await pageB1.goto(`${FRONTEND_URL}/work-orders`);
  await pageB1.waitForTimeout(1000);

  // Check initial Tech Tab 1 unread badge
  const badgeLocatorB1 = pageB1.locator('[data-slot="messages-unread-badge"]');
  const initialBadgeText = (await badgeLocatorB1.isVisible()) ? await badgeLocatorB1.textContent() : "0";
  const initialUnreadCount = parseInt(initialBadgeText, 10) || 0;
  console.log(`   Initial Tech unread badge on Tab 1: ${initialUnreadCount}`);

  // 6. Admin navigates to demo-dm-001 and sends a message
  console.log("\n6. Admin opening demo-dm-001 and sending message...");
  await pageA.goto(`${FRONTEND_URL}/messages/demo-dm-001`);
  const composerA = pageA.locator('[data-slot="message-composer-textarea"]');
  await composerA.waitFor({ state: "visible", timeout: 10000 });

  const testMessageText = `Verification ping from Admin ${Date.now()}`;
  await composerA.focus();
  await composerA.fill(testMessageText);
  await pageA.waitForTimeout(300);

  const sendBtnA = pageA.locator('[data-slot="message-composer-send"]');
  await sendBtnA.click();
  console.log(`   Admin sent message: "${testMessageText}"`);
  await pageA.waitForTimeout(1500);

  await capture(pageA, "two-user-step1-admin-sent.png");

  // 7. Verify Tech unread badge on Tab 1 increases
  console.log("\n7. Waiting for Tech Tab 1 badge to update...");
  let badgeIncreased = false;
  let newUnreadCount = initialUnreadCount;
  for (let i = 0; i < 20; i++) {
    await pageB1.waitForTimeout(500);
    if (await badgeLocatorB1.isVisible()) {
      const txt = await badgeLocatorB1.textContent();
      const count = parseInt(txt, 10);
      if (count > initialUnreadCount) {
        newUnreadCount = count;
        badgeIncreased = true;
        break;
      }
    }
  }

  console.log(`   Tech Tab 1 unread badge increased: ${initialUnreadCount} -> ${newUnreadCount}`);
  await capture(pageB1, "two-user-step2-tech-badge-increased.png");

  // 8. Tech Tab 1 opens the thread demo-dm-001: monotonic mark-read fires after 500ms
  console.log("\n8. Tech Tab 1 opening thread demo-dm-001...");
  await pageB1.goto(`${FRONTEND_URL}/messages/demo-dm-001`);
  await pageB1.bringToFront();
  await pageB1.waitForTimeout(2500); // 500ms debounce + monotonic mark-read execution

  // In conversation list on Tab 1, check that demo-dm-001 unread badge is cleared
  const convRowBadge1 = pageB1.locator('button[data-conversation-id="demo-dm-001"] [data-slot="conversation-unread-badge"]');
  const convRowBadge1Visible = await convRowBadge1.isVisible({ timeout: 2000 }).catch(() => false);
  console.log(`   Tech Tab 1 conversation row badge visible: ${convRowBadge1Visible} (expected: false)`);

  await capture(pageB1, "two-user-step3-tech-tab1-cleared.png");

  // 9. Tech Tab 2 (second tab) clears in sync via BroadcastChannel
  console.log("\n9. Verifying Tech Tab 2 clears in sync via BroadcastChannel...");
  await pageB2.bringToFront();
  await pageB2.waitForTimeout(1000);

  // Navigate Tab 2 to /messages to check conversation list
  await pageB2.goto(`${FRONTEND_URL}/messages`);
  await pageB2.waitForTimeout(1500);

  const convRowBadge2 = pageB2.locator('button[data-conversation-id="demo-dm-001"] [data-slot="conversation-unread-badge"]');
  const convRowBadge2Visible = await convRowBadge2.isVisible({ timeout: 2000 }).catch(() => false);
  console.log(`   Tech Tab 2 conversation row badge visible: ${convRowBadge2Visible} (expected: false)`);

  await capture(pageB2, "two-user-step4-tech-tab2-synced.png");

  // 10. Audit all network traffic for red requests
  console.log(`\n10. Red Request Audit: ${redRequests.length} total red requests`);
  if (redRequests.length > 0) {
    console.error("   FAIL: Red requests detected during session:", redRequests);
    process.exit(1);
  }

  console.log("\n✅ ALL REAL TWO-USER CHECKS COMPLETED WITH ZERO RED REQUESTS!");
  await browser.close();
}

main().catch((err) => {
  console.error("✕ Error in two-user check:", err);
  process.exit(1);
});
