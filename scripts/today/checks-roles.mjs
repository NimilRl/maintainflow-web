/**
 * @file checks-roles.mjs
 * @description verify-today role checks T4 (technician "My work") and T5 (requester/operator
 * redirect). No technician or requester login exists, so the admin session's STORED role
 * is overridden in localStorage: UI gating simulated via stored role; real-role login UNVERIFIED.
 */
import { BASE_URL, record } from "./env.mjs";
import { expectedFromApi } from "./api.mjs";
import { listRowIds, openToday, readTiles, setStoredRole } from "./ui.mjs";

const LABEL = "(UI gating simulated via stored role; real-role login UNVERIFIED)";

export async function checkT4(page, ctx) {
  if (!ctx.techId) {
    record("T4", `Technician sees My work only ${LABEL}`, false, "no PW test technician with a UUID id found; T4 UNVERIFIED");
    return;
  }
  try {
    // Finding: the API rejects non-UUID assigneeId (400). Seeded ids like the admin's are not UUIDs.
    await setStoredRole(page, "technician", ctx.userId);
    await openToday(page);
    const nonUuidErrors = await page.locator('[data-testid="today-error"]').count();

    await setStoredRole(page, "technician", ctx.techId);
    await openToday(page);
    const exp = await expectedFromApi(ctx.zone, ctx.techId);
    const tiles = await readTiles(page);
    const view = await page.locator('[data-testid="today-page"]').getAttribute("data-view");
    const heading = (await page.locator("h1").first().innerText()).trim();
    const text = await page.locator('[data-testid="today-page"]').innerText();
    const costHit = /cost|\$\s?\d/i.test(text);
    const hidden = ["requests", "planned", "low-stock"].every((t) => tiles[t] === "n/a") &&
      (await page.locator('[data-testid="today-list-upcoming"]').count()) === 0;
    const overdueIds = (await listRowIds(page, "today-list-overdue")).map((r) => r.id);
    const todayIds = (await listRowIds(page, "today-list-due-today")).map((r) => r.id);
    const nums = tiles.open === exp.open && tiles.overdue === exp.overdue && tiles["due-today"] === exp.dueToday;
    const lists = overdueIds.includes(ctx.wo.overdue.id) && todayIds.includes(ctx.wo.today.id);
    record("T4", `Technician sees My work only ${LABEL}`, view === "mine" && heading === "My work" && hidden && !costHit && nums && lists,
      `simulated user=${ctx.techId} (PW test technician); view=${view}; h1="${heading}"; tiles page open=${tiles.open} overdue=${tiles.overdue} due-today=${tiles["due-today"]}` +
      ` api(GET /work-orders?assigneeId=${ctx.techId} total=${exp.total}) open=${exp.open} overdue=${exp.overdue} due-today=${exp.dueToday}` +
      `; requests/planned/low-stock tiles=${tiles.requests}/${tiles.planned}/${tiles["low-stock"]}; upcoming list hidden=${hidden}; cost text found=${costHit}` +
      `; overdue test WO in My work=${overdueIds.includes(ctx.wo.overdue.id)}; due-today test WO in My work=${todayIds.includes(ctx.wo.today.id)}` +
      `; FINDING non-UUID user id ${ctx.userId}: error blocks shown=${nonUuidErrors} (API 400 "assigneeId must be a UUID")`);
  } finally {
    await setStoredRole(page, ctx.originalRole, ctx.userId);
  }
}

export async function checkT5(page, ctx) {
  const outcomes = [];
  for (const role of ["requester", "operator"]) {
    await setStoredRole(page, role);
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    let landed = "";
    try {
      await page.waitForURL((u) => u.pathname === "/requests", { timeout: 15000 });
      landed = new URL(page.url()).pathname;
    } catch {
      landed = new URL(page.url()).pathname;
    }
    await page.waitForSelector("aside", { timeout: 10000 }).catch(() => {});
    const navToday = await page.locator('aside a[href="/"]').count();
    outcomes.push({ role, landed, navToday });
  }
  await setStoredRole(page, ctx.originalRole, ctx.userId);
  record("T5", `Requester and operator redirect to /requests ${LABEL}`, outcomes.every((o) => o.landed === "/requests" && o.navToday === 0),
    outcomes.map((o) => `${o.role}: "/" ended on ${o.landed}, Today nav links=${o.navToday}`).join("; "));
}
