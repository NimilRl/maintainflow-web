/**
 * @file counts.ts
 * @description Honest counts for list endpoints (FIX-CAP-3). A count is either EXACT (the server told us
 * `meta.total`, or we provably hold every row) or AT LEAST (we only saw a capped page). A capped page is
 * never presented as a total. Pure functions: no React, no fetch.
 */

export type HonestCount =
  | { kind: "exact"; value: number }
  | { kind: "atLeast"; value: number };

/** Reads `meta.total` from a `{ data, meta }` list envelope. Null when the server did not send one. */
export function readMetaTotal(response: unknown): number | null {
  if (typeof response !== "object" || response === null || !("meta" in response)) return null;
  const meta = (response as { meta?: unknown }).meta;
  if (typeof meta !== "object" || meta === null || !("total" in meta)) return null;
  const total = (meta as { total?: unknown }).total;
  return typeof total === "number" && Number.isFinite(total) && total >= 0 ? total : null;
}

/**
 * Count for one page of a list response.
 *  - `meta.total` present            -> exact
 *  - first page that is not full     -> exact (every row is in hand)
 *  - anything else                   -> atLeast (rows seen so far, never a guess)
 */
export function countFromPage(
  response: unknown,
  rowsOnPage: number,
  page: number,
  pageSize: number
): HonestCount {
  const total = readMetaTotal(response);
  if (total !== null) return { kind: "exact", value: total };
  if (page === 1 && rowsOnPage < pageSize) return { kind: "exact", value: rowsOnPage };
  return { kind: "atLeast", value: (page - 1) * pageSize + rowsOnPage };
}

/** "12" for exact counts, "12+" for lower bounds. */
export function formatHonestCount(count: HonestCount): string {
  return count.kind === "exact" ? String(count.value) : `${count.value}+`;
}

/** Compact badge text: exact values above `max` become "99+"; lower bounds always carry the plus. */
export function formatBadgeCount(count: HonestCount, max = 99): string {
  if (count.value > max) return `${max}+`;
  return formatHonestCount(count);
}
