/**
 * @file api.mjs
 * @description Direct API helpers for verify-today: login, reads, test data create/delete
 * (prefix pw-pm-fe-today only, delete by exact id), and an INDEPENDENT site-zone day
 * computation (plain Intl, not the app's tzHelpers) so checks are not circular.
 */
import { API_BASE, CREDS, OPEN, PREFIX } from "./env.mjs";

let token = "";
let me = null;

export async function apiLogin() {
  const r = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(CREDS),
  });
  const d = await r.json();
  token = d.accessToken || d.data?.accessToken;
  me = d.data?.user || d.user;
  const site = (d.data?.sites || d.sites || [])[0];
  return { userId: me?.id, site };
}

async function call(method, path, body) {
  const r = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = null;
  try { j = await r.json(); } catch { j = null; }
  return { status: r.status, j };
}
export const apiGet = (path) => call("GET", path);

/** UTC offset (ms) of `zone` at instant `ms`. */
function zoneOffset(ms, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}
export function siteDateStr(ms, zone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}
/** UTC instant of local wall time `dateStr` `hh:mm` in `zone`. */
export function siteInstant(dateStr, hhmm, zone) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d + 0, hh, mm);
  let t = guess - zoneOffset(guess, zone);
  t = guess - zoneOffset(t, zone);
  return t;
}
export function shiftDate(dateStr, days) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Expected Today numbers computed straight from the API. */
export async function expectedFromApi(zone, assigneeId) {
  const q = assigneeId ? `&assigneeId=${assigneeId}` : "";
  const wo = await apiGet(`/work-orders?page=1&pageSize=100${q}`);
  const rows = wo.j.data, total = wo.j.meta?.total;
  const today = siteDateStr(Date.now(), zone);
  const start = siteInstant(today, "00:00", zone), end = siteInstant(shiftDate(today, 1), "00:00", zone);
  const open = rows.filter((w) => OPEN.includes(w.status));
  const due = (w) => (w.dueDate ? Date.parse(w.dueDate) : null);
  const overdue = open.filter((w) => due(w) !== null && due(w) < start).sort((a, b) => due(a) - due(b));
  const dueToday = open.filter((w) => due(w) !== null && due(w) >= start && due(w) < end).sort((a, b) => due(a) - due(b));
  const capped = !(typeof total === "number" && total <= rows.length);
  const fmt = (n) => (capped ? "100+" : String(n));
  const late4 = [], late1to3 = [];
  for (const w of overdue) {
    const dueDay = siteDateStr(Date.parse(w.dueDate), zone);
    const [y1, m1, d1] = today.split("-").map(Number);
    const [y2, m2, d2] = dueDay.split("-").map(Number);
    const days = Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 864e5);
    (days >= 4 ? late4 : late1to3).push(w.id);
  }
  const out = { total, rowCount: rows.length, open: fmt(open.length), overdue: fmt(overdue.length),
    dueToday: fmt(dueToday.length), overdueIds: overdue.map((w) => w.id), dueTodayIds: dueToday.map((w) => w.id),
    late4Ids: late4, late1to3Ids: late1to3,
    // Due today but already past "now": shown in the "Late today" group (presentation only).
    lateTodayIds: dueToday.filter((w) => due(w) < Date.now()).map((w) => w.id) };
  if (assigneeId) return out;
  const reqs = (await apiGet("/work-requests")).j.data;
  const parts = (await apiGet("/inventory/parts?lowStockOnly=true")).j.data;
  const from = new Date(Date.now()).toISOString(), to = new Date(Date.now() + 7 * 864e5).toISOString();
  const up = (await apiGet(`/preventive-maintenance/upcoming?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)).j.data.data
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const arr = (n, m = n) => (n >= 100 ? "100+" : String(m));
  return { ...out, requests: arr(reqs.length, reqs.filter((r) => r.status === "pending").length),
    lowStock: arr(parts.length), planned: arr(up.length), upcoming: up };
}

export async function createWo(title, dueMs, assigneeId) {
  const r = await call("POST", "/work-orders", { title, priority: "high", dueDate: new Date(dueMs).toISOString(),
    assigneeUserIds: assigneeId ? [assigneeId] : undefined });
  if (r.status !== 201 && r.status !== 200) throw new Error(`create WO ${title} -> ${r.status} ${JSON.stringify(r.j).slice(0, 200)}`);
  return r.j.data || r.j;
}
export async function createPlan(title, startMs, zone) {
  const r = await call("POST", "/preventive-maintenance", { title, priority: "low", dueInHours: 168, skipIfOpen: false,
    schedule: { unit: "month", interval: 1, startAt: new Date(startMs).toISOString(), timezone: zone } });
  if (r.status !== 201 && r.status !== 200) throw new Error(`create plan -> ${r.status} ${JSON.stringify(r.j).slice(0, 200)}`);
  return r.j.data || r.j;
}
/** A TEST technician account (name starts "PW ", UUID id) to simulate "My work"; null if none. */
export async function findTestTechnician() {
  const users = (await apiGet("/users")).j.data ?? [];
  return users.find((u) => /^PW /.test(`${u.firstName ?? ""} ${u.lastName ?? ""}`) && /^[0-9a-f-]{36}$/.test(u.id) &&
    (u.siteAccess?.[0]?.role?.name ?? "").toLowerCase() === "technician") ?? null;
}

export const deleteWo = (id) => call("DELETE", `/work-orders/${id}`);
export const deletePlan = (id) => call("DELETE", `/preventive-maintenance/${id}`);

/** Lists leftover test rows by prefix (exact prefix match on title). */
export async function leftovers() {
  const wos = (await apiGet(`/work-orders?page=1&pageSize=100&search=${PREFIX}`)).j.data.filter((w) => w.title.startsWith(PREFIX));
  const plans = (await apiGet("/preventive-maintenance")).j.data.filter((p) => p.title.startsWith(PREFIX));
  return { wos, plans };
}

/** Real plans (not pw-pm-fe-*) as "title|nextRunAt" lines, to prove they are untouched. */
export async function realPlansSnapshot() {
  const plans = (await apiGet("/preventive-maintenance")).j.data.filter((p) => !p.title.startsWith("pw-pm-fe-"));
  return plans.map((p) => `${p.title}|${p.nextRunAt}`).sort();
}
