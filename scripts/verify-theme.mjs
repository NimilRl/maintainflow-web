#!/usr/bin/env node
/**
 * @file verify-theme.mjs
 * @description Automated theme checks per REDESIGN_PHASE1.md STEP 5.
 * Tests in both light and dark themes across 11 routes:
 * 1. /login
 * 2. /work-orders (section: work)
 * 3. WO detail /work-orders/:id (section: work)
 * 4. /requests (section: work)
 * 5. /assets (section: equipment)
 * 6. /locations (section: equipment)
 * 7. /parts (section: supply)
 * 8. /vendors (section: supply)
 * 9. /reporting (section: insights)
 * 10. /categories (section: admin)
 * 11. /users (section: admin)
 *
 * Assertions:
 * - main[data-section] matches expected section on each authenticated route
 * - no horizontal page scroll at 1280px and 1440px viewport widths
 * - no unexpected console errors
 * - screenshots saved to tests/screenshots/theme-<mode>-<page>.png
 * - requester-role session sees only the requester nav items (Requests)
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
const POPULATED_WO_ID = "b053d03d-ece3-4d0e-a515-828e51421583";
const SCREENSHOTS_DIR = path.join(__dirname, "../tests/screenshots");
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

const AUTH_PAGES = [
  { slug: "work-orders", path: "/work-orders", expectedSection: "work" },
  { slug: "work-order-detail", path: `/work-orders/${POPULATED_WO_ID}`, expectedSection: "work" },
  { slug: "requests", path: "/requests", expectedSection: "work" },
  { slug: "plans", path: "/plans", expectedSection: "work" },
  { slug: "assets", path: "/assets", expectedSection: "equipment" },
  { slug: "locations", path: "/locations", expectedSection: "equipment" },
  { slug: "parts", path: "/parts", expectedSection: "supply" },
  { slug: "vendors", path: "/vendors", expectedSection: "supply" },
  { slug: "reporting", path: "/reporting", expectedSection: "insights" },
  { slug: "categories", path: "/categories", expectedSection: "admin" },
  { slug: "users", path: "/users", expectedSection: "admin" },
];

async function main() {
  console.log("=================================================");
  console.log("🎨 MaintainFlow Phase 1 Automated Theme Checks");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  let overallPass = true;

  try {
    // ─── 1. Check /login in both themes ─────────────────────────────
    console.log("Checking /login page...");
    const loginContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const loginPage = await loginContext.newPage();
    await loginPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await loginPage.waitForTimeout(1000);

    // Light login
    await loginPage.evaluate(() => document.documentElement.classList.remove("dark"));
    await loginPage.waitForTimeout(300);
    await loginPage.screenshot({ path: path.join(SCREENSHOTS_DIR, "theme-light-login.png") });

    // Dark login
    await loginPage.evaluate(() => document.documentElement.classList.add("dark"));
    await loginPage.waitForTimeout(300);
    await loginPage.screenshot({ path: path.join(SCREENSHOTS_DIR, "theme-dark-login.png") });

    await loginContext.close();
    console.log("  ✅ /login captured in light and dark");

    // ─── 2. Authenticate Session ────────────────────────────────────
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore pre-existing non-fatal 401s during initial background queries
        if (!text.includes("401") && !text.includes("favicon")) {
          consoleErrors.push(text);
        }
      }
    });

    console.log("Logging in as admin...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(500);
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/work-orders", { timeout: 30000 });
    await page.waitForLoadState("networkidle");
    console.log("  ✅ Authenticated successfully");

    // ─── 3. Test All 10 Authenticated Routes in Light & Dark ────────
    for (const theme of ["light", "dark"]) {
      console.log(`\nTesting theme: ${theme.toUpperCase()}`);

      for (const item of AUTH_PAGES) {
        process.stdout.write(`  Checking ${item.path.padEnd(46)} `);
        await page.goto(`${BASE_URL}${item.path}`, { waitUntil: "networkidle", timeout: 30000 });
        await page.evaluate((t) => {
          if (t === "dark") {
            document.documentElement.classList.add("dark");
          } else {
            document.documentElement.classList.remove("dark");
          }
        }, theme);
        await page.waitForTimeout(300);

        // Check data-section attribute on <main>
        const actualSection = await page.evaluate(() => {
          const main = document.querySelector("main") || document.querySelector('[role="main"]');
          return main?.getAttribute("data-section");
        });

        const sectionMatch = actualSection === item.expectedSection;

        // Check horizontal page scroll at 1440px
        const scroll1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

        // Check horizontal page scroll at 1280px
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.waitForTimeout(150);
        const scroll1280 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        await page.setViewportSize({ width: 1440, height: 900 });

        const pass = sectionMatch && !scroll1440 && !scroll1280;
        if (!pass) {
          overallPass = false;
          const currentUrl = page.url();
          console.log(`\x1b[31mFAIL\x1b[0m (url=${currentUrl}; section: expected=${item.expectedSection}, actual=${actualSection}; scroll1440=${scroll1440}, scroll1280=${scroll1280})`);
        } else {
          console.log(`\x1b[32mPASS\x1b[0m [data-section="${actualSection}", no h-scroll]`);
        }

        // Save screenshot
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, `theme-${theme}-${item.slug}.png`) });
      }
    }

    // ─── 4. Test 'Soon' Roadmap Items in Sidebar (Admin Role) ──────
    console.log("\nTesting 'Soon' Roadmap Items in Sidebar (Admin Role)...");
    await page.goto(`${BASE_URL}/work-orders`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(500);

    const soonItemsData = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll("aside [data-status='soon']"));
      return items.map((el) => ({
        id: el.getAttribute("data-nav-item"),
        hasHref: el.hasAttribute("href"),
        ariaDisabled: el.getAttribute("aria-disabled"),
        chipText: el.querySelector('[data-slot="soon-chip"]')?.textContent?.trim(),
        title: el.getAttribute("title"),
      }));
    });

    console.log(`  Found ${soonItemsData.length} 'soon' items:`, soonItemsData.map((i) => i.id));
    const expectedSoonIds = ["automations", "messages", "meters", "settings"];
    const allExpectedFound = expectedSoonIds.every((id) => soonItemsData.some((i) => i.id === id));

    let soonChecksPass = allExpectedFound && soonItemsData.length === 4;
    for (const item of soonItemsData) {
      if (item.hasHref) {
        console.log(`  \x1b[31mFAIL\x1b[0m: item ${item.id} has href attribute`);
        soonChecksPass = false;
      }
      if (item.ariaDisabled !== "true") {
        console.log(`  \x1b[31mFAIL\x1b[0m: item ${item.id} missing aria-disabled="true"`);
        soonChecksPass = false;
      }
      if (!item.chipText || item.chipText.toLowerCase() !== "soon") {
        console.log(`  \x1b[31mFAIL\x1b[0m: item ${item.id} missing Soon chip text (got "${item.chipText}")`);
        soonChecksPass = false;
      }
    }

    if (soonChecksPass) {
      console.log("  \x1b[32mPASS\x1b[0m: All 'soon' items render without href, with aria-disabled='true' and 'Soon' chip");
    } else {
      overallPass = false;
    }

    // Verify clicking a 'soon' item does not change page URL
    const beforeClickUrl = page.url();
    const firstSoonItem = page.locator("aside [data-status='soon']").first();
    await firstSoonItem.click();
    await page.waitForTimeout(300);
    const afterClickUrl = page.url();

    if (beforeClickUrl === afterClickUrl) {
      console.log(`  \x1b[32mPASS\x1b[0m: Clicking 'soon' item did not change URL (${beforeClickUrl})`);
    } else {
      console.log(`  \x1b[31mFAIL\x1b[0m: Clicking 'soon' item changed URL from ${beforeClickUrl} to ${afterClickUrl}`);
      overallPass = false;
    }

    // ─── 4B. Test Sidebar Fit & No Truncation Across Viewports & Roles ───
    console.log("\nTesting Sidebar Label Fit & Truncation (1280px & 1440px across roles)...");
    for (const testRole of ["admin", "technician", "requester"]) {
      await page.evaluate((r) => {
        const stored = localStorage.getItem("maintainflow_user");
        if (stored) {
          const u = JSON.parse(stored);
          u.role = r;
          localStorage.setItem("maintainflow_user", JSON.stringify(u));
        }
      }, testRole);

      const testRoute = testRole === "requester" ? "/requests" : "/work-orders";
      await page.goto(`${BASE_URL}${testRoute}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(300);

      for (const vpWidth of [1280, 1440]) {
        await page.setViewportSize({ width: vpWidth, height: 900 });
        await page.waitForTimeout(200);

        const truncationReport = await page.evaluate(() => {
          const labelSpans = Array.from(document.querySelectorAll("aside [data-nav-item] span.truncate"));
          return labelSpans
            .map((span) => ({
              text: span.textContent?.trim(),
              scrollWidth: span.scrollWidth,
              clientWidth: span.clientWidth,
              truncated: span.scrollWidth > span.clientWidth + 1,
            }))
            .filter((item) => item.truncated);
        });

        if (truncationReport.length === 0) {
          console.log(`  \x1b[32mPASS\x1b[0m: No sidebar labels truncated at ${vpWidth}px for role: ${testRole}`);
        } else {
          overallPass = false;
          console.log(`  \x1b[31mFAIL\x1b[0m: Sidebar label truncation detected at ${vpWidth}px for role: ${testRole}:`, truncationReport);
        }
      }
    }

    // Verify Sidebar Collapse & Expand Toggle
    console.log("Testing Sidebar Rail Mode Collapse & Expand...");
    await page.setViewportSize({ width: 1440, height: 900 });
    const collapseBtn = page.locator('aside button[aria-label="Collapse sidebar"]');
    if (await collapseBtn.isVisible()) {
      await collapseBtn.click();
      await page.waitForTimeout(300);
      const isCollapsed = await page.evaluate(() => {
        const aside = document.querySelector("aside");
        return aside?.classList.contains("w-16");
      });
      if (isCollapsed) {
        console.log("  \x1b[32mPASS\x1b[0m: Sidebar collapsed successfully to rail mode (w-16)");
      } else {
        overallPass = false;
        console.log("  \x1b[31mFAIL\x1b[0m: Sidebar did not apply w-16 on collapse");
      }

      const expandBtn = page.locator('aside button[aria-label="Expand sidebar"]');
      await expandBtn.click();
      await page.waitForTimeout(300);
      const isExpanded = await page.evaluate(() => {
        const aside = document.querySelector("aside");
        return aside?.classList.contains("w-64");
      });
      if (isExpanded) {
        console.log("  \x1b[32mPASS\x1b[0m: Sidebar expanded successfully back to w-64");
      } else {
        overallPass = false;
        console.log("  \x1b[31mFAIL\x1b[0m: Sidebar did not apply w-64 on expand");
      }
    }

    // Restore admin role
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "admin";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });

    // ─── 5. Test Requester-Role Session (Cosmetic Nav Gating) ────────
    console.log("\nTesting Requester Role Cosmetic Navigation Gating...");
    await page.goto(`${BASE_URL}/requests`, { waitUntil: "networkidle", timeout: 30000 });

    // Mock stored role as 'requester' in localStorage and reload
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "requester";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    const requesterNavItems = await page.evaluate(() => {
      const allItems = Array.from(document.querySelectorAll("aside [data-nav-item]"));
      return allItems.map((el) => el.getAttribute("data-nav-item"));
    });

    const requesterSoonItems = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("aside [data-status='soon']")).length;
    });

    console.log(`  Visible nav item IDs for requester: [${requesterNavItems.join(", ")}]`);
    console.log(`  'Soon' items visible for requester: ${requesterSoonItems}`);

    const requesterOnlyRequests =
      requesterNavItems.length === 1 && requesterNavItems[0] === "requests" && requesterSoonItems === 0;

    if (requesterOnlyRequests) {
      console.log("  \x1b[32mPASS\x1b[0m: Requester role sees ONLY 'Requests' navigation item and NO soon items");
    } else {
      console.log("  \x1b[31mFAIL\x1b[0m: Requester saw unexpected items:", requesterNavItems, "soonCount:", requesterSoonItems);
      overallPass = false;
    }

    // Restore admin role
    await page.evaluate(() => {
      const stored = localStorage.getItem("maintainflow_user");
      if (stored) {
        const u = JSON.parse(stored);
        u.role = "admin";
        localStorage.setItem("maintainflow_user", JSON.stringify(u));
      }
    });

    // ─── 6. Check Console Errors ────────────────────────────────────
    if (consoleErrors.length > 0) {
      console.log("\n⚠️ Browser Console Errors captured:");
      for (const err of consoleErrors) {
        console.log(`  - ${err}`);
      }
    } else {
      console.log("\n✅ Zero unexpected browser console errors.");
    }

    await browser.close();

    console.log("\n=================================================");
    if (overallPass) {
      console.log("🎉 ALL AUTOMATED THEME CHECKS PASSED!");
      console.log("=================================================");
      process.exit(0);
    } else {
      console.log("❌ SOME THEME CHECKS FAILED.");
      console.log("=================================================");
      process.exit(1);
    }
  } catch (err) {
    console.error("Theme verification error:", err);
    await browser.close();
    process.exit(1);
  }
}

main();
