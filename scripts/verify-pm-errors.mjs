#!/usr/bin/env node
/**
 * @file verify-pm-errors.mjs
 * @description Verifies run-now and skip-next switch on stable PM error codes (card HYGIENE-1 part B).
 * Responses are forced through route interception, so the backend never changes state.
 *  E1 run-now 409 PM_PLAN_PAUSED          -> "Plan is paused"
 *  E2 run-now 409 PM_RUN_NOW_TOO_SOON     -> "just run" message
 *  E3 skip-next 409 PM_NO_NEXT_RUN        -> "no upcoming run to skip" message
 *  E4 run-now 409 WITHOUT a code (old text) -> fallback still shows "Plan is paused"
 *  E5 Cleanup by exact id, real plans (title + nextRunAt) unchanged
 * Test data prefix: pw-pm-fe-err. Ends with SUMMARY: N PASS, M FAIL.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

let pw = "";
let email = "admin@demo.com";
for (const line of fs.readFileSync(path.join(__dirname, "../.env.local"), "utf-8").split("\n")) {
  const t = line.trim();
  if (t.startsWith("DEMO_PASSWORD=")) pw = t.replace("DEMO_PASSWORD=", "").trim();
  if (t.startsWith("DEMO_EMAIL=")) email = t.replace("DEMO_EMAIL=", "").trim();
}
if (!pw) {
  console.error("ERROR: DEMO_PASSWORD not found in .env.local.");
  process.exit(1);
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const API = "https://eliteserver.tail46b86c.ts.net:8443/api/v1";
const PREFIX = `pw-pm-fe-err-${Date.now()}`;

async function api(token, method, p, body) {
  const r = await fetch(`${API}${p}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  return { status: r.status, data: d.data ?? d };
}

const results = [];
function record(id, name, pass, raw) {
  console.log(`  RAW ${id}: ${raw}`);
  const line = `${pass ? "PASS" : "FAIL"} [${id} ${name}]`;
  console.log(line);
  results.push(pass);
}

const body409 = (code, message) =>
  JSON.stringify({ error: { ...(code ? { code } : {}), message }, request_id: "pw-intercept" });

async function main() {
  const login = await api(null, "POST", "/auth/login", { email, password: pw });
  const token = login.data.accessToken;
  const realBefore = ((await api(token, "GET", "/preventive-maintenance")).data || [])
    .filter((p) => !String(p.title).startsWith("pw-pm-fe-"))
    .map((p) => `${p.title}|${p.nextRunAt}`);

  const planIds = [];
  const mkPlan = async (suffix) => {
    const res = await api(token, "POST", "/preventive-maintenance", {
      title: `${PREFIX}-${suffix}`,
      schedule: { unit: "day", interval: 1, startAt: "2030-01-01T13:00:00.000Z", timezone: "America/Detroit" },
    });
    planIds.push(res.data.id);
    return res.data;
  };

  const browser = await chromium.launch({ headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  const lastToast = async () => {
    const t = page.locator("[data-sonner-toast]").last();
    await t.waitFor({ timeout: 8000 });
    return (await t.innerText()).replace(/\s+/g, " ").trim();
  };

  const openPlans = async (title) => {
    await page.goto(`${BASE_URL}/plans`);
    await page.waitForSelector("table", { timeout: 15000 });
    const row = page.locator("tr", { hasText: title });
    await row.waitFor({ timeout: 10000 });
    return row;
  };

  // Intercepts one endpoint with a 409, runs run-now from the row menu, returns the toast text.
  const runNowWith = async (suffix, code, message) => {
    const plan = await mkPlan(suffix);
    const row = await openPlans(plan.title);
    const handler = (route) =>
      route.fulfill({ status: 409, contentType: "application/json", body: body409(code, message) });
    await page.route("**/preventive-maintenance/*/run-now*", handler);
    await row.locator('button[aria-label^="Actions for "]').click();
    await page.locator('[role="menuitem"]:has-text("Run now")').click();
    const dialog = page.locator('[role="dialog"]:has-text("Run now")');
    await dialog.waitFor({ timeout: 5000 });
    await dialog.locator('button:has-text("Run now")').click();
    const text = await lastToast();
    await page.unroute("**/preventive-maintenance/*/run-now*", handler);
    return text;
  };

  try {
    await page.goto(`${BASE_URL}/login`);
    await page.locator('input[type="email"], input#email').fill(email);
    await page.locator('input[type="password"], input#password').fill(pw);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 15000 });

    const e1 = await runNowWith("e1", "PM_PLAN_PAUSED", "Plan is not active");
    record("E1", "run-now PM_PLAN_PAUSED shows paused message", e1.includes("Plan is paused"), `toast="${e1}"`);

    const e2 = await runNowWith("e2", "PM_RUN_NOW_TOO_SOON", "Opaque text that matches nothing");
    record("E2", "run-now PM_RUN_NOW_TOO_SOON shows duplicate-click message", e2.includes("This plan was just run"), `toast="${e2}"`);

    // E3: skip-next via the plan drawer
    const p3 = await mkPlan("e3");
    const row3 = await openPlans(p3.title);
    const skipHandler = (route) =>
      route.fulfill({ status: 409, contentType: "application/json", body: body409("PM_NO_NEXT_RUN", "Opaque text that matches nothing") });
    await page.route("**/preventive-maintenance/*/skip-next*", skipHandler);
    await row3.locator("td").nth(1).click();
    const drawer = page.locator('[role="dialog"]').first();
    await drawer.waitFor({ state: "visible", timeout: 8000 });
    const skipBtn = drawer.locator('button:has-text("Skip next run"):not([disabled])');
    await skipBtn.waitFor({ state: "visible", timeout: 8000 });
    await skipBtn.click();
    const skipDialog = page.getByRole("dialog", { name: "Skip next run" });
    await skipDialog.waitFor({ state: "visible", timeout: 5000 });
    await skipDialog.locator('button:has-text("Skip run"):not([disabled])').click();
    const e3 = await lastToast();
    await page.unroute("**/preventive-maintenance/*/skip-next*", skipHandler);
    record("E3", "skip-next PM_NO_NEXT_RUN shows calm message", e3.includes("no upcoming run to skip"), `toast="${e3}"`);

    // E4: no error.code, only the old message text -> fallback
    const e4 = await runNowWith("e4", undefined, "Plan is inactive");
    record("E4", "no code: text fallback still shows paused message", e4.includes("Plan is paused"), `toast="${e4}"`);
  } catch (err) {
    record("ERR", "script error", false, String(err.message).split("\n")[0]);
  } finally {
    await browser.close();
    const del = [];
    for (const id of planIds) del.push(`${id}:${(await api(token, "DELETE", `/preventive-maintenance/${id}`)).status}`);
    const after = (await api(token, "GET", "/preventive-maintenance")).data || [];
    const leftovers = after.filter((p) => String(p.title).startsWith(PREFIX)).length;
    const realAfter = after.filter((p) => !String(p.title).startsWith("pw-pm-fe-")).map((p) => `${p.title}|${p.nextRunAt}`);
    const same = JSON.stringify(realBefore) === JSON.stringify(realAfter);
    record("E5", "cleanup by exact id, 0 leftovers, real plans unchanged", leftovers === 0 && same,
      `deleted=[${del.join(", ")}] leftovers=${leftovers} realPlans=${realBefore.length} unchanged=${same}`);
    const pass = results.filter(Boolean).length;
    console.log(`SUMMARY: ${pass} PASS, ${results.length - pass} FAIL`);
    process.exit(results.length - pass ? 1 : 0);
  }
}
main();
