/**
 * Unit tests for unwrap.ts — normaliseList, unwrapArray, unwrapPaginated.
 */
import { describe, it, expect } from "vitest";
import { normaliseList, unwrapArray, unwrapPaginated, MAX_PAGE_SIZE } from "../unwrap";

// ─── normaliseList ───────────────────────────────────────────────────────────

describe("normaliseList", () => {
  it("handles a flat array response", () => {
    const items = [{ id: "1" }, { id: "2" }];
    const result = normaliseList<{ id: string }>(items);
    expect(result.items).toEqual(items);
    expect(result.total).toBe(2);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(25);
    expect(result.hasNextPage).toBe(false);
  });

  it("handles a { data, meta } enveloped response", () => {
    const response = {
      data: [{ id: "a" }, { id: "b" }, { id: "c" }],
      meta: { page: 2, pageSize: 3, total: 10 },
    };
    const result = normaliseList<{ id: string }>(response);
    expect(result.items).toHaveLength(3);
    expect(result.total).toBe(10);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(3);
    expect(result.hasNextPage).toBe(true); // page 2 * size 3 = 6 < 10
  });

  it("hasNextPage is false when on last page", () => {
    const response = {
      data: [{ id: "x" }],
      meta: { page: 4, pageSize: 3, total: 10 },
    };
    const result = normaliseList(response);
    expect(result.hasNextPage).toBe(false); // 4 * 3 = 12 >= 10
  });

  it("uses xTotalCount over meta.total when provided", () => {
    const response = {
      data: [{ id: "1" }],
      meta: { page: 1, pageSize: 25, total: 1 },
    };
    const result = normaliseList(response, { xTotalCount: 42 });
    expect(result.total).toBe(42);
  });

  it("returns empty items for null/undefined", () => {
    expect(normaliseList(null).items).toEqual([]);
    expect(normaliseList(undefined).items).toEqual([]);
  });

  it("MAX_PAGE_SIZE is 100", () => {
    expect(MAX_PAGE_SIZE).toBe(100);
  });
});

// ─── unwrapArray ──────────────────────────────────────────────────────────────

describe("unwrapArray", () => {
  it("returns a raw array unchanged", () => {
    const arr = [1, 2, 3];
    expect(unwrapArray(arr)).toBe(arr);
  });

  it("unwraps { data: T[] }", () => {
    expect(unwrapArray({ data: [1, 2] })).toEqual([1, 2]);
  });

  it("unwraps nested { data: { data: T[] } }", () => {
    expect(unwrapArray({ data: { data: [5, 6] } })).toEqual([5, 6]);
  });

  it("returns [] for null/undefined/empty", () => {
    expect(unwrapArray(null)).toEqual([]);
    expect(unwrapArray(undefined)).toEqual([]);
    expect(unwrapArray("")).toEqual([]);
  });
});

// ─── unwrapPaginated ──────────────────────────────────────────────────────────

describe("unwrapPaginated", () => {
  it("extracts meta from envelope", () => {
    const r = { data: [1], meta: { page: 3, pageSize: 10, total: 55 } };
    const res = unwrapPaginated<number>(r);
    expect(res.data).toEqual([1]);
    expect(res.meta.page).toBe(3);
    expect(res.meta.total).toBe(55);
  });

  it("falls back to array length when no meta", () => {
    const res = unwrapPaginated<number>([1, 2, 3]);
    expect(res.meta.total).toBe(3);
  });
});
