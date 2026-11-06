// @vitest-environment jsdom
/** Nav items and the central route gate follow the effective permission set. */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { NAV_ITEMS, NAV_SECTIONS_ORDER, getNavItemForPath, getNavItemsForSection } from "../navConfig";
import { RouteAccessGate, getRouteAccess } from "../RouteAccessGate";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";
import fr from "@/i18n/messages/fr.json";

let pathname = "/assets";
let perms: { keys: ReadonlySet<string> | null; ready: boolean } = { keys: null, ready: true };
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/features/auth/hooks/useCan", () => ({ useEffectivePermissions: () => perms }));

const gated = NAV_ITEMS.filter((i) => i.permission && i.id !== "messages");
const visibleIds = (set: ReadonlySet<string> | null) =>
  NAV_SECTIONS_ORDER.flatMap((s) => getNavItemsForSection(s, "admin", set)).map((i) => i.id);

describe("getNavItemsForSection permission gating", () => {
  it("gates the 16 agreed items", () => { expect(gated.map((i) => i.id).sort()).toEqual(["asset-collections","assets","audit-log","escalation-rules","meters","parts","permissions","plans","purchase-orders","reporting","requests","roles","users","webhooks","wo-templates","work-orders"]); });
  it.each(gated.map((i) => [i.id, i.permission!]))("%s: hidden without %s, kept with it, kept when unknown", (id, key) => {
    const without = new Set(NAV_ITEMS.map((i) => i.permission!).filter((k) => k && k !== key));
    expect(visibleIds(without)).not.toContain(id);
    expect(visibleIds(new Set([...without, key]))).toContain(id);
    expect(visibleIds(null)).toContain(id);
  });
  it("leaves items without a permission untouched by an empty set", () => {
    const ids = visibleIds(new Set());
    for (const id of ["today", "locations", "vendors", "teams", "categories", "security", "settings"]) expect(ids).toContain(id);
  });
});

describe("getNavItemForPath", () => {
  it("longest prefix wins", () => {
    expect(getNavItemForPath("/work-orders/123")?.id).toBe("work-orders");
    expect(getNavItemForPath("/work-orders/templates")?.id).toBe("wo-templates");
    expect(getNavItemForPath("/")?.id).toBe("today");
    expect(getNavItemForPath("/nope")).toBeUndefined();
  });
});

describe("getRouteAccess + RouteAccessGate", () => {
  beforeEach(() => { pathname = "/assets"; perms = { keys: new Set(["work_orders.read"]), ready: true }; });
  afterEach(cleanup);
  const mount = () => render(<RouteAccessGate><div>PAGE</div></RouteAccessGate>);
  it("denies a path whose key is missing", () => {
    expect(getRouteAccess("/assets/9", new Set(), true)).toBe("denied");
    mount();
    expect(screen.queryByText("PAGE")).toBeNull();
    expect(screen.getByText(ACCESS_COPY.route.noAccessTitle)).toBeTruthy();
  });
  it("renders children when allowed", () => {
    perms = { keys: new Set(["assets.read"]), ready: true }; mount();
    expect(screen.getByText("PAGE")).toBeTruthy();
  });
  it("shows a skeleton, not the page, while /auth/me is unsettled", () => {
    perms = { keys: null, ready: false }; mount();
    expect(screen.queryByText("PAGE")).toBeNull();
    expect(screen.queryByText(ACCESS_COPY.route.noAccessTitle)).toBeNull();
  });
  it("renders children when the set is unknown", () => {
    perms = { keys: null, ready: true }; mount();
    expect(screen.getByText("PAGE")).toBeTruthy();
  });
  it("denies work-order templates without work_orders.read (longer prefix, same key)", () => {
    expect(getRouteAccess("/work-orders/templates", new Set(["assets.read"]), true)).toBe("denied");
    expect(getRouteAccess("/work-orders/templates", new Set(["work_orders.read"]), true)).toBe("allowed");
  });
  it("never blocks ungated paths or Messages (own gate)", () => {
    expect(getRouteAccess("/", new Set(), false)).toBe("allowed");
    expect(getRouteAccess("/locations", new Set(), true)).toBe("allowed");
    expect(getRouteAccess("/messages", new Set(), true)).toBe("allowed");
  });
});

describe("copy", () => {
  it("has the no-access strings in en, es and fr", () => {
    for (const m of [en, es, fr]) { expect(m.access.route.noAccessTitle).toBeTruthy(); expect(m.access.route.noAccessDescription).toBeTruthy(); }
  });
});
