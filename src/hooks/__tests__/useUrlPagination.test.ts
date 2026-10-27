/**
 * Tests for the pure URL pagination helpers (FIX-CAP-3 d).
 */
import { describe, it, expect } from "vitest";
import { parsePagination, buildPaginationQuery } from "../useUrlPagination";

const sp = (q: string) => new URLSearchParams(q);

describe("parsePagination", () => {
  it("defaults to page 1 / 25", () => expect(parsePagination(sp(""))).toEqual({ page: 1, pageSize: 25 }));
  it("reads page and pageSize", () =>
    expect(parsePagination(sp("page=3&pageSize=50"))).toEqual({ page: 3, pageSize: 50 }));
  it("clamps pageSize to the API max of 100 and a floor of 5", () => {
    expect(parsePagination(sp("pageSize=500")).pageSize).toBe(100);
    expect(parsePagination(sp("pageSize=1")).pageSize).toBe(5);
  });
  it("ignores garbage and non-positive pages", () => {
    expect(parsePagination(sp("page=abc&pageSize=xyz"))).toEqual({ page: 1, pageSize: 25 });
    expect(parsePagination(sp("page=0")).page).toBe(1);
    expect(parsePagination(sp("page=-4")).page).toBe(1);
  });
});

describe("buildPaginationQuery", () => {
  it("sets page", () => expect(buildPaginationQuery("", { page: 2 })).toBe("page=2"));
  it("drops defaults from the URL", () => {
    expect(buildPaginationQuery("page=2&pageSize=50", { page: 1, pageSize: 25 })).toBe("");
  });
  it("preserves unrelated params", () => {
    expect(buildPaginationQuery("view=plans&page=2", { page: 3 })).toBe("view=plans&page=3");
  });
});
