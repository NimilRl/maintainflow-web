/**
 * @file emptyStateCta.test.ts
 * @description rules.md §4: users who cannot create something get an informational empty state with no CTA.
 * Source-level guard for the pages audited in POLISH-1 job 6 (the repo has no DOM test environment).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { canManageWorkOrders } from "@/lib/permissions";

const read = (rel: string) => readFileSync(resolve(__dirname, "..", rel), "utf8");

describe("Meters page", () => {
  const src = read("(app)/meters/page.tsx");

  it("hides the empty-state CTA and the header button from users who cannot manage", () => {
    expect(src).toMatch(/actionLabel=\{canManage \? "New meter" : undefined\}/);
    expect(src).toMatch(/onAction=\{canManage \? /);
    // The header button is now PageHeader's primaryAction (merge with the ui-audit layout): still gated.
    expect(src).toMatch(/primaryAction=\{\s*canManage\s*\?\s*\{ label: "New meter"/);
  });

  it("uses a permission helper that excludes operators and Viewer accounts", () => {
    expect(canManageWorkOrders({ role: "operator" })).toBe(false);
    expect(canManageWorkOrders({ role: "manager", accountType: "Viewer" })).toBe(false);
    expect(canManageWorkOrders({ role: "manager", accountType: "Full User" })).toBe(true);
  });
});
