/**
 * @file staleBanners.test.ts
 * @description Regression guard: roadmap/"scope note" banners must not come back on pages whose
 * features already shipped (Roles and Teams pages exist, so People must not say they are pending).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const read = (rel: string) => readFileSync(resolve(__dirname, "..", rel), "utf8");

describe("People page", () => {
  const src = read("(app)/users/page.tsx");

  it("does not render the stale Phase 7 settings scope note", () => {
    expect(src).not.toMatch(/Phase 7/i);
    expect(src).not.toMatch(/scope note/i);
  });
});
