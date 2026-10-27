/**
 * HTTP-layer tests for webhooks API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  webhooksControllerListWebhooks,
  webhooksControllerCreateWebhook,
  webhooksControllerDeleteWebhook,
  webhooksControllerGetDeliveryLogs,
} from "@/lib/api/generated/webhooks/webhooks";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const WEBHOOK = {
  id: "wh-1",
  tenantId: "t1",
  url: "https://example.com/webhooks",
  secret: "wh_sec_abc123",
  events: ["work_order.created"],
  isActive: true,
  description: "Test hook",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

describe("webhooksControllerListWebhooks", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [WEBHOOK] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/webhooks", async () => {
    await webhooksControllerListWebhooks();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/webhooks$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("webhooksControllerCreateWebhook", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: WEBHOOK })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/webhooks with url and events", async () => {
    await webhooksControllerCreateWebhook({
      url: "https://example.com/webhooks",
      events: [["work_order.created"]],
      description: "Test hook",
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/webhooks$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.url).toBe("https://example.com/webhooks");
  });
});

describe("webhooksControllerDeleteWebhook", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/webhooks/:id", async () => {
    await webhooksControllerDeleteWebhook("wh-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/webhooks\/wh-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

describe("webhooksControllerGetDeliveryLogs", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/webhooks/:id/deliveries", async () => {
    await webhooksControllerGetDeliveryLogs("wh-1");
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/webhooks\/wh-1/);
  });
});

import { webhookSchema } from "../types";

describe("webhookSchema", () => {
  it("validates a valid webhook payload", () => {
    const valid = {
      url: "https://api.example.com/webhook",
      events: "work_order.created\nwork_order.completed",
      description: "Notify external webhook",
    };
    const res = webhookSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it("fails if url is invalid or missing", () => {
    const invalid = {
      url: "not-a-url",
      events: "work_order.created",
    };
    const res = webhookSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it("fails if events string is empty", () => {
    const invalid = {
      url: "https://api.example.com/webhook",
      events: "",
    };
    const res = webhookSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });
});


// ─── JOB 6: delivery logs keep a distinct error state ───
import { deliveryLogsView } from "../deliveryLogsState";

describe("deliveryLogsView", () => {
  it("shows loading first", () => {
    expect(deliveryLogsView({ isLoading: true, isError: false, count: 0 })).toBe("loading");
  });
  it("shows an error, not 'No deliveries yet', when the request failed", () => {
    expect(deliveryLogsView({ isLoading: false, isError: true, count: 0 })).toBe("error");
  });
  it("shows empty only for a successful empty list", () => {
    expect(deliveryLogsView({ isLoading: false, isError: false, count: 0 })).toBe("empty");
  });
  it("shows the list when there are deliveries", () => {
    expect(deliveryLogsView({ isLoading: false, isError: false, count: 3 })).toBe("list");
  });
});
