#!/usr/bin/env node
/**
 * @file verify-computed.mjs
 * @description Asserts that effective computed background and border colors match
 * expected design tokens in globals.css (design.md §2, §3, §4).
 * Runs Playwright in both light and dark themes with the mouse parked away from interactive elements.
 *
 * Checks:
 * 1. Base elements on /work-orders in light and dark:
 *    - html/body          -> --background
 *    - main               -> --background
 *    - top bar            -> --background
 *    - sidebar container  -> --sidebar
 *    - table container    -> --card
 *    - table header row   -> --muted
 *    - primary button     -> --primary
 *    - one status dot     -> status color token (--info, --progress, etc.)
 *
 * 2. Section styling across 4 core sections in BOTH themes:
 *    - /work-orders (work):
 *        sidebar active row background = --section-work-tint (blended over --sidebar)
 *        active tile background        = --section-work-solid
 *        main top border color         = --section-work-solid
 *    - /assets (equipment):
 *        sidebar active row background = --section-equipment-tint (blended over --sidebar)
 *        active tile background        = --section-equipment-solid
 *        main top border color         = --section-equipment-solid
 *    - /parts (supply):
 *        sidebar active row background = --section-supply-tint (blended over --sidebar)
 *        active tile background        = --section-supply-solid
 *        main top border color         = --section-supply-solid
 *    - /reporting (insights):
 *        sidebar active row background = --section-insights-tint (blended over --sidebar)
 *        active tile background        = --section-insights-solid
 *        main top border color         = --section-insights-solid
 *
 * Exit non-zero on any FAIL.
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

function parseRgb(colorStr) {
  if (!colorStr) return null;
  const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return {
    r: parseInt(m[1], 10),
    g: parseInt(m[2], 10),
    b: parseInt(m[3], 10),
    a: m[4] !== undefined ? parseFloat(m[4]) : 1,
  };
}

function colorsMatch(actual, expected) {
  const a = parseRgb(actual);
  const e = parseRgb(expected);
  if (!a || !e) return false;
  return (
    Math.abs(a.r - e.r) <= 1 &&
    Math.abs(a.g - e.g) <= 1 &&
    Math.abs(a.b - e.b) <= 1
  );
}

const SECTION_PAGES = [
  { route: "/work-orders", section: "work", name: "Work Orders" },
  { route: "/plans", section: "work", name: "Planned Maintenance" },
  { route: "/assets", section: "equipment", name: "Assets" },
  { route: "/parts", section: "supply", name: "Parts" },
  { route: "/reporting", section: "insights", name: "Reporting" },
];

async function runBaseVerification(page, theme) {
  console.log(`\n${"─".repeat(84)}`);
  console.log(`  Base Computed Background Verification: /work-orders (${theme.toUpperCase()})`);
  console.log(`${"─".repeat(84)}`);

  // Switch theme via class on <html>
  await page.evaluate((t) => {
    if (t === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, theme);

  // Park mouse away from any interactive element
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);

  const checks = await page.evaluate(() => {
    function parseRgba(colorStr) {
      if (!colorStr) return null;
      const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return {
        r: parseInt(m[1], 10),
        g: parseInt(m[2], 10),
        b: parseInt(m[3], 10),
        a: m[4] !== undefined ? parseFloat(m[4]) : 1,
      };
    }

    function composite(fg, bg) {
      const alpha = fg.a;
      return {
        r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
        g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
        b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
        a: 1 - (1 - alpha) * (1 - bg.a),
      };
    }

    function getEffectiveBackground(el) {
      if (!el) return null;
      let curr = el;
      const layers = [];
      while (curr && curr.nodeType === Node.ELEMENT_NODE) {
        const cs = window.getComputedStyle(curr);
        const bg = parseRgba(cs.backgroundColor);
        const opacity = parseFloat(cs.opacity) || 1;
        if (bg && bg.a > 0) {
          layers.unshift({
            r: bg.r,
            g: bg.g,
            b: bg.b,
            a: bg.a * opacity,
          });
          if (bg.a * opacity >= 0.999) {
            break;
          }
        }
        if (curr === document.documentElement) break;
        curr = curr.parentElement;
      }

      if (layers.length === 0) {
        return "transparent";
      }

      let result = layers[0];
      for (let i = 1; i < layers.length; i++) {
        result = composite(layers[i], result);
      }
      return `rgb(${result.r}, ${result.g}, ${result.b})`;
    }

    function getExpectedColor(varName) {
      const probe = document.createElement("div");
      probe.style.position = "fixed";
      probe.style.top = "-9999px";
      probe.style.left = "-9999px";
      probe.style.width = "1px";
      probe.style.height = "1px";
      probe.style.backgroundColor = `var(${varName})`;
      document.body.appendChild(probe);
      const color = window.getComputedStyle(probe).backgroundColor;
      probe.remove();
      const parsed = parseRgba(color);
      return parsed ? `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})` : color;
    }

    // 1. html/body
    const bodyEl = document.body;
    const bodyActual = getEffectiveBackground(bodyEl);
    const bodyExpected = getExpectedColor("--background");

    // 2. main
    const mainEl = document.querySelector("main") || document.querySelector('[role="main"]');
    const mainActual = getEffectiveBackground(mainEl);
    const mainExpected = getExpectedColor("--background");

    // 3. top bar
    const topbarEl = document.querySelector("header");
    const topbarActual = getEffectiveBackground(topbarEl);
    const topbarExpected = getExpectedColor("--background");

    // 4. sidebar container
    const sidebarEl = document.querySelector("aside");
    const sidebarActual = getEffectiveBackground(sidebarEl);
    const sidebarExpected = getExpectedColor("--sidebar");

    // 5. table container (card)
    const tableContainerEl =
      document.querySelector('[data-slot="table-container"]')?.closest(".bg-card") ||
      document.querySelector('[data-slot="table-container"]')?.parentElement ||
      document.querySelector(".bg-card");
    const tableContainerActual = getEffectiveBackground(tableContainerEl);
    const tableContainerExpected = getExpectedColor("--card");

    // 6. table header row
    const theadEl = document.querySelector("thead tr") || document.querySelector("thead");
    const theadActual = getEffectiveBackground(theadEl);
    const theadExpected = getExpectedColor("--muted");

    // 7. primary button
    const btnEl =
      Array.from(document.querySelectorAll("button")).find((b) =>
        /new work order/i.test(b.textContent || "")
      ) || document.querySelector('button[data-variant="default"]');
    const btnActual = getEffectiveBackground(btnEl);
    const btnExpected = getExpectedColor("--primary");

    // 8. one status dot
    const statusDotEl =
      document.querySelector('table tbody tr [style*="background-color"]') ||
      document.querySelector('table [style*="background-color"]');

    let dotActual = null;
    let dotExpected = null;
    let dotToken = "--info";

    if (statusDotEl) {
      dotActual = getEffectiveBackground(statusDotEl);
      const rawStyle = (statusDotEl.getAttribute("style") || "") + " " + (statusDotEl.style.backgroundColor || "");
      if (rawStyle.includes("--progress")) dotToken = "--progress";
      else if (rawStyle.includes("--warning")) dotToken = "--warning";
      else if (rawStyle.includes("--success")) dotToken = "--success";
      else if (rawStyle.includes("--neutral-status")) dotToken = "--neutral-status";
      else if (rawStyle.includes("--info")) dotToken = "--info";
      dotExpected = getExpectedColor(dotToken);
    }

    return [
      { element: "html/body", token: "--background", actual: bodyActual, expected: bodyExpected },
      { element: "main", token: "--background", actual: mainActual, expected: mainExpected },
      { element: "top bar", token: "--background", actual: topbarActual, expected: topbarExpected },
      { element: "sidebar container", token: "--sidebar", actual: sidebarActual, expected: sidebarExpected },
      { element: "table container (card)", token: "--card", actual: tableContainerActual, expected: tableContainerExpected },
      { element: "table header row", token: "--muted", actual: theadActual, expected: theadExpected },
      { element: "primary button", token: "--primary", actual: btnActual, expected: btnExpected },
      { element: "one status dot", token: dotToken, actual: dotActual, expected: dotExpected },
    ];
  });

  const results = [];
  const elW = 26;
  const tokW = 16;
  const expW = 18;
  const actW = 18;

  console.log(
    `  ${"Element".padEnd(elW)} ${"Token".padEnd(tokW)} ${"EXPECTED".padEnd(expW)} ${"ACTUAL".padEnd(actW)} Result`
  );
  console.log(
    `  ${"─".repeat(elW)} ${"─".repeat(tokW)} ${"─".repeat(expW)} ${"─".repeat(actW)} ──────`
  );

  let allPass = true;
  for (const check of checks) {
    const pass = check.actual && check.expected && colorsMatch(check.actual, check.expected);
    if (!pass) allPass = false;
    const resIcon = pass ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
    console.log(
      `  ${check.element.padEnd(elW)} ${check.token.padEnd(tokW)} ${(check.expected || "N/A").padEnd(expW)} ${(check.actual || "N/A").padEnd(actW)} ${resIcon}`
    );
    results.push({ ...check, pass });
  }

  return { allPass, results };
}

async function runSectionVerification(page, theme, route, section) {
  console.log(`\n${"─".repeat(84)}`);
  console.log(`  Section Checks [${section.toUpperCase()}]: ${route} (${theme.toUpperCase()})`);
  console.log(`${"─".repeat(84)}`);

  // Navigate to route if not already on it
  const curPath = await page.evaluate(() => window.location.pathname);
  if (!curPath.includes(route)) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(1000);
  }

  // Set theme
  await page.evaluate((t) => {
    if (t === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, theme);

  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);

  const checks = await page.evaluate((sec) => {
    function parseRgba(colorStr) {
      if (!colorStr) return null;
      const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return {
        r: parseInt(m[1], 10),
        g: parseInt(m[2], 10),
        b: parseInt(m[3], 10),
        a: m[4] !== undefined ? parseFloat(m[4]) : 1,
      };
    }

    function composite(fg, bg) {
      const alpha = fg.a;
      return {
        r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
        g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
        b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
        a: 1 - (1 - alpha) * (1 - bg.a),
      };
    }

    function getEffectiveBackground(el) {
      if (!el) return null;
      let curr = el;
      const layers = [];
      while (curr && curr.nodeType === Node.ELEMENT_NODE) {
        const cs = window.getComputedStyle(curr);
        const bg = parseRgba(cs.backgroundColor);
        const opacity = parseFloat(cs.opacity) || 1;
        if (bg && bg.a > 0) {
          layers.unshift({
            r: bg.r,
            g: bg.g,
            b: bg.b,
            a: bg.a * opacity,
          });
          if (bg.a * opacity >= 0.999) {
            break;
          }
        }
        if (curr === document.documentElement) break;
        curr = curr.parentElement;
      }

      if (layers.length === 0) {
        return "transparent";
      }

      let result = layers[0];
      for (let i = 1; i < layers.length; i++) {
        result = composite(layers[i], result);
      }
      return `rgb(${result.r}, ${result.g}, ${result.b})`;
    }

    function getExpectedColor(varName) {
      const probe = document.createElement("div");
      probe.style.position = "fixed";
      probe.style.top = "-9999px";
      probe.style.left = "-9999px";
      probe.style.width = "1px";
      probe.style.height = "1px";
      probe.style.backgroundColor = `var(${varName})`;
      document.body.appendChild(probe);
      const color = window.getComputedStyle(probe).backgroundColor;
      probe.remove();
      const parsed = parseRgba(color);
      return parsed ? `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})` : color;
    }

    function getExpectedBlendedColor(fgVarName, bgVarName = "--sidebar") {
      const parentProbe = document.createElement("div");
      parentProbe.style.position = "fixed";
      parentProbe.style.top = "-9999px";
      parentProbe.style.left = "-9999px";
      parentProbe.style.width = "10px";
      parentProbe.style.height = "10px";
      parentProbe.style.backgroundColor = `var(${bgVarName})`;

      const childProbe = document.createElement("div");
      childProbe.style.width = "100%";
      childProbe.style.height = "100%";
      childProbe.style.backgroundColor = `var(${fgVarName})`;

      parentProbe.appendChild(childProbe);
      document.body.appendChild(parentProbe);

      const blended = getEffectiveBackground(childProbe);
      parentProbe.remove();
      return blended;
    }

    // 1. Sidebar active row background
    const activeRowEl =
      document.querySelector(`aside a[data-active="true"]`) ||
      document.querySelector(`aside a[href="${window.location.pathname}"]`);
    const rowActual = getEffectiveBackground(activeRowEl);
    const rowExpected = getExpectedBlendedColor(`--section-${sec}-tint`, "--sidebar");

    // 2. Active tile background
    const activeTileEl = activeRowEl?.querySelector('[data-slot="nav-icon-tile"]');
    const tileActual = getEffectiveBackground(activeTileEl);
    const tileExpected = getExpectedColor(`--section-${sec}-solid`);

    // 3. Main top border color
    const mainEl = document.querySelector("main") || document.querySelector('[role="main"]');
    const mainCs = mainEl ? window.getComputedStyle(mainEl) : null;
    const borderRaw = mainCs ? mainCs.borderTopColor : null;
    const borderParsed = parseRgba(borderRaw);
    const borderActual = borderParsed ? `rgb(${borderParsed.r}, ${borderParsed.g}, ${borderParsed.b})` : borderRaw;
    const borderExpected = getExpectedColor(`--section-${sec}-solid`);

    return [
      {
        element: `sidebar active row (${sec})`,
        token: `--section-${sec}-tint`,
        actual: rowActual,
        expected: rowExpected,
      },
      {
        element: `active tile (${sec})`,
        token: `--section-${sec}-solid`,
        actual: tileActual,
        expected: tileExpected,
      },
      {
        element: `main top border (${sec})`,
        token: `--section-${sec}-solid`,
        actual: borderActual,
        expected: borderExpected,
      },
    ];
  }, section);

  const results = [];
  const elW = 28;
  const tokW = 26;
  const expW = 18;
  const actW = 18;

  console.log(
    `  ${"Element".padEnd(elW)} ${"Token".padEnd(tokW)} ${"EXPECTED".padEnd(expW)} ${"ACTUAL".padEnd(actW)} Result`
  );
  console.log(
    `  ${"─".repeat(elW)} ${"─".repeat(tokW)} ${"─".repeat(expW)} ${"─".repeat(actW)} ──────`
  );

  let allPass = true;
  for (const check of checks) {
    const pass = check.actual && check.expected && colorsMatch(check.actual, check.expected);
    if (!pass) allPass = false;
    const resIcon = pass ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
    console.log(
      `  ${check.element.padEnd(elW)} ${check.token.padEnd(tokW)} ${(check.expected || "N/A").padEnd(expW)} ${(check.actual || "N/A").padEnd(actW)} ${resIcon}`
    );
    results.push({ ...check, pass });
  }

  return { allPass, results };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  page.on("console", (msg) => console.log("BROWSER:", msg.text()));
  page.on("pageerror", (err) => console.log("PAGE_ERR:", err.message));

  console.log("Navigating to /login...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');

  try {
    await page.waitForFunction(() => window.location.pathname.includes("/work-orders"), null, { timeout: 30000 });
  } catch (e) {
    console.error("Login failed! Current URL:", page.url());
    await page.screenshot({ path: path.join(__dirname, "../tests/screenshots/debug-login.png") });
    throw e;
  }
  await page.waitForTimeout(1000);

  const screenshotsDir = path.join(__dirname, "../tests/screenshots");
  fs.mkdirSync(screenshotsDir, { recursive: true });

  let allTestsPassed = true;

  // 1. Base Element Checks on /work-orders in Light and Dark
  const lightBaseRes = await runBaseVerification(page, "light");
  await page.screenshot({ path: path.join(screenshotsDir, "theme-light-work-orders.png") });
  if (!lightBaseRes.allPass) allTestsPassed = false;

  const darkBaseRes = await runBaseVerification(page, "dark");
  await page.screenshot({ path: path.join(screenshotsDir, "theme-dark-work-orders.png") });
  if (!darkBaseRes.allPass) allTestsPassed = false;

  // 2. Section Checks on all 4 core pages in BOTH light and dark themes
  for (const { route, section } of SECTION_PAGES) {
    const lightSectionRes = await runSectionVerification(page, "light", route, section);
    if (!lightSectionRes.allPass) allTestsPassed = false;

    const darkSectionRes = await runSectionVerification(page, "dark", route, section);
    if (!darkSectionRes.allPass) allTestsPassed = false;
  }

  // Capture /assets screenshots for both themes as required
  await page.goto(`${BASE_URL}/assets`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotsDir, "theme-dark-assets.png") });

  await page.evaluate(() => document.documentElement.classList.remove("dark"));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotsDir, "theme-light-assets.png") });

  await browser.close();

  console.log(`\n${"─".repeat(84)}`);
  if (allTestsPassed) {
    console.log("  \x1b[32mOVERALL: ALL BASE AND SECTION COMPUTED CHECKS PASSED\x1b[0m");
    process.exit(0);
  } else {
    console.log("  \x1b[31mOVERALL: SOME COMPUTED CHECKS FAILED\x1b[0m");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("verify-computed error:", err);
  process.exit(1);
});
