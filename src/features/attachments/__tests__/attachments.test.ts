/**
 * Unit tests for attachments API functions.
 * Tests the 3-step presigned upload flow and delete at the HTTP layer.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = {
  accessToken: "at-test",
  refreshToken: "rt-test",
  userId: "u-1",
  setTokens: vi.fn(),
  logout: vi.fn(),
};
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({
  useAuthStore: { getState: () => mockAuthState },
}));
vi.mock("@/stores/siteStore", () => ({
  useSiteStore: { getState: () => mockSiteState },
}));

import {
  attachmentsControllerGetPresignedUrl,
  attachmentsControllerConfirmUpload,
  attachmentsControllerDeleteAttachment,
} from "@/lib/api/generated/attachments/attachments";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const PRESIGNED_RESPONSE = {
  data: {
    uploadUrl: "https://s3.example.com/bucket/key?sig=abc",
    key: "tenant-1/work_order/wo-1/uuid-file.pdf",
    expiresInSeconds: 900,
    method: "PUT",
    headers: { "x-amz-acl": "private" },
  },
};

const ATTACHMENT_RESPONSE = {
  id: "att-1",
  fileName: "report.pdf",
  fileType: "application/pdf",
  fileSizeBytes: 1024,
  key: "tenant-1/work_order/wo-1/uuid-file.pdf",
  ownerType: "work_order",
  ownerId: "wo-1",
  createdAt: "2025-01-01T00:00:00Z",
};

// ─── getPresignedUrl ──────────────────────────────────────────────────────────

describe("attachmentsControllerGetPresignedUrl", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, PRESIGNED_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/attachments/presigned-url with correct payload", async () => {
    const res = await attachmentsControllerGetPresignedUrl({
      fileName: "report.pdf",
      fileType: "application/pdf" as never,
      size: 1024,
      ownerType: "work_order",
      ownerId: "wo-1",
    });

    const fetchMock = vi.mocked(globalThis.fetch);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/attachments/presigned-url");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body as string);
    expect(body.ownerType).toBe("work_order");
    expect(body.ownerId).toBe("wo-1");
    expect((res as unknown as typeof PRESIGNED_RESPONSE).data.uploadUrl).toContain("s3.example.com");
  });
});

// ─── confirmUpload ────────────────────────────────────────────────────────────

describe("attachmentsControllerConfirmUpload", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, ATTACHMENT_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/attachments/confirm with key and owner info", async () => {
    await attachmentsControllerConfirmUpload({
      key: "tenant-1/work_order/wo-1/uuid-file.pdf",
      ownerType: "work_order" as never,
      ownerId: "wo-1",
      fileName: "report.pdf",
      fileType: "application/pdf" as never,
      fileSizeBytes: 1024,
    });

    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("/attachments/confirm");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body as string);
    expect(body.key).toBe("tenant-1/work_order/wo-1/uuid-file.pdf");
    expect(body.ownerType).toBe("work_order");
  });
});

// ─── delete ───────────────────────────────────────────────────────────────────

describe("attachmentsControllerDeleteAttachment", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/attachments/:id", async () => {
    await attachmentsControllerDeleteAttachment("att-1");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("/attachments/att-1");
    expect(init.method).toBe("DELETE");
  });
});
