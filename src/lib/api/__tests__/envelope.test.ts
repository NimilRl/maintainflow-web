/**
 * Regression guard for the response-envelope bug: the fetch wrapper returns the parsed body
 * ({ data, request_id }, or a bare array for some endpoints). It has NO `status` field, so any code that
 * tests `status === 200` silently turns real data into an empty list.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { resolve, join } from "path";
import { unwrapArray, unwrapData } from "../unwrap";

const SRC = resolve(__dirname, "../../..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return e.name === "generated" || e.name === "__tests__" ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(e.name) ? [full] : [];
  });
}

describe("response envelope", () => {
  it("no hand-written code depends on a `status === 200` field of the response body", () => {
    const offenders = sourceFiles(SRC).filter((f) => /\bstatus\s*===\s*200\b/.test(readFileSync(f, "utf8")));
    expect(offenders.map((f) => f.replace(SRC, "src"))).toEqual([]);
  });

  it("asset collections: { data: [...], request_id } yields every row", () => {
    const body = { data: [{ id: "c1", name: "Boilers" }, { id: "c2", name: "Chillers" }], request_id: "r" };
    expect(unwrapArray<{ id: string }>(body).map((c) => c.id)).toEqual(["c1", "c2"]);
  });

  it("security sessions: a bare array yields every session", () => {
    const sessions = [{ id: "s1" }, { id: "s2" }, { id: "s3" }];
    expect(unwrapArray<{ id: string }>(sessions)).toHaveLength(3);
  });

  it("company profile and reports: { data: {...} } yields the object", () => {
    expect(unwrapData<{ name: string }>({ data: { name: "Demo Co" }, request_id: "r" })).toEqual({ name: "Demo Co" });
  });
});
