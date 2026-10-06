#!/usr/bin/env node
/**
 * @file verify-locales.mjs
 * @description Playwright verification of time format across locales (en-US vs fr-FR).
 * Tests the 7 required touchpoints for the same maintenance plan:
 *  1. Plan form time field (and live schedule preview time)
 *  2. Summary sentence
 *  3. Table Next run cell
 *  4. Drawer Next run
 *  5. Upcoming agenda row time
 *  6. Skip next run dialog
 *  7. Success toast
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Credentials from .env.local ─────────────────────────────────────────────
let demoPassword = "";
let demoEmail = "admin@demo.com";
try {
  const envContent = fs.readFileSync(path.join(__dirname, "../.env.local"), "utf-8");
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
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const API_BASE = "https://eliteserver.tail46b86c.ts.net:8443/api/v1";
const TIMESTAMP = Date.now();
const PLAN_TITLE = `pw-pm-fe-${TIMESTAMP}-locale-check`;

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

async function apiLogin() {
  const r = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: demoEmail, password: demoPassword }),
  });
  const d = await r.json();
  return d.accessToken || d.data?.accessToken || d.token;
}

async function apiDeletePlan(token, planId) {
  if (!planId) return;
  try {
    await fetch(`${API_BASE}/preventive-maintenance/${planId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (e) {
    // ignore
  }
}

async function apiDeleteAllTestPlans(token) {
  try {
    const r = await fetch(`${API_BASE}/preventive-maintenance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    const plans = d.data?.data || d.data || d;
    if (Array.isArray(plans)) {
      for (const p of plans) {
        if (p.title && p.title.startsWith("pw-pm-fe-")) {
          await apiDeletePlan(token, p.id);
        }
      }
    }
  } catch (err) {
    console.error("[cleanup] Error:", err.message);
  }
}

async function apiCreateTestPlan(token) {
  const r = await fetch(`${API_BASE}/preventive-maintenance`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: PLAN_TITLE,
      priority: "medium",
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-03-08T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    }),
  });
  const d = await r.json();
  return d.data || d;
}

async function apiResetPlanSchedule(token, planId) {
  await fetch(`${API_BASE}/preventive-maintenance/${planId}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      schedule: {
        unit: "day",
        interval: 1,
        startAt: "2030-03-08T13:00:00.000Z",
        timezone: "America/Detroit",
      },
    }),
  });
}

async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForSelector('input[type="email"], input#email', { timeout: 10000 });
  if (page.url().includes("/login")) {
    await page.locator('input[type="email"], input#email').fill(demoEmail);
    await page.locator('input[type="password"], input#password').fill(demoPassword);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  }
}

async function checkLocale(browser, locale, planId) {
  const context = await browser.newContext({
    locale,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  try {
    await loginViaUI(page);

    // 1. Table Next run cell & Edit form
    await page.goto(`${BASE_URL}/plans`);
    await page.waitForSelector("table", { timeout: 15000 });

    const row = page.locator("table tbody tr").filter({ hasText: PLAN_TITLE });
    await row.waitFor({ timeout: 10000 });

    // Table Next run
    const tableNextRun = (await row.locator("td").nth(2).innerText()).trim();

    // Open Edit form
    await row.getByRole("button", { name: /Edit/i }).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 8000 });

    const formTimeInput = await page.locator("#plan-start-time").inputValue();
    const formPreviewRun1 = (await page.locator('[data-slot="schedule-preview"] [data-run-index="1"]').innerText()).trim();
    const summarySentence = (await page.locator('[data-slot="schedule-summary-box"]').innerText()).trim();

    await page.getByRole("button", { name: "Cancel" }).click();
    await page.waitForSelector('[role="dialog"]', { state: "hidden", timeout: 8000 });

    // 2. Drawer Next run
    await row.click();
    const drawer = page.locator('[role="dialog"]');
    await drawer.waitFor({ state: "visible", timeout: 8000 });

    const drawerNextRun = (await drawer.locator('span:text-is("Next run") + span').innerText()).trim();

    // 3. Skip next run dialog from drawer
    await drawer.getByRole("button", { name: /Skip next run/i }).click();
    const skipDialog = page.getByRole("dialog", { name: "Skip next run" });
    await skipDialog.waitFor({ state: "visible", timeout: 8000 });

    const skipDialogText = (await skipDialog.locator('[data-slot="dialog-description"]').innerText()).trim();

    // 4. Success toast
    await skipDialog.getByRole("button", { name: "Skip run" }).click();
    const toast = page.locator("[data-sonner-toast]").first();
    await toast.waitFor({ state: "visible", timeout: 8000 });
    const toastText = (await toast.innerText()).trim();

    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);

    // 5. Upcoming agenda row time
    await page.goto(`${BASE_URL}/plans?view=upcoming&from=2030-03-08&days=7`);
    await page.waitForSelector('[data-slot="agenda-item-row"]', { timeout: 15000 });

    const agendaRow = page.locator(`[data-slot="agenda-item-row"][data-plan-id="${planId}"]`).first();
    await agendaRow.waitFor({ timeout: 10000 });
    const agendaTime = (await agendaRow.locator("span.tabular-nums").innerText()).trim();

    return {
      locale,
      formTimeInput,
      formPreviewRun1,
      summarySentence,
      tableNextRun,
      drawerNextRun,
      agendaTime,
      skipDialogText,
      toastText,
    };
  } finally {
    await context.close();
  }
}

async function main() {
  console.log("=================================================");
  console.log("🌐 PM Schedule Builder Locale Format Verification");
  console.log(`Plan Title: ${PLAN_TITLE}`);
  console.log("=================================================");

  const token = await apiLogin();
  await apiDeleteAllTestPlans(token);

  const plan = await apiCreateTestPlan(token);
  const planId = plan.id;
  console.log(`Created test plan ${planId}`);

  const browser = await chromium.launch({ headless: true });

  try {
    console.log("\n--- Checking en-US Context ---");
    const enResults = await checkLocale(browser, "en-US", planId);

    // Reset schedule back to 2030-03-08 for fr-FR check
    await apiResetPlanSchedule(token, planId);

    console.log("\n--- Checking fr-FR Context ---");
    const frResults = await checkLocale(browser, "fr-FR", planId);

    console.log("\n=================================================");
    console.log("📊 LOCALE RENDERED TEXT RESULTS");
    console.log("=================================================");
    console.log("[en-US]");
    console.log(`  1. Form time input:        "${enResults.formTimeInput}"`);
    console.log(`     Form preview (Run 1):   "${enResults.formPreviewRun1}"`);
    console.log(`  2. Summary sentence:       "${enResults.summarySentence}"`);
    console.log(`  3. Table Next run cell:    "${enResults.tableNextRun}"`);
    console.log(`  4. Drawer Next run:        "${enResults.drawerNextRun}"`);
    console.log(`  5. Upcoming agenda time:   "${enResults.agendaTime}"`);
    console.log(`  6. Skip next run dialog:   "${enResults.skipDialogText}"`);
    console.log(`  7. Success toast:          "${enResults.toastText}"`);

    console.log("\n[fr-FR]");
    console.log(`  1. Form time input:        "${frResults.formTimeInput}"`);
    console.log(`     Form preview (Run 1):   "${frResults.formPreviewRun1}"`);
    console.log(`  2. Summary sentence:       "${frResults.summarySentence}"`);
    console.log(`  3. Table Next run cell:    "${frResults.tableNextRun}"`);
    console.log(`  4. Drawer Next run:        "${frResults.drawerNextRun}"`);
    console.log(`  5. Upcoming agenda time:   "${frResults.agendaTime}"`);
    console.log(`  6. Skip next run dialog:   "${frResults.skipDialogText}"`);
    console.log(`  7. Success toast:          "${frResults.toastText}"`);
    console.log("=================================================");

    // Assertions
    const enChecksPass =
      enResults.summarySentence.includes("8:00 AM") &&
      enResults.tableNextRun.includes("8:00 AM") &&
      enResults.drawerNextRun.includes("8:00 AM") &&
      enResults.agendaTime.includes("8:00 AM") &&
      enResults.skipDialogText.includes("8:00 AM") &&
      enResults.toastText.includes("8:00 AM");

    const frChecksPass =
      frResults.summarySentence.includes("08:00") &&
      frResults.tableNextRun.includes("08:00") &&
      frResults.drawerNextRun.includes("08:00") &&
      frResults.agendaTime.includes("08:00") &&
      frResults.skipDialogText.includes("08:00") &&
      frResults.toastText.includes("08:00");

    if (enChecksPass && frChecksPass) {
      console.log("🎉 ALL LOCALE FORMAT CHECKS PASSED!");
    } else {
      console.error("❌ Discrepancies detected between locale expectations and rendered text.");
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    console.log("\nCleaning up test plan...");
    await apiDeletePlan(token, planId);
    await apiDeleteAllTestPlans(token);
    console.log("Cleanup complete.");
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
