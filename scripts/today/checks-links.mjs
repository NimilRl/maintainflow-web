/**
 * @file checks-links.mjs
 * @description verify-today T10 tile links (destination opens; filter applied where the
 * destination supports one, else documented deviation) and T11 light/dark screenshots at
 * 390px and 1280px with no horizontal scroll on mobile. Screenshots go to SHOT_DIR (scratch).
 */
import path from "path";
import { SHOT_DIR, record } from "./env.mjs";
import { openToday } from "./ui.mjs";

// sel: the clickable element for each number (overdue is the "View all N overdue" link since TODAY-2).
// due-today is an in-page anchor link to matching group since TODAY-3 F2.
const TARGETS = [
  { tile: "open", url: "/work-orders", filter: "none (deviation: no URL filter for open)" },
  { tile: "overdue", sel: "today-overdue-all", url: "/work-orders", filter: "none (deviation: no URL filter for overdue)" },
  { tile: "due-today", isAnchor: true, filter: "in-page anchor to matching group (TODAY-3 F2)" },
  { tile: "requests", url: "/requests?status=pending", filter: "status=pending" },
  { tile: "planned", url: "/plans?view=upcoming&days=7", filter: "upcoming, 7 days" },
  { tile: "low-stock", url: "/parts", filter: "none (deviation: low stock filter is not in the URL)" },
];

async function filterProof(page, tile, exp) {
  if (tile === "requests") {
    await page.waitForSelector("tbody tr", { timeout: 15000 }).catch(() => {});
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(800);
    const rows = await page.locator("tbody tr").allInnerTexts();
    const allPending = rows.length > 0 && rows.every((r) => /pending/i.test(r));
    return { ok: rows.length === Number(exp.requests) && allPending, raw: `rows=${rows.length} api pending=${exp.requests} all rows say pending=${allPending}` };
  }
  if (tile === "planned") {
    const btn = page.getByRole("button", { name: "7 days" });
    await btn.waitFor({ timeout: 15000 }).catch(() => {});
    const cls = (await btn.getAttribute("class")) || "";
    return { ok: cls.includes("font-semibold"), raw: `"7 days" range selected=${cls.includes("font-semibold")}` };
  }
  return { ok: true, raw: "plain list" };
}

export async function checkT10(page, exp) {
  const out = [];
  for (const t of TARGETS) {
    await openToday(page);
    const link = page.locator(`[data-testid="${t.sel ?? `today-tile-${t.tile}`}"]`);
    const href = await link.getAttribute("href");
    await link.click();
    if (t.isAnchor) {
      const landed = `${new URL(page.url()).pathname}`;
      const ok = Boolean(href?.startsWith("#today-") && landed === "/");
      out.push({ ...t, href, landed, ok, proof: `anchor=${href}` });
      continue;
    }
    await page.waitForURL((u) => `${u.pathname}${u.search}` === t.url, { timeout: 15000 }).catch(() => {});
    const landed = `${new URL(page.url()).pathname}${new URL(page.url()).search}`;
    const proof = await filterProof(page, t.tile, exp);
    out.push({ ...t, href, landed, ok: href === t.url && landed === t.url && proof.ok, proof: proof.raw });
  }
  record("T10", "Tile links open the destination", out.every((o) => o.ok),
    out.map((o) => `${o.tile}: href=${o.href} landed=${o.landed} filter=${o.filter} [${o.proof}]`).join("; "));
}

export async function checkT11(page) {
  const shots = [];
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"]) {
      await openToday(page);
      await page.evaluate((th) => document.documentElement.classList.toggle("dark", th === "dark"), theme);
      await page.waitForTimeout(300);
      const file = path.join(SHOT_DIR, `today-${theme}-${width}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const scroll = await page.evaluate(() => {
        const main = document.querySelector("main"), today = document.querySelector('[data-testid="today-page"]');
        const clipped = [...document.querySelectorAll('[data-testid^="today-tile-"]')].filter((t) => t.scrollWidth > t.clientWidth + 1).length;
        return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
          mainSw: main?.scrollWidth, mainCw: main?.clientWidth, todayW: Math.round(today?.getBoundingClientRect().width ?? 0), clipped };
      });
      shots.push({ file: path.basename(file), width, theme, ...scroll });
    }
  }
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
  await page.setViewportSize({ width: 1280, height: 900 });
  const mobileOk = shots.filter((s) => s.width === 390).every((s) => s.sw <= s.cw && s.mainSw <= s.mainCw && s.clipped === 0);
  record("T11", "Light and dark screenshots, no horizontal scroll at 390px", mobileOk && shots.length === 4,
    `dir=${SHOT_DIR}; ` + shots.map((s) => `${s.file} page scroll=${s.sw}/${s.cw} main scroll=${s.mainSw}/${s.mainCw} today width=${s.todayW}px clipped tiles=${s.clipped}`).join("; "));
}

