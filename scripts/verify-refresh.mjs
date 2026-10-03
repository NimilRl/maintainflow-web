#!/usr/bin/env node
/**
 * @file verify-refresh.mjs
 * @description Automated Playwright verification for JWT token refresh & retry mechanism.
 *
 * Test Case 1: Silent Token Refresh & Request Retry
 *   - Simulates token expiration (401 on data API request).
 *   - Verifies /auth/refresh was called once.
 *   - Verifies original request was retried and succeeded (200).
 *   - Verifies session remained intact (did NOT redirect to /login).
 *
 * Test Case 2: Expired / Invalid Refresh Token Clean Logout
 *   - Simulates refresh token failure (401 on /auth/refresh).
 *   - Verifies client triggers clean logout to /login without crashing.
 *
 * Security: NEVER prints raw tokens.
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, "../.env.local");

let email = "admin@demo.com";
let password = "";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DEMO_PASSWORD=")) {
      password = trimmed.replace("DEMO_PASSWORD=", "").trim();
    }
    if (trimmed.startsWith("DEMO_EMAIL=")) {
      email = trimmed.replace("DEMO_EMAIL=", "").trim();
    }
  }
}

if (!password) {
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🔄 MaintainFlow Token Refresh & Retry Verification");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  let overallPass = true;

  try {
    // ─────────────────────────────────────────────────────────────
    // CASE 1: Successful Refresh & Retry on 401
    // ─────────────────────────────────────────────────────────────
    console.log("▶ Case 1: Intercept API with 401 → verify refresh called, retried, remained logged in...");
    const context1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page1 = await context1.newPage();

    let pageErrors1 = [];
    page1.on("pageerror", (err) => pageErrors1.push(err.message));

    // Log in
    await page1.goto(`${BASE_URL}/login`, { waitUntil: "networkidle", timeout: 30000 });
    await page1.fill('input[type="email"]', email);
    await page1.fill('input[type="password"]', password);
    await page1.click('button[type="submit"]');
    await page1.waitForURL("**/work-orders", { timeout: 30000 });
    await page1.waitForLoadState("networkidle");
    console.log("  ✅ Logged in successfully");

    let refreshEndpointCalledCount = 0;
    let injected401Count = 0;
    let retrySucceeded = false;

    // Route handler for Case 1
    await page1.route("**/api/**", async (route, request) => {
      const url = request.url();

      if (url.includes("/auth/refresh")) {
        refreshEndpointCalledCount++;
        return route.continue();
      }

      // First data request gets a simulated 401 (token expired)
      if (injected401Count === 0 && !url.includes("/auth/login")) {
        injected401Count++;
        console.log(`  [Mock] Injecting 401 for: ${url.replace(BASE_URL, "")}`);
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Simulated token expiration (401)" }),
        });
      }

      // Next requests (including the automatic retry) continue normally
      try {
        const response = await route.fetch();
        if (injected401Count > 0 && response.status() === 200) {
          retrySucceeded = true;
        }
        return route.fulfill({ response });
      } catch {
        return route.continue();
      }
    });

    // Navigate to /requests which triggers data API call
    console.log("  Navigating to /requests to trigger API call...");
    await page1.goto(`${BASE_URL}/requests`, { waitUntil: "networkidle", timeout: 30000 });
    await page1.waitForTimeout(1000);

    const currentUrl1 = page1.url();
    const remainedLoggedIn = !currentUrl1.includes("/login");

    console.log(`  Refresh endpoint called: ${refreshEndpointCalledCount} time(s)`);
    console.log(`  401 injected: ${injected401Count}`);
    console.log(`  Retry succeeded: ${retrySucceeded}`);
    console.log(`  Remained logged in: ${remainedLoggedIn} (${currentUrl1})`);

    const case1Pass =
      injected401Count === 1 &&
      refreshEndpointCalledCount === 1 &&
      retrySucceeded &&
      remainedLoggedIn &&
      pageErrors1.length === 0;

    if (case1Pass) {
      console.log("  \x1b[32mPASS\x1b[0m: Case 1 passed (token refreshed, request retried, session preserved)\n");
    } else {
      console.log("  \x1b[31mFAIL\x1b[0m: Case 1 failed\n");
      overallPass = false;
    }

    await context1.close();

    // ─────────────────────────────────────────────────────────────
    // CASE 2: Failed Refresh → Clean Logout
    // ─────────────────────────────────────────────────────────────
    console.log("▶ Case 2: Intercept refresh with 401 → verify clean logout to /login with no crash...");
    const context2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page2 = await context2.newPage();

    let pageErrors2 = [];
    page2.on("pageerror", (err) => pageErrors2.push(err.message));

    // Log in
    await page2.goto(`${BASE_URL}/login`, { waitUntil: "networkidle", timeout: 30000 });
    await page2.fill('input[type="email"]', email);
    await page2.fill('input[type="password"]', password);
    await page2.click('button[type="submit"]');
    await page2.waitForURL("**/work-orders", { timeout: 30000 });
    await page2.waitForLoadState("networkidle");

    // Intercept refresh endpoint to return 401
    let refreshFailedCalled = false;
    let data401Injected = false;

    await page2.route("**/api/**", async (route, request) => {
      const url = request.url();

      if (url.includes("/auth/refresh")) {
        refreshFailedCalled = true;
        console.log("  [Mock] Injecting 401 for /auth/refresh");
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Invalid or expired refresh token" }),
        });
      }

      if (!data401Injected && !url.includes("/auth/login")) {
        data401Injected = true;
        console.log(`  [Mock] Injecting initial 401 for: ${url.replace(BASE_URL, "")}`);
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Initial token expiration" }),
        });
      }

      return route.continue();
    });

    // Navigate to /assets to trigger initial 401 followed by refresh attempt
    console.log("  Navigating to /assets to trigger 401 and refresh failure...");
    await page2.goto(`${BASE_URL}/assets`, { waitUntil: "domcontentloaded", timeout: 30000 });

    // Expect redirection to /login
    await page2.waitForURL("**/login", { timeout: 15000 });
    await page2.waitForTimeout(500);

    const currentUrl2 = page2.url();
    const redirectedToLogin = currentUrl2.includes("/login");

    console.log(`  Refresh endpoint called and failed: ${refreshFailedCalled}`);
    console.log(`  Redirected cleanly to /login: ${redirectedToLogin} (${currentUrl2})`);
    console.log(`  Page crash / unhandled errors: ${pageErrors2.length}`);

    const case2Pass =
      refreshFailedCalled &&
      redirectedToLogin &&
      pageErrors2.length === 0;

    if (case2Pass) {
      console.log("  \x1b[32mPASS\x1b[0m: Case 2 passed (clean redirect to /login on failed refresh without crash)\n");
    } else {
      console.log("  \x1b[31mFAIL\x1b[0m: Case 2 failed\n");
      overallPass = false;
    }

    await context2.close();
    await browser.close();

    console.log("=================================================");
    if (overallPass) {
      console.log("🎉 ALL TOKEN REFRESH TESTS PASSED!");
      console.log("=================================================");
      process.exit(0);
    } else {
      console.error("💥 SOME TOKEN REFRESH TESTS FAILED!");
      console.log("=================================================");
      process.exit(1);
    }
  } catch (err) {
    console.error("verify-refresh error:", err);
    await browser.close();
    process.exit(1);
  }
}

main();
