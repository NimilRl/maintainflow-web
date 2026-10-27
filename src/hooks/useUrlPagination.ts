/**
 * @file useUrlPagination.ts
 * @description URL-persisted server-side pagination (?page=&pageSize=), the same contract the Assets and
 * Users pages use. `parsePagination` / `buildPaginationQuery` are pure so they are unit-tested; the hook
 * only wires them to the Next router. Defaults are dropped from the URL to keep links clean.
 */
"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export const DEFAULT_PAGE_SIZE = 25;
export const MIN_PAGE_SIZE = 5;
/** API maximum ("max 100" on every paged endpoint). */
export const MAX_PAGE_SIZE = 100;

export interface PaginationState {
  page: number;
  pageSize: number;
}

/** Reads and clamps page/pageSize from a query string. Bad input falls back to the defaults. */
export function parsePagination(search: { get(name: string): string | null }): PaginationState {
  const rawPage = Number(search.get("page"));
  const rawSize = Number(search.get("pageSize"));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const size = Number.isFinite(rawSize) && rawSize > 0 ? Math.floor(rawSize) : DEFAULT_PAGE_SIZE;
  return { page, pageSize: Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, size)) };
}

/** Applies page/pageSize updates to an existing query string; defaults are removed. */
export function buildPaginationQuery(current: string, updates: Partial<PaginationState>): string {
  const params = new URLSearchParams(current);
  if (updates.pageSize !== undefined) {
    if (updates.pageSize === DEFAULT_PAGE_SIZE) params.delete("pageSize");
    else params.set("pageSize", String(updates.pageSize));
  }
  if (updates.page !== undefined) {
    if (updates.page <= 1) params.delete("page");
    else params.set("page", String(updates.page));
  }
  return params.toString();
}

export function useUrlPagination() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { page, pageSize } = parsePagination(searchParams);

  const update = useCallback(
    (updates: Partial<PaginationState>) => {
      const query = buildPaginationQuery(searchParams.toString(), updates);
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  const setPage = useCallback((p: number) => update({ page: p }), [update]);
  const setPageSize = useCallback((ps: number) => update({ pageSize: ps, page: 1 }), [update]);

  return { page, pageSize, setPage, setPageSize };
}

/** Deleting the last row of the last page leaves an empty page: step back instead of showing "no data". */
export function useStepBackFromEmptyPage(
  page: number,
  rowCount: number,
  isLoading: boolean,
  setPage: (page: number) => void
) {
  useEffect(() => {
    if (!isLoading && page > 1 && rowCount === 0) setPage(page - 1);
  }, [isLoading, page, rowCount, setPage]);
}
