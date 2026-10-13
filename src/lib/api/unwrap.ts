/**
 * @file unwrap.ts
 * @description Centralised response envelope unwrap helpers.
 * Per rules.md §2: "Responses are { data, request_id }. Unwrap once, via unwrapData,
 * in the hook's queryFn. Never cast the raw response."
 *
 * Spec pagination:
 *   - Offset: page + pageSize params → { data: T[], meta: { total, page, pageSize, totalPages? } }
 *   - Flat array: no pagination params → T[]  (some endpoints always return a plain array)
 *   - X-Total-Count header: present on flat-array list endpoints (not accessible here — hooks
 *     must pass it via normaliseList if they can read response headers)
 *   - Max page size: 100 (spec)
 */

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

/** Normalised list result returned by normaliseList() — used by all list components. */
export interface ListResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

/** Maximum page size accepted by the spec. */
export const MAX_PAGE_SIZE = 100;

/**
 * Unwraps a single entity from an API response envelope: { data: T, request_id?: string } -> T
 * If the response is already unwrapped (or null/undefined), it handles it gracefully.
 */
export function unwrapData<T>(response: unknown, fallback?: T): T {
  if (response === null || response === undefined) {
    return fallback as T;
  }

  if (typeof response === "object" && response !== null && "data" in response) {
    const envelope = response as { data?: unknown };
    if (envelope.data !== undefined) {
      return envelope.data as T;
    }
  }

  return response as T;
}

/**
 * Unwraps a guaranteed array from an API response envelope.
 * Handles:
 *  - Raw array: T[]
 *  - Enveloped array: { data: T[] }
 *  - Nested envelope: { data: { data: T[] } }
 *  - Undefined/null/invalid: []
 * Always returns a valid Array, preventing `.map is not a function`.
 */
export function unwrapArray<T>(response: unknown): T[] {
  if (!response) {
    return [];
  }

  if (Array.isArray(response)) {
    return response as T[];
  }

  if (typeof response === "object" && response !== null && "data" in response) {
    const envelope = response as { data?: unknown };
    if (Array.isArray(envelope.data)) {
      return envelope.data as T[];
    }
    if (
      typeof envelope.data === "object" &&
      envelope.data !== null &&
      "data" in envelope.data &&
      Array.isArray((envelope.data as { data?: unknown }).data)
    ) {
      return (envelope.data as { data: T[] }).data;
    }
  }

  return [];
}

/**
 * Unwraps paginated responses: { data: T[], meta?: PaginationMeta }
 * Handles both wrapped { data: T[], meta } and bare array fallbacks.
 */
export function unwrapPaginated<T>(
  response: unknown,
  defaultMeta: PaginationMeta = { page: 1, pageSize: 25, total: 0 }
): PaginatedResult<T> {
  const data = unwrapArray<T>(response);

  let meta: PaginationMeta = defaultMeta;
  if (typeof response === "object" && response !== null && "meta" in response) {
    const rec = response as { meta?: PaginationMeta };
    if (rec.meta && typeof rec.meta === "object") {
      meta = {
        page: rec.meta.page ?? defaultMeta.page,
        pageSize: rec.meta.pageSize ?? defaultMeta.pageSize,
        total: rec.meta.total ?? data.length,
        totalPages: rec.meta.totalPages,
      };
    }
  } else {
    meta = { ...defaultMeta, total: data.length };
  }

  return { data, meta };
}

/**
 * normaliseList — canonical list helper for all list endpoints.
 * Returns { items, total, page, pageSize, hasNextPage } regardless of whether
 * the backend returned a plain array or a { data, meta } envelope.
 *
 * Pass xTotalCount when the response header is available (flat-array endpoints
 * set X-Total-Count; enveloped endpoints include total in meta).
 */
export function normaliseList<T>(
  response: unknown,
  opts: {
    page?: number;
    pageSize?: number;
    xTotalCount?: number;
  } = {}
): ListResult<T> {
  const { page = 1, pageSize = 25 } = opts;
  const { data, meta } = unwrapPaginated<T>(response, {
    page,
    pageSize,
    total: 0,
  });

  const total = opts.xTotalCount ?? meta.total ?? data.length;
  const resolvedPage = meta.page ?? page;
  const resolvedPageSize = meta.pageSize ?? pageSize;

  return {
    items: data,
    total,
    page: resolvedPage,
    pageSize: resolvedPageSize,
    hasNextPage: resolvedPage * resolvedPageSize < total,
  };
}
