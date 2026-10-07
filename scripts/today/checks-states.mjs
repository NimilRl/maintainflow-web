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
    const hero = await page.locator('[data-testid="today-hero"]').getAttribute("data-state");
    const errors = await page.locator('[data-testid="today-error"]').count();
    // Redesign: the hero shows the calm all-clear text instead of "0 overdue"; stats still read "0".
    const numbersOk = ["open", "requests", "planned", "low-stock"].every((t) => tiles[t] === "0") &&
      tiles.overdue === "Nothing overdue" && tiles["due-today"] === "Nothing else due today";
    record("T6", "Empty state", numbersOk && empties.length === 2 && hero === "clear" && errors === 0,
      `tiles=${JSON.stringify(tiles)}; one-line empty blocks=${empties.length} [${empties.map((e) => e.split("\n")[0]).join(" | ")}]; hero state=${hero}; error blocks=${errors}`);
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
    const later = page.locator('[data-testid="today-list-later"]');
    const errInList = await list.locator('[data-testid="today-error"]').count();
    const retryText = errInList ? (await list.getByRole("button").first().innerText()).trim() : "(none)";
    const plannedState = await page.locator('[data-testid="today-tile-planned"]').getAttribute("data-state");
    const others = await Promise.all(["open", "requests", "low-stock"].map(async (t) =>
      `${t}=${await page.locator(`[data-testid="today-tile-${t}"]`).getAttribute("data-state")}`));
    others.push(`hero=${await page.locator('[data-testid="today-hero"]').getAttribute("data-state")}`);
    const otherLists = await page.locator('[data-testid="today-list-overdue"] [data-testid="today-error"], [data-testid="today-hero"] [data-testid="today-error"]').count();
    await undo(); undone = true;
    await list.getByRole("button", { name: "Retry" }).click();
    await page.waitForFunction(() => !document.querySelector('[data-testid="today-list-upcoming"]') &&
      document.querySelector('[data-testid="today-tile-planned"]')?.getAttribute("data-state") === "ready", null, { timeout: 15000 }).catch(() => {});
    const afterErr = await page.locator('[data-testid="today-list-upcoming"]').count();
    const afterRows = await later.locator('[data-testid="today-run-row"], [data-testid="today-empty"]').count();
    const plannedAfter = await page.locator('[data-testid="today-tile-planned"]').getAttribute("data-state");
    const ok = errInList === 1 && retryText === "Retry" && plannedState === "error" &&
      others.every((o) => o.endsWith("=ready") || o === "hero=overdue" || o === "hero=clear") &&
      otherLists === 0 && afterErr === 0 && afterRows > 0 && plannedAfter === "ready";
    record("T7", "One failing block shows error + Retry, others render", ok,
      `upcoming 500 -> runs error slot in Later today=${errInList} button="${retryText}" planned tile=${plannedState}; others: ${others.join(" ")}; other list errors=${otherLists}` +
      `; after Retry: runs error slot=${afterErr} run rows-or-empty=${afterRows} planned tile=${plannedAfter}`);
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
      const groupCounts = await page.locator('[data-testid^="today-group-"] p span.font-mono').count();
      runs.push({ variant: variant.label, tiles, groupCounts, ok: TILES.every((t) => tiles[t] === "100+") && groupCounts === 0 });
    } finally {
      for (const u of undo) await u();
    }
  }
  record("T9", 'Cap rule shows "100+"', runs.every((r) => r.ok),
    runs.map((r) => `${r.variant}: ${JSON.stringify(r.tiles)} lateness group counts shown=${r.groupCounts}`).join("; "));
}
