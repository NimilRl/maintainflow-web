#!/usr/bin/env node
/**
 * @file verify-contrast.mjs
 * @description Parses :root and .dark token values from globals.css and asserts
 * every contrast gate defined in design.md §8.
 * Prints a pass/fail table for both themes.
 * Exit code 1 if any gate fails.
 *
 * Usage: node scripts/verify-contrast.mjs
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cssPath = join(__dirname, "../src/app/globals.css");
const css = readFileSync(cssPath, "utf8");

// ── Hex → sRGB ─────────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const clean = hex.replace(/^#/, "");
  if (clean.length === 3) {
    return clean.split("").map((c) => parseInt(c + c, 16));
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function luminance([r, g, b]) {
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(hex1, hex2) {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return null;
  const l1 = luminance(rgb1);
  const l2 = luminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ── Parse tokens from a CSS block ──────────────────────────────────────────
function parseTokenBlock(block) {
  const map = {};
  const re = /--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

// Extract :root block
const rootMatch = css.match(/:root\s*\{([^}]+)\}/s);
const darkMatch = css.match(/\.dark\s*\{([^}]+)\}/s);

if (!rootMatch || !darkMatch) {
  console.error("ERROR: Could not find :root or .dark blocks in globals.css");
  process.exit(1);
}

const light = parseTokenBlock(rootMatch[1]);
const dark = parseTokenBlock(darkMatch[1]);

// ── Gate definitions ────────────────────────────────────────────────────────
// [label, fg token, bg token, min ratio]
const GATES = [
  // design.md §8: foreground and muted-foreground on background, card, muted
  ["foreground on background", "foreground", "background", 4.5],
  ["foreground on card", "foreground", "card", 4.5],
  ["foreground on muted", "foreground", "muted", 4.5],
  ["muted-foreground on background", "muted-foreground", "background", 4.5],
  ["muted-foreground on card", "muted-foreground", "card", 4.5],
  ["muted-foreground on muted", "muted-foreground", "muted", 4.5],

  // primary-foreground on primary; destructive-foreground on destructive
  ["primary-foreground on primary", "primary-foreground", "primary", 4.5],
  ["destructive-foreground on destructive", "destructive-foreground", "destructive", 4.5],

  // status colors on card
  ["success on card", "success", "card", 4.5],
  ["warning on card", "warning", "card", 4.5],
  ["danger on card", "danger", "card", 4.5],
  ["info on card", "info", "card", 4.5],
  ["progress on card", "progress", "card", 4.5],

  // sidebar-foreground on sidebar
  ["sidebar-foreground on sidebar", "sidebar-foreground", "sidebar", 4.5],

  // input border on card >= 3.0
  ["input on card", "input", "card", 3.0],
  // ring on background >= 3.0
  ["ring on background", "ring", "background", 3.0],

  // card border on card >= 1.4 (decorative)
  ["border on card (decorative)", "border", "card", 1.4],

  // Section: fg on sidebar and on its tint; section-on on solid >= 4.5
  ["section-work-fg on sidebar", "section-work-fg", "sidebar", 4.5],
  ["section-work-on on section-work-solid", "section-work-on", "section-work-solid", 4.5],
  ["section-equipment-fg on sidebar", "section-equipment-fg", "sidebar", 4.5],
  ["section-equipment-on on section-equipment-solid", "section-equipment-on", "section-equipment-solid", 4.5],
  ["section-supply-fg on sidebar", "section-supply-fg", "sidebar", 4.5],
  ["section-supply-on on section-supply-solid", "section-supply-on", "section-supply-solid", 4.5],
  ["section-insights-fg on sidebar", "section-insights-fg", "sidebar", 4.5],
  ["section-insights-on on section-insights-solid", "section-insights-on", "section-insights-solid", 4.5],
  ["section-admin-fg on sidebar", "section-admin-fg", "sidebar", 4.5],
  ["section-admin-on on section-admin-solid", "section-admin-on", "section-admin-solid", 4.5],

  // Soon items: chip text on background >= 4.5, label on sidebar >= 4.5
  ["soon chip text on chip background", "muted-foreground", "muted", 4.5],
  ["soon-item label on sidebar", "muted-foreground", "sidebar", 4.5],
];

// ── Run checks ──────────────────────────────────────────────────────────────
function runGates(tokens) {
  let passed = 0;
  let failed = 0;
  const rows = [];

  for (const [label, fg, bg, min] of GATES) {
    const fgHex = tokens[fg];
    const bgHex = tokens[bg];

    if (!fgHex || !bgHex) {
      rows.push({ label, ratio: "N/A", min, pass: false, note: `missing token: ${!fgHex ? fg : bg}` });
      failed++;
      continue;
    }

    const ratio = contrast(fgHex, bgHex);
    if (ratio === null) {
      rows.push({ label, ratio: "ERR", min, pass: false, note: "parse error" });
      failed++;
      continue;
    }

    const pass = ratio >= min;
    rows.push({ label, ratio: ratio.toFixed(2), min, pass, note: pass ? "" : `FAIL (${ratio.toFixed(2)} < ${min})` });
    if (pass) passed++; else failed++;
  }

  return { rows, passed, failed };
}

function printTable(rows, theme) {
  const PASS = "\x1b[32m✓\x1b[0m";
  const FAIL = "\x1b[31m✗\x1b[0m";
  console.log(`\n${"─".repeat(80)}`);
  console.log(`  Theme: ${theme.toUpperCase()}`);
  console.log(`${"─".repeat(80)}`);
  const w = 52;
  console.log(`  ${"Gate".padEnd(w)} ${"Ratio".padStart(6)}  ${"Min".padStart(4)}  Result`);
  console.log(`  ${"─".repeat(w)} ${"─".repeat(6)}  ${"─".repeat(4)}  ${"─".repeat(6)}`);
  for (const r of rows) {
    const icon = r.pass ? PASS : FAIL;
    console.log(
      `  ${r.label.padEnd(w)} ${String(r.ratio).padStart(6)}  ${String(r.min).padStart(4)}  ${icon}${r.note ? "  " + r.note : ""}`
    );
  }
}

const lightResult = runGates(light);
const darkResult = runGates(dark);

printTable(lightResult.rows, "light");
printTable(darkResult.rows, "dark");

const totalPassed = lightResult.passed + darkResult.passed;
const totalFailed = lightResult.failed + darkResult.failed;
const total = totalPassed + totalFailed;

console.log(`\n${"─".repeat(80)}`);
console.log(`  Result: ${totalPassed}/${total} gates passed`);
if (totalFailed > 0) {
  console.log(`\x1b[31m  FAIL: ${totalFailed} gate(s) did not meet the required contrast ratio.\x1b[0m`);
  process.exit(1);
} else {
  console.log(`\x1b[32m  PASS: All gates meet or exceed the required contrast ratios.\x1b[0m`);
  process.exit(0);
}
