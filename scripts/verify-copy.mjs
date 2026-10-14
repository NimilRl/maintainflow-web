#!/usr/bin/env node
/**
 * @file verify-copy.mjs
 * @description Automated Playwright copy auditor verifying sentence-case rules
 * per design.md §7 & §12 across all unauthenticated and authenticated pages.
 *
 * Scrapes visible:
 *   - Headings: h1, h2, h3, [role="heading"], [data-slot="dialog-title"]
 *   - Action buttons: button
 *   - Table header cells: th, [role="columnheader"]
 *   - Navigation items & section labels
 *
 * Flags any multi-word string where a subsequent word begins with an uppercase
 * letter, excluding allowed acronyms (WO, SKU, ID, PM, etc.) and proper names
 * (MaintainFlow, user names, months).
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

// Allowed uppercase acronyms
const ALLOWED_ACRONYMS = new Set([
  "WO",
  "SKU",
  "ID",
  "PM",
  "CSV",
  "PDF",
  "API",
  "CMMS",
  "HVAC",
  "UI",
  "URL",
  "QR",
  "SLA",
  "MTTR",
  "MTBF",
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "AED",
  "CHF",
  "II",
  "III",
  "IV",
]);

// Allowed proper nouns and brand names
const ALLOWED_PROPER_NOUNS = new Set([
  "MaintainFlow",
  "Next.js",
  "Alex",
  "Mercer",
  "Alice",
  "Smith",
  "John",
  "Doe",
  "Grainger",
  "Acme",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
  "English",
  "Français",
  "Español",
  "User",
  "Facility",
  "Plant",
]);

/**
 * Checks if a string contains Title Case violations.
 * Returns an array of offending words (if any).
 */
function findTitleCaseViolations(rawText) {
  if (!rawText) return [];
  const text = rawText.trim().replace(/\s+/g, " ");

  // Ignore single-word texts
  const words = text.split(" ");
  if (words.length <= 1) return [];

  // Ignore texts that look like technical errors, JSON, code, or ISO dates
  if (text.includes("{") || text.includes("}") || text.includes("http://") || text.includes("https://")) {
    return [];
  }

  const offenders = [];

  for (let i = 1; i < words.length; i++) {
    const rawWord = words[i];

    // Clean leading/trailing punctuation like ( [ { " ' / : - etc.
    const cleaned = rawWord.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
    if (!cleaned || cleaned.length === 0) continue;

    // Skip pure numbers or currency (e.g. $50, 100%, #1)
    if (/^\$?\d+[\d.,%]*$/.test(cleaned)) continue;

    // Check if word starts with an uppercase letter
    const firstChar = cleaned.charAt(0);
    if (firstChar >= "A" && firstChar <= "Z") {
      // Check if it's an allowed acronym or proper noun
      if (ALLOWED_ACRONYMS.has(cleaned) || ALLOWED_PROPER_NOUNS.has(cleaned)) {
        continue;
      }

      // Check if it's a known hyphenated or slashed word with acronym e.g. "WO-1234"
      if (cleaned.startsWith("WO-") || cleaned.startsWith("PM-") || cleaned.startsWith("SKU-")) {
        continue;
      }

      // If the entire word is all caps and 2-4 chars, treat as likely acronym
      if (/^[A-Z]{2,5}$/.test(cleaned)) {
        continue;
      }

      offenders.push(cleaned);
    }
  }

  return offenders;
}

async function auditPageCopy(page, pageName) {
  return await page.evaluate((name) => {
    const results = [];
    const elements = Array.from(
      document.querySelectorAll(
        "h1, h2, h3, [role='heading'], button, th, [role='columnheader'], [data-slot='dialog-title']"
      )
    );

    for (const el of elements) {
      // Must be visible
      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0" ||
        el.offsetWidth === 0 ||
        el.offsetHeight === 0
      ) {
        continue;
      }

      // Ignore elements inside code, pre, or technical inputs
      if (el.closest("code, pre, [data-slot='nav-icon-tile']")) continue;

      // For buttons with nested elements, get direct text or cleaned innerText
      const text = el.innerText?.trim();
      if (!text || text.length < 2) continue;

      // Exclude strings that have multiline paragraphs or code
      if (text.includes("\n")) {
        const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
        for (const line of lines) {
          results.push({
            page: name,
            tag: el.tagName.toLowerCase(),
            text: line,
          });
        }
      } else {
        results.push({
          page: name,
          tag: el.tagName.toLowerCase(),
          text,
        });
      }
    }
    return results;
  }, pageName);
}

