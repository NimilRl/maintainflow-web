/**
 * @file env.mjs
 * @description Shared constants, credentials (read from .env.local, never printed) and the
 * result recorder for scripts/verify-today.mjs.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let password = "";
let email = "admin@demo.com";
try {
  const envContent = fs.readFileSync(path.join(__dirname, "../../.env.local"), "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DEMO_PASSWORD=")) password = trimmed.replace("DEMO_PASSWORD=", "").trim();
    if (trimmed.startsWith("DEMO_EMAIL=")) email = trimmed.replace("DEMO_EMAIL=", "").trim();
  }
} catch (e) {
  console.error("Could not read .env.local:", e.message);
}
if (!password) {
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

export const CREDS = { email, password };
export const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
export const API_BASE = "https://eliteserver.tail46b86c.ts.net:8443/api/v1";
export const PREFIX = "pw-pm-fe-today";
export const OPEN = ["open", "in_progress", "on_hold"];
// Screenshots go to scratch (tests/screenshots is tracked in git; never commit these).
export const SHOT_DIR = process.env.TODAY_SHOT_DIR || path.join(process.env.HOME || ".", "Desktop/_scratch_today");

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const results = [];

/** Records a check: prints the raw values first, then PASS/FAIL. */
export function record(id, name, pass, raw) {
  console.log(`  RAW ${id}: ${raw}`);
  const line = `${pass ? "PASS" : "FAIL"} [${id} ${name}]`;
  console.log(`  ${line}`);
  results.push({ id, pass, line });
}

export function summary() {
  console.log("\n================ RESULTS ================");
  for (const r of results) console.log(r.line);
  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log(`SUMMARY: ${passed} PASS, ${failed} FAIL`);
  return failed;
}
