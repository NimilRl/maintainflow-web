/**
 * @file ui.mjs
 * @description Playwright helpers for verify-today: UI login, loading "/", reading the
 * RENDERED tile numbers (innerText), simulating a stored role, and route interception.
 */
import { BASE_URL, CREDS } from "./env.mjs";

export const TILES = ["open", "overdue", "due-today", "requests", "planned", "low-stock"];

export async function loginViaUI(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"], input#email').fill(CREDS.email);
  await page.locator('input[type="password"], input#password').fill(CREDS.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 });
}

/** Loads "/" and waits until every visible tile has left the loading state. */
export async function openToday(page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="today-page"]', { timeout: 30000 });
  await page.waitForFunction(() => {
    const tiles = [...document.querySelectorAll('[data-testid^="today-tile-"]')];
    const hero = document.querySelector('[data-testid="today-hero"]');
    return tiles.length > 0 && tiles.every((t) => t.getAttribute("data-state") !== "loading") &&
      hero !== null && hero.getAttribute("data-state") !== "loading";
  }, null, { timeout: 30000 });
  await page.waitForTimeout(400);
}

/** Rendered tile values keyed by tile id ("n/a" when the tile is not on the page). */
export async function readTiles(page) {
  const out = {};
  for (const id of TILES) {
    const tile = page.locator(`[data-testid="today-tile-${id}"]`);
    if ((await tile.count()) === 0) { out[id] = "n/a"; continue; }
    const value = tile.locator('[data-testid="today-tile-value"]');
    // No number element (hero all-clear, "Nothing else due today", error): read the rendered text.
    out[id] = (await value.count()) ? (await value.innerText()).trim() : (await tile.innerText()).trim();
  }
  return out;
}

export async function listRowIds(page, listId) {
  return page.locator(`[data-testid="${listId}"] [data-testid="today-wo-row"]`).evaluateAll((els) =>
    els.map((e) => ({ id: e.getAttribute("data-wo-id"), href: e.getAttribute("href"), text: e.innerText })));
}

/**
 * Overwrites the persisted user's role (and optionally id). Cosmetic UI gating only:
 * the server session, token and permissions are unchanged.
 */
export async function setStoredRole(page, role, id) {
  await page.evaluate(([r, i]) => {
    const u = JSON.parse(localStorage.getItem("maintainflow_user") || "{}");
    if (r === null) delete u.role; else u.role = r;
    if (i) u.id = i;
    localStorage.setItem("maintainflow_user", JSON.stringify(u));
  }, [role, id]);
}

/** Intercepts one list endpoint (GET only, exact path) with a fixed JSON body or status. */
export async function intercept(page, pathSuffix, { status = 200, body }) {
  const matcher = (url) => url.pathname.endsWith(pathSuffix);
  await page.route(matcher, (route) => {
    if (route.request().method() !== "GET") return route.continue();
    return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body ?? { error: { message: "forced" } }) });
  });
  return () => page.unroute(matcher);
}

export function fakeWorkOrders(n, dueIso) {
  return Array.from({ length: n }, (_, i) => ({ id: `fake-${i}`, woNumber: `WO-F${i}`, title: `fake ${i}`,
    status: "open", priority: "low", dueDate: dueIso }));
}
