#!/usr/bin/env node
/**
 * @file verify-today.mjs
 * @description Playwright E2E verification for the Today home page (CARD TODAY-1), T1-T12.
 * Test data: 3 work orders + 1 plan titled pw-pm-fe-today-*; the work orders are assigned to a
 * TEST technician account ("PW ..."), never a real person. All rows are
 * deleted by exact id at the start (leftovers) and in finally. Work requests are never
 * created (the API cannot delete them); request states use route interception.
 * Run: node scripts/verify-today.mjs   (dev server on TEST_BASE_URL, default localhost:3000)
 * Ends with exactly: SUMMARY: N PASS, M FAIL
 */
import { chromium } from "playwright";
import { PREFIX, record, summary } from "./today/env.mjs";
import {
  apiGet, apiLogin, createPlan, findTestTechnician, createWo, deletePlan, deleteWo, leftovers, realPlansSnapshot, shiftDate, siteDateStr, siteInstant,
} from "./today/api.mjs";
import { loginViaUI } from "./today/ui.mjs";
import { checkT1, checkT2, checkT3, checkT8 } from "./today/checks-data.mjs";
import { checkT4, checkT5 } from "./today/checks-roles.mjs";
import { checkT6, checkT7, checkT9, checkT13, checkT14 } from "./today/checks-states.mjs";
import { checkT10, checkT11 } from "./today/checks-links.mjs";

const STAMP = Date.now();

async function deleteLeftovers(tag) {
  const { wos, plans } = await leftovers();
  for (const w of wos) console.log(`[cleanup:${tag}] DELETE /work-orders/${w.id} (${w.title}) -> ${(await deleteWo(w.id)).status}`);
  for (const p of plans) console.log(`[cleanup:${tag}] DELETE /preventive-maintenance/${p.id} (${p.title}) -> ${(await deletePlan(p.id)).status}`);
  return { wos: wos.length, plans: plans.length };
}

async function main() {
  console.log("=== verify-today (CARD TODAY-1) ===");
  const { userId } = await apiLogin();
  const site = (await apiGet("/sites")).j.data[0];
  const zone = site.timezone;
  console.log(`site=${site.id} "${site.name}" zone=${zone} userId=${userId}`);
  await deleteLeftovers("start");
  const plansBefore = await realPlansSnapshot();

  const tech = await findTestTechnician();
  console.log(`test technician for T4: ${tech ? `${tech.id} "${tech.firstName} ${tech.lastName}"` : "none"}`);
  const today = siteDateStr(Date.now(), zone);
  const ctx = { zone, siteName: site.name, userId, techId: tech?.id ?? null, wo: {}, plan: null, originalRole: "admin" };
  const created = { wos: [], plans: [] };
  const browser = await chromium.launch({ headless: true });

  try {
    ctx.wo.overdue = await createWo(`${PREFIX}-overdue-${STAMP}`, siteInstant(shiftDate(today, -1), "10:00", zone), tech?.id);
    ctx.wo.today = await createWo(`${PREFIX}-due-today-${STAMP}`, siteInstant(today, "23:30", zone), tech?.id);
    ctx.wo.future = await createWo(`${PREFIX}-future-${STAMP}`, siteInstant(shiftDate(today, 3), "10:00", zone), tech?.id);
    created.wos.push(ctx.wo.overdue.id, ctx.wo.today.id, ctx.wo.future.id);
    ctx.plan = await createPlan(`${PREFIX}-plan-${STAMP}`, siteInstant(shiftDate(today, 2), "09:00", zone), zone);
    created.plans.push(ctx.plan.id);
    for (const [k, w] of Object.entries(ctx.wo)) console.log(`created WO ${k}: ${w.id} ${w.woNumber} due=${w.dueDate}`);
    console.log(`created plan: ${ctx.plan.id} nextRunAt=${ctx.plan.nextRunAt}`);

    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await loginViaUI(page);
    ctx.originalRole = await page.evaluate(() => JSON.parse(localStorage.getItem("maintainflow_user") || "{}").role ?? null);

    const steps = [
      ["T1", async () => { ctx.exp = await checkT1(page, ctx); }],
      ["T2", () => checkT2(page, ctx, ctx.exp)],
      ["T3", () => checkT3(page, ctx, ctx.exp)],
      ["T4", () => checkT4(page, ctx)],
      ["T5", () => checkT5(page, ctx)],
      ["T6", () => checkT6(page)],
      ["T7", () => checkT7(page)],
      ["T8", () => checkT8(browser, ctx, loginViaUI)],
      ["T9", () => checkT9(page)],
      ["T10", () => checkT10(page, ctx.exp)],
      ["T11", () => checkT11(page)],
      ["T13", () => checkT13(page)],
      ["T14", () => checkT14(page)],
    ];
    for (const [id, run] of steps) {
      console.log(`\n▶ ${id}`);
      try { await run(); } catch (e) { record(id, "threw", false, e.message.split("\n")[0]); }
    }
    await context.close();
  } finally {
    console.log("\n▶ T12");
    // Work orders the test plan may have generated are deleted by exact id too.
    const fromPlan = [];
    for (const pid of created.plans) {
      const r = await apiGet(`/work-orders?page=1&pageSize=100&pmId=${pid}`);
      for (const w of r.j?.data ?? []) fromPlan.push(w.id);
    }
    const statuses = [];
    for (const id of [...created.wos, ...fromPlan]) statuses.push(`DELETE /work-orders/${id} -> ${(await deleteWo(id)).status}`);
    for (const id of created.plans) statuses.push(`DELETE /preventive-maintenance/${id} -> ${(await deletePlan(id)).status}`);
    const left = await leftovers();
    const plansAfter = await realPlansSnapshot();
    const same = JSON.stringify(plansBefore) === JSON.stringify(plansAfter);
    record("T12", "Cleanup by exact id, 0 leftovers, real plans unchanged",
      left.wos.length === 0 && left.plans.length === 0 && same && statuses.every((s) => / -> 20[04]$/.test(s)),
      `${statuses.join("; ")}; leftovers prefix=${PREFIX}: work orders=${left.wos.length} plans=${left.plans.length}` +
      `; real plans before=${JSON.stringify(plansBefore)} after=${JSON.stringify(plansAfter)} unchanged=${same}`);
    await browser.close();
  }
  process.exit(summary() > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("FATAL:", e.message);
  process.exit(1);
});
