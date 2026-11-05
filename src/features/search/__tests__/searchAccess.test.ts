import { describe, expect, it } from "vitest";
import type { SearchHitDto } from "@/lib/api/generated/model";
import { filterHitsByPermission } from "../searchAccess";

const hit = (type: string) => ({ id: type, type, title: type }) as unknown as SearchHitDto;
const hits = ["asset", "work_order", "part", "vendor"].map(hit);
const types = (h: SearchHitDto[]) => h.map((x) => x.type as string);

describe("command palette / global search filtering", () => {
  it("drops hits for a known-denied area and keeps the rest", () => {
    expect(types(filterHitsByPermission(hits, new Set(["work_orders.read", "inventory.read"])))).toEqual(["work_order", "part", "vendor"]);
  });
  it("keeps vendors (no key) even with an empty known set", () => {
    expect(types(filterHitsByPermission(hits, new Set()))).toEqual(["vendor"]);
  });
  it("keeps everything when the set is unknown", () => {
    expect(filterHitsByPermission(hits, null)).toHaveLength(4);
  });
});
