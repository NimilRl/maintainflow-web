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
    const emptyLater = await page.locator('[data-testid="today-empty-later"]').innerText().catch(() => "");
    // Redesign: hero shows calm all-clear text; stats read "0".
    // Under F3, empty Later today collapses to one-line note under stat strip (no side box).
    const numbersOk = ["open", "requests", "planned", "low-stock"].every((t) => tiles[t] === "0") &&
      tiles.overdue === "Nothing overdue" && tiles["due-today"] === "Nothing else due today";
    const ok = numbersOk && empties.length === 1 && hero === "clear" && errors === 0 &&
      emptyLater.trim() === "Nothing else coming up today.";
    record("T6", "Empty state", ok,
      `tiles=${JSON.stringify(tiles)}; one-line empty blocks=${empties.length} [${empties.map((e) => e.split("\n")[0]).join(" | ")}]; empty-later="${emptyLater.trim()}"; hero state=${hero}; error blocks=${errors}`);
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

export async function checkT13(page) {
  await openToday(page);
  const liveGroups = page.locator('[data-testid^="today-group-"]');
  const count = await liveGroups.count();
  let liveOk = true;
  const liveResults = [];
  for (let i = 0; i < count; i++) {
    const group = liveGroups.nth(i);
    const headerCountText = await group.locator('p span.font-mono').innerText().catch(() => "");
    const headerCount = headerCountText ? parseInt(headerCountText.replace(/[()]/g, ""), 10) : null;
    const visibleRows = await group.locator('[data-testid="today-wo-row"]').count();
    const moreLink = group.locator('[data-testid^="today-more-"]');
    const moreCountText = (await moreLink.count()) ? (await moreLink.innerText()).trim() : "";
    const moreMatch = moreCountText.match(/^(\d+)\s+more/);
    const moreCount = moreMatch ? parseInt(moreMatch[1], 10) : 0;
    if (headerCount !== null && !isNaN(headerCount)) {
      const match = visibleRows + moreCount === headerCount;
      if (!match) liveOk = false;
      liveResults.push(`header=${headerCount} visible=${visibleRows} more=${moreCount} match=${match}`);
    } else {
      liveResults.push(`visible=${visibleRows}`);
    }
  }

  const fiveDaysAgo = new Date(Date.now() - 5 * 864e5).toISOString();
  const fake12 = Array.from({ length: 12 }, (_, i) => ({
    id: `fake-late4-${i}`,
    woNumber: `WO-FAKE-${i}`,
    title: `Fake late 4+ job ${i}`,
    status: "open",
    priority: "high",
    dueDate: fiveDaysAgo,
  }));
  const undo = await intercept(page, WO, { body: { data: fake12, meta: { page: 1, pageSize: 100, total: 12 } } });
  let interceptOk = false;
  let interceptDetails = "";
  try {
    await openToday(page);
    const g = page.locator('[data-testid="today-group-late4"]');
    const headerText = await g.locator('p span.font-mono').innerText();
    const headerTotal = parseInt(headerText.replace(/[()]/g, ""), 10);
    const rowsShown = await g.locator('[data-testid="today-wo-row"]').count();
    const moreText = await g.locator('[data-testid="today-more-late4"]').innerText();
    const moreMatch = moreText.match(/^(\d+)\s+more/);
    const moreNum = moreMatch ? parseInt(moreMatch[1], 10) : 0;
    interceptOk = headerTotal === 12 && rowsShown === 4 && moreNum === 8 && (rowsShown + moreNum === 12) && moreText.includes("8 more late 4+ days");
    interceptDetails = `header=${headerTotal} rowsShown=${rowsShown} more="${moreText}" match=${rowsShown + moreNum === 12}`;
  } finally {
    await undo();
    await openToday(page);
  }

  const ok = liveOk && interceptOk;
  record("T13", 'Lateness group header count equals visible rows + "N more"', ok,
    `live: [${liveResults.join(", ")}]; intercepted 12 rows: ${interceptDetails}`);
}

export async function checkT14(page) {
  const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const twoHoursAhead = new Date(Date.now() + 2 * 3600 * 1000).toISOString();

  // Case 1: All due-today past ("2 were due earlier today")
  const allPastWos = [
    { id: "past-1", woNumber: "WO-P1", title: "Past WO 1", status: "open", priority: "medium", dueDate: twoHoursAgo },
    { id: "past-2", woNumber: "WO-P2", title: "Past WO 2", status: "open", priority: "medium", dueDate: twoHoursAgo },
  ];
  let undo = await intercept(page, WO, { body: { data: allPastWos, meta: { page: 1, pageSize: 100, total: 2 } } });
  let case1Ok = false, case1Text = "", case1Href = "";
  try {
    await openToday(page);
    const heroTile = page.locator('[data-testid="today-tile-due-today"]');
    case1Text = (await heroTile.innerText()).replace(/\s+/g, " ").trim();
    case1Href = await heroTile.getAttribute("href");
    case1Ok = case1Text.includes("2 were due earlier today") && case1Href === "#today-group-lateToday";
  } finally {
    await undo();
  }

  // Case 2: Some ahead (1 past, 1 ahead -> total 2 due today)
  const someAheadWos = [
    { id: "past-1", woNumber: "WO-P1", title: "Past WO 1", status: "open", priority: "medium", dueDate: twoHoursAgo },
    { id: "ahead-1", woNumber: "WO-A1", title: "Ahead WO 1", status: "open", priority: "medium", dueDate: twoHoursAhead },
  ];
  undo = await intercept(page, WO, { body: { data: someAheadWos, meta: { page: 1, pageSize: 100, total: 2 } } });
  let case2Ok = false, case2Text = "", case2Href = "";
  try {
    await openToday(page);
    const heroTile = page.locator('[data-testid="today-tile-due-today"]');
    case2Text = (await heroTile.innerText()).replace(/\s+/g, " ").trim();
    case2Href = await heroTile.getAttribute("href");
    case2Ok = (case2Text.includes("2 due today") || case2Text.includes("2 more due today")) && case2Href === "#today-list-later";
  } finally {
    await undo();
  }

  // Case 3: None due today ("Nothing else due today")
  undo = await intercept(page, WO, { body: { data: [], meta: { page: 1, pageSize: 100, total: 0 } } });
  let case3Ok = false, case3Text = "";
  try {
    await openToday(page);
    const heroTile = page.locator('[data-testid="today-tile-due-today"]');
    case3Text = (await heroTile.innerText()).replace(/\s+/g, " ").trim();
    case3Ok = case3Text === "Nothing else due today";
  } finally {
    await undo();
    await openToday(page);
  }

  const ok = case1Ok && case2Ok && case3Ok;
  record("T14", "Hero second line wording matches data state", ok,
    `all-past: text="${case1Text}" href="${case1Href}" ok=${case1Ok}; some-ahead: text="${case2Text}" href="${case2Href}" ok=${case2Ok}; none: text="${case3Text}" ok=${case3Ok}`);
}
