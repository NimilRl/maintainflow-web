/**
 * @vitest-environment jsdom
 * @description "New work order" entry points follow work_orders.create: removed only when the effective
 * permission list is KNOWN and lacks it; shown when it has the key or when the list is unknown.
 * Renders the real work-orders page header and the workload empty state; the network is mocked.
 */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import WorkOrdersPage from "@/app/(app)/work-orders/page";
import { WorkOrderWorkloadView } from "../components/workload/WorkOrderWorkloadView";
import { installMeFetch, signIn, type MeReply } from "@/features/auth/__tests__/meFetchStub";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/work-orders",
  useSearchParams: () => new URLSearchParams(),
}));

function client() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.unstubAllGlobals();
  // jsdom lacks ResizeObserver (used by the table/toolbar layout)
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function renderPage(reply: MeReply) {
  installMeFetch({ "site-a": reply });
  signIn("technician", "site-a");
  render(
    <QueryClientProvider client={client()}>
      <WorkOrdersPage />
    </QueryClientProvider>
  );
  await screen.findByText("Work orders");
  // let /auth/me settle
  await new Promise((r) => setTimeout(r, 80));
}

describe("work orders page header action", () => {
  it("is removed when the list is known and lacks work_orders.create", async () => {
    await renderPage({ status: 200, activePermissions: ["work_orders.read"] });
    expect(screen.queryByRole("button", { name: "New work order" })).toBeNull();
  });

  it("is shown when the list has work_orders.create", async () => {
    await renderPage({ status: 200, activePermissions: ["work_orders.create"] });
    expect(screen.getByRole("button", { name: "New work order" })).toBeTruthy();
  });

  it("is shown while the list is unknown (no list sent)", async () => {
    await renderPage({ status: 200 });
    expect(screen.getByRole("button", { name: "New work order" })).toBeTruthy();
  });

  it("is removed only after the list becomes known: shown while /auth/me is loading", async () => {
    installMeFetch({ "site-a": "pending" });
    signIn("technician", "site-a");
    render(
      <QueryClientProvider client={client()}>
        <WorkOrdersPage />
      </QueryClientProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "New work order" })).toBeTruthy());
  });
});

describe("workload empty state", () => {
  const props = { workOrders: [], currentDate: new Date("2026-11-03T12:00:00Z"), onDateChange: vi.fn(), onSelectWorkOrder: vi.fn() };

  const renderView = (extra: { onCreateWorkOrder?: () => void }) =>
    render(
      <QueryClientProvider client={client()}>
        <WorkOrderWorkloadView {...props} {...extra} />
      </QueryClientProvider>
    );

  it("offers New work order when a create handler is passed", () => {
    renderView({ onCreateWorkOrder: vi.fn() });
    expect(screen.getByRole("button", { name: "New work order" })).toBeTruthy();
  });

  it("offers no button and says nothing about creating when no handler is passed", () => {
    renderView({});
    expect(screen.queryByRole("button", { name: "New work order" })).toBeNull();
    expect(screen.getByText("There are no work orders in this facility yet.")).toBeTruthy();
  });
});
