// @vitest-environment jsdom
/** Multipart upload hook: FormData call shape, validation, error path. Network is mocked. */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const auth = { accessToken: "at-test", refreshToken: "rt-test", userId: "u-1", isLoading: false, setTokens: vi.fn(), logout: vi.fn() };
vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => auth } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => ({ activeSiteId: "site-1" }) } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { useAttachments, validateAttachmentFile, MAX_ATTACHMENT_BYTES, ATTACHMENT_ACCEPT } from "../hooks/useAttachments";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type });

let fetchMock: ReturnType<typeof vi.fn>;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

beforeEach(() => {
  fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    init?.method === "POST" ? json(201, { id: "att-1" }) : json(200, { data: [] })
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("validateAttachmentFile", () => {
  it("accepts the allowed types", () => {
    for (const t of ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/quicktime", "application/pdf", "application/msword"]) {
      expect(validateAttachmentFile(file("a", t))).toBeNull();
    }
    expect(validateAttachmentFile(file("a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))).toBeNull();
  });
  it("rejects an unsupported type with a friendly message", () => {
    expect(validateAttachmentFile(file("run.exe", "application/x-msdownload"))).toMatch(/run\.exe.*isn't supported/);
  });
  it("rejects files over 50 MB, accepts exactly 50 MB", () => {
    const big = file("big.png", "image/png");
    Object.defineProperty(big, "size", { value: MAX_ATTACHMENT_BYTES + 1 });
    expect(validateAttachmentFile(big)).toMatch(/larger than 50 MB/);
    const edge = file("edge.png", "image/png");
    Object.defineProperty(edge, "size", { value: MAX_ATTACHMENT_BYTES });
    expect(validateAttachmentFile(edge)).toBeNull();
  });
  it("accept string lists the allowed types", () => {
    expect(ATTACHMENT_ACCEPT).toContain("image/png");
    expect(ATTACHMENT_ACCEPT).toContain("application/pdf");
  });
});

describe("useAttachments", () => {
  it("uploads multipart: POST /attachments/:ownerType/:ownerId with FormData field 'file' and no JSON Content-Type", async () => {
    const { result } = renderHook(() => useAttachments("work_order", "wo-1"), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const f = file("photo.png", "image/png", 123);
    await result.current.uploadFile(f);

    const post = fetchMock.mock.calls.find((c) => (c[1] as RequestInit)?.method === "POST")!;
    expect(String(post[0])).toContain("/attachments/work_order/wo-1");
    const init = post[1] as RequestInit;
    expect(init.body).toBeInstanceOf(FormData);
    const sent = (init.body as FormData).get("file") as File;
    expect(sent.name).toBe("photo.png");
    expect(sent.size).toBe(123);
    const headers = init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBeUndefined(); // the browser adds multipart + boundary
    expect(headers.Authorization).toBe("Bearer at-test");
    expect(headers["X-Site-Id"]).toBe("site-1");
  });

  it("refetches the list after a successful upload", async () => {
    const { result } = renderHook(() => useAttachments("asset", "a-1"), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const gets = () => fetchMock.mock.calls.filter((c) => !(c[1] as RequestInit)?.method || (c[1] as RequestInit).method === "GET").length;
    const before = gets();
    await result.current.uploadFile(file("a.pdf", "application/pdf"));
    await waitFor(() => expect(gets()).toBeGreaterThan(before));
  });

  it("error path: a server rejection makes uploadFile throw", async () => {
    fetchMock.mockImplementation(async (_u: string, init?: RequestInit) =>
      init?.method === "POST" ? json(413, { error: { code: "PAYLOAD_TOO_LARGE", message: "too big" } }) : json(200, { data: [] })
    );
    const { result } = renderHook(() => useAttachments("part", "p-1"), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await expect(result.current.uploadFile(file("a.png", "image/png"))).rejects.toMatchObject({ status: 413 });
  });

  it("makes no request when disabled", async () => {
    renderHook(() => useAttachments("work_order", "wo-1", { enabled: false }), { wrapper });
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("getDownloadUrl returns a relative local-driver URL as is", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes("download-url") ? json(200, { data: { downloadUrl: "/uploads/x.png" } }) : json(200, { data: [] })
    );
    const { result } = renderHook(() => useAttachments("work_order", "wo-1"), { wrapper });
    await expect(result.current.getDownloadUrl("att-1")).resolves.toBe("/uploads/x.png");
  });
});
