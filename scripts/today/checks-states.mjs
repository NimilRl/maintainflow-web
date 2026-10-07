/**
 * @file checks-states.mjs
 * @description verify-today state checks with route interception (no real data touched):
 * T6 empty states, T7 one failing block + Retry, T9 the "100+" cap rule.
 */
import { record } from "./env.mjs";
import { fakeWorkOrders, intercept, openToday, readTiles, TILES } from "./ui.mjs";

const WO = "/api/backend/v1/work-orders";
const REQ = "/api/backend/v1/work-requests";
const PARTS = "/api/backend/v1/inventory/parts";
const UPCOMING = "/api/backend/v1/preventive-maintenance/upcoming";

export async function checkT6(page) {
  const undo = [
    await intercept(page, WO, { body: { data: [], meta: { page: 1, pageSize: 100, total: 0 } } }),
    await intercept(page, REQ, { body: { data: [] } }),
    await intercept(page, PARTS, { body: { data: [] } }),
    await intercept(page, UPCOMING, { body: { data: { data: [] } } }),
  ];
  try {
    await openToday(page);
    const tiles = await readTiles(page);
    const empties = await page.locator('[data-testid="today-empty"]').allInnerTexts();
    const context = await page.locator('[data-testid="today-context"]').count();
    const errors = await page.locator('[data-testid="today-error"]').count();
    record("T6", "Empty state", TILES.every((t) => tiles[t] === "0") && empties.length === 3 && context === 0 && errors === 0,
      `tiles=${JSON.stringify(tiles)}; empty blocks=${empties.length} [${empties.map((e) => e.split("\n")[0]).join(" | ")}]; context line count=${context}; error blocks=${errors}`);
  } finally {
    for (const u of undo) await u();
  }
}

export async function checkT7(page) {
  const undo = await intercept(page, UPCOMING, { status: 500, body: { error: { message: "forced 500" } } });
  let undone = false;
  try {
    await openToday(page);
    const list = page.locator('[data-testid="today-list-upcoming"]');
    const errInList = await list.locator('[data-testid="today-error"]').count();
    const retryText = errInList ? (await list.getByRole("button").first().innerText()).trim() : "(none)";
    const plannedState = await page.locator('[data-testid="today-tile-planned"]').getAttribute("data-state");
    const others = await Promise.all(["open", "overdue", "due-today", "requests", "low-stock"].map(async (t) =>
      `${t}=${await page.locator(`[data-testid="today-tile-${t}"]`).getAttribute("data-state")}`));
    const otherLists = await page.locator('[data-testid="today-list-overdue"] [data-testid="today-error"], [data-testid="today-list-due-today"] [data-testid="today-error"]').count();
    await undo(); undone = true;
    await list.getByRole("button", { name: "Retry" }).click();
    await page.waitForFunction(() => {
      const l = document.querySelector('[data-testid="today-list-upcoming"]');
      return l && !l.querySelector('[data-testid="today-error"]') && !l.querySelector('[role="status"]');
    }, null, { timeout: 15000 }).catch(() => {});
    const afterErr = await list.locator('[data-testid="today-error"]').count();
    const afterRows = await list.locator('[data-testid="today-run-row"], [data-testid="today-empty"]').count();
    const plannedAfter = await page.locator('[data-testid="today-tile-planned"]').getAttribute("data-state");
    const ok = errInList === 1 && retryText === "Retry" && plannedState === "error" && others.every((o) => o.endsWith("=ready")) &&
      otherLists === 0 && afterErr === 0 && afterRows > 0 && plannedAfter === "ready";
    record("T7", "One failing block shows error + Retry, others render", ok,
      `upcoming 500 -> list error=${errInList} button="${retryText}" planned tile=${plannedState}; others: ${others.join(" ")}; other list errors=${otherLists}` +
      `; after Retry: list error=${afterErr} rows-or-empty=${afterRows} planned tile=${plannedAfter}`);
  } finally {
    if (!undone) await undo();
  }
}

export async function checkT9(page) {
  const yesterday = new Date(Date.now() - 864e5).toISOString();
  const big = (n) => Array.from({ length: n }, (_, i) => ({ id: `fake-${i}`, status: "pending", planId: `p${i}`, title: `fake ${i}`, at: new Date(Date.now() + 36e5).toISOString() }));
  const runs = [];
  for (const variant of [{ label: "no total", meta: undefined }, { label: "total=150", meta: { page: 1, pageSize: 100, total: 150 } }]) {
    const undo = [
      await intercept(page, WO, { body: { data: fakeWorkOrders(100, yesterday), ...(variant.meta ? { meta: variant.meta } : {}) } }),
      await intercept(page, REQ, { body: { data: big(100) } }),
      await intercept(page, PARTS, { body: { data: big(100) } }),
      await intercept(page, UPCOMING, { body: { data: { data: big(100) } } }),
    ];
    try {
      await openToday(page);
      const tiles = await readTiles(page);
      const context = await page.locator('[data-testid="today-context"]').count();
      runs.push({ variant: variant.label, tiles, context, ok: TILES.every((t) => tiles[t] === "100+") && context === 0 });
    } finally {
      for (const u of undo) await u();
    }
  }
  record("T9", 'Cap rule shows "100+"', runs.every((r) => r.ok),
    runs.map((r) => `${r.variant}: ${JSON.stringify(r.tiles)} context line=${r.context}`).join("; "));
}
