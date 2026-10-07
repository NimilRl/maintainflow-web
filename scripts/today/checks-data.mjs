/**
 * @file checks-data.mjs
 * @description verify-today data checks: T1 numbers + site-zone date, T2 lists,
 * T3 next planned runs, T8 browser in Asia/Tokyo. Page values are RENDERED text.
 */
import { record } from "./env.mjs";
import { expectedFromApi } from "./api.mjs";
import { listRowIds, openToday, readTiles } from "./ui.mjs";

const TILE_TO_KEY = { open: "open", overdue: "overdue", "due-today": "dueToday", requests: "requests", planned: "planned", "low-stock": "lowStock" };

function siteDay(ms, zone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}

export function siteLongDate(zone) {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
}

function compareTiles(page, exp) {
  const rows = Object.entries(TILE_TO_KEY).map(([tile, key]) => ({ tile, page: page[tile], api: exp[key] }));
  return { ok: rows.every((r) => r.page === r.api), raw: rows.map((r) => `${r.tile} page=${r.page} api=${r.api}`).join("; ") };
}

export async function checkT1(page, ctx) {
  await openToday(page);
  const exp = await expectedFromApi(ctx.zone);
  const tiles = await readTiles(page);
  const date = (await page.locator('[data-testid="today-date"]').innerText()).trim();
  const site = (await page.locator('[data-testid="today-site"]').innerText()).trim();
  const expDate = siteLongDate(ctx.zone);
  const cmp = compareTiles(tiles, exp);
  record("T1", "Admin header date + tile numbers equal API", cmp.ok && date === expDate && site === ctx.siteName,
    `date page="${date}" api/site-zone="${expDate}"; site page="${site}" api="${ctx.siteName}"; wo total=${exp.total}; ${cmp.raw}`);
  return exp;
}

export async function checkT2(page, ctx, exp) {
  const overdueRows = await listRowIds(page, "today-list-overdue");
  const todayRows = await listRowIds(page, "today-list-later");
  const pageOverdue = overdueRows.map((r) => r.id), pageToday = todayRows.map((r) => r.id);
  // Needs attention: overdue (oldest first) then late today, at most 8 rows.
  const expTop = [...exp.overdueIds, ...exp.lateTodayIds].slice(0, 8);
  const pos = exp.overdueIds.indexOf(ctx.wo.overdue.id);
  const allLinks = [...overdueRows, ...todayRows].every((r) => r.href === `/work-orders/${r.id}`);
  const ok = JSON.stringify(pageOverdue) === JSON.stringify(expTop) && pos >= 0 &&
    (pos >= 8 || pageOverdue.includes(ctx.wo.overdue.id)) && pageToday.includes(ctx.wo.today.id) &&
    !pageOverdue.includes(ctx.wo.future.id) && !pageToday.includes(ctx.wo.future.id) && allLinks;
  record("T2", "Overdue and due-today lists", ok,
    `needs-attention page=[${pageOverdue.join(",")}] api-top8(overdue then late today)=[${expTop.join(",")}]; overdue test WO ${ctx.wo.overdue.woNumber} is #${pos + 1} of ${exp.overdueIds.length} overdue (list shows 8, oldest first)` +
    `; later-today page=[${todayRows.map((r) => r.id).join(",")}] contains ${ctx.wo.today.woNumber}=${pageToday.includes(ctx.wo.today.id)}` +
    `; future ${ctx.wo.future.woNumber} in lists=${pageOverdue.includes(ctx.wo.future.id) || pageToday.includes(ctx.wo.future.id)}; hrefs=/work-orders/<id> ${allLinks}`);
}

export async function checkT3(page, ctx, exp) {
  // Later today shows the NEXT planned run only (one row), merged into the time-ordered list.
  const rows = page.locator('[data-testid="today-list-later"] [data-testid="today-run-row"]');
  const n = await rows.count();
  const first = exp.upcoming[0];
  const otherDay = first && siteDay(first.at, ctx.zone) !== siteDay(Date.now(), ctx.zone);
  const pageTitle = n ? (await rows.first().locator('[data-testid="today-run-title"]').innerText()).trim() : "(none)";
  const pageWhen = n ? (await rows.first().locator('[data-testid="today-run-when"]').innerText()).trim() : "(none)";
  const expWhen = first
    ? `${otherDay ? `${new Intl.DateTimeFormat("en-US", { timeZone: ctx.zone, weekday: "short", month: "short", day: "numeric" }).format(new Date(first.at))} ` : ""}` +
      new Intl.DateTimeFormat("en-US", { timeZone: ctx.zone, timeStyle: "short" }).format(new Date(first.at))
    : "(none)";
  const ok = n === Math.min(1, exp.upcoming.length) && pageTitle === (first?.title ?? "(none)") && pageWhen === expWhen && exp.upcoming.length > 0;
  record("T3", "Next planned runs equal upcoming API", ok,
    `run rows page=${n} expected=min(1, api ${exp.upcoming.length}); first title page="${pageTitle}" api="${first?.title}"; first time page="${pageWhen}" api(site zone)="${expWhen}" (api at=${first?.at})`);
}

export async function checkT8(browser, ctx, loginViaUI) {
  const context = await browser.newContext({ timezoneId: "Asia/Tokyo", viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  try {
    await loginViaUI(page);
    await openToday(page);
    const browserZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    const exp = await expectedFromApi(ctx.zone);
    const cmp = compareTiles(await readTiles(page), exp);
    const today = (await listRowIds(page, "today-list-later")).map((r) => r.id);
    const date = (await page.locator('[data-testid="today-date"]').innerText()).trim();
    const tokyoDate = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
    record("T8", "Browser in Asia/Tokyo uses site zone", cmp.ok && today.includes(ctx.wo.today.id) && date === siteLongDate(ctx.zone) && browserZone === "Asia/Tokyo",
      `browser zone=${browserZone}; date page="${date}" site="${siteLongDate(ctx.zone)}" tokyo="${tokyoDate}"; 23:30 site WO ${ctx.wo.today.woNumber} in due today=${today.includes(ctx.wo.today.id)}; ${cmp.raw}`);
  } finally {
    await context.close();
  }
}