async function main() {
  console.log("=================================================");
  console.log("📝 MaintainFlow Sentence-Case Copy Auditor");
  console.log(`Base URL: ${BASE_URL}`);
  console.log("=================================================\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const collectedTexts = [];

  try {
    // ─── 1. Unauthenticated /login ─────────────────────────────────
    console.log("Auditing /login...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(500);
    const loginItems = await auditPageCopy(page, "/login");
    collectedTexts.push(...loginItems);

    // ─── 2. Authenticate ───────────────────────────────────────────
    console.log("Logging in as admin...");
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/work-orders", { timeout: 30000 });
    await page.waitForLoadState("networkidle");
    console.log("  ✅ Authenticated");

    // ─── 3. Routes to Audit ─────────────────────────────────────────
    const { getNavConfig } = await import("./getNavConfig.mjs");
    const { liveItems } = getNavConfig();

    const DIALOG_TRIGGERS = {
      "/work-orders": 'button:has-text("New work order")',
      "/requests": 'button:has-text("New request")',
      "/plans": 'button:has-text("New plan")',
      "/assets": 'button:has-text("New asset")',
      "/locations": 'button:has-text("New location")',
      "/parts": 'button:has-text("New part")',
      "/vendors": 'button:has-text("New vendor")',
      "/categories": 'button:has-text("New category")',
      "/users": 'button:has-text("Invite person"), button:has-text("Invite teammate")',
    };

    const routes = [
      ...liveItems.map((item) => ({
        path: item.href,
        name: item.label,
        dialogTrigger: DIALOG_TRIGGERS[item.href],
      })),
      { path: `/work-orders/${POPULATED_WO_ID}`, name: "Work Order Detail" },
      { path: "/plans", name: "Plans Custom", customFlow: "plans" },
    ];

    for (const route of routes) {
      console.log(`Auditing ${route.path} (${route.name})...`);
      await page.goto(`${BASE_URL}${route.path}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(600);


      if (route.customFlow === "plans") {
        console.log("Auditing Plans Custom Flow...");
        // 1. Drawer
        const firstRow = page.locator('tbody tr').first();
        if (await firstRow.isVisible()) {
          await firstRow.click();
          await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
          collectedTexts.push(...(await auditPageCopy(page, "Plans - Drawer")));
          // Edit
          const editBtn = page.getByRole("button", { name: /Edit/i });
          if (await editBtn.isVisible()) {
            await editBtn.click();
            await page.waitForTimeout(500);
            collectedTexts.push(...(await auditPageCopy(page, "Plans - Edit Dialog")));
            await page.keyboard.press("Escape");
            await page.waitForTimeout(500);
          }
          // Delete
          const delBtn = page.getByRole("button", { name: /Delete/i }).first();
          if (await delBtn.isVisible()) {
            await delBtn.click();
            await page.waitForTimeout(500);
            collectedTexts.push(...(await auditPageCopy(page, "Plans - Delete Confirm")));
            await page.keyboard.press("Escape");
            await page.waitForTimeout(500);
          }
          await page.keyboard.press("Escape");
          await page.waitForTimeout(500);
        }
        continue;
      }

      // Collect base page copy
      const pageItems = await auditPageCopy(page, route.path);
      collectedTexts.push(...pageItems);

      // Specific /plans modals: new plan, edit plan, delete confirm, details drawer
      if (route.path === "/plans") {
        // 1. New plan dialog
        const newBtn = page.locator('button:has-text("New plan")').first();
        if (await newBtn.isVisible().catch(() => false)) {
          await newBtn.click();
          await page.waitForTimeout(400);
          collectedTexts.push(...(await auditPageCopy(page, "/plans [new plan dialog]")));
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
        }

        // 2. Edit plan dialog
        const editBtn = page.locator('table tbody tr button[aria-label^="Edit "]').first();
        if (await editBtn.isVisible().catch(() => false)) {
          await editBtn.click();
          await page.waitForTimeout(400);
          collectedTexts.push(...(await auditPageCopy(page, "/plans [edit plan dialog]")));
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
        }

        // 3. Delete plan dialog
        const delBtn = page.locator('table tbody tr button[aria-label^="Delete "]').first();
        if (await delBtn.isVisible().catch(() => false)) {
          await delBtn.click();
          await page.waitForTimeout(400);
          collectedTexts.push(...(await auditPageCopy(page, "/plans [delete plan dialog]")));
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
        }

        // 4. Details drawer
        const firstRowCell = page.locator("table tbody tr td").first();
        if (await firstRowCell.isVisible().catch(() => false)) {
          await firstRowCell.click();
          await page.waitForTimeout(500);
          collectedTexts.push(...(await auditPageCopy(page, "/plans [details drawer]")));
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
        }
      } else if (route.dialogTrigger) {
        // Open creation dialog if trigger exists to audit modal copy
        const trigger = page.locator(route.dialogTrigger).first();
        if (await trigger.isVisible().catch(() => false)) {
          await trigger.click();
          await page.waitForTimeout(400);

          // Collect dialog copy
          const dialogItems = await auditPageCopy(page, `${route.path} [dialog]`);
          collectedTexts.push(...dialogItems);

          // Close modal via Escape
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
        }
      }
    }

    // ─── 4. Analyze All Collected Copy ─────────────────────────────
    console.log(`\nAnalyzing ${collectedTexts.length} collected copy items...`);

    const violations = [];
    const seen = new Set();

    for (const item of collectedTexts) {
      const key = `${item.page}::${item.tag}::${item.text}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const offenders = findTitleCaseViolations(item.text);
      if (offenders.length > 0) {
        violations.push({
          ...item,
          offenders,
        });
      }
    }

    await browser.close();

    console.log("=================================================");
    if (violations.length === 0) {
      console.log("🎉 ALL COPY CHECKS PASSED! Zero sentence-case violations found.");
      console.log("=================================================");
      process.exit(0);
    } else {
      console.error(`❌ FOUND ${violations.length} SENTENCE-CASE VIOLATIONS:\n`);
      for (const v of violations) {
        console.error(
          `  • [${v.page}] <${v.tag}> "${v.text}"\n    Offending word(s): ${v.offenders.join(", ")}\n`
        );
      }
      console.error("=================================================");
      process.exit(1);
    }
  } catch (err) {
    console.error("verify-copy error:", err);
    await browser.close();
    process.exit(1);
  }
}

main();
