/**
 * @description Chat attachment request shapes, asserted EXACTLY: presign, PUT (returned headers only, no bearer),
 * confirm, and send (attachmentKeys pass through; omitted when there are none; empty body allowed).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import { messagesClient } from "../client";
import { uploadChatAttachment } from "../attachmentUpload";

const CID = "8d89fcf8-7a8d-438b-a1cc-71217a4c4b4b";
type Call = { url: string; init: RequestInit };
let calls: Call[];

function ok(data: unknown, status = 200) {
  return Promise.resolve({ ok: true, status, json: () => Promise.resolve({ data }), text: () => Promise.resolve("") });
}

beforeEach(() => {
  calls = [];
  useAuthStore.setState({ accessToken: "t0k", refreshToken: "r", userId: "u1", user: { id: "u1", tenantId: "t1" } as never, isAuthenticated: true });
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init: RequestInit = {}) => {
      calls.push({ url: String(url), init });
      if (String(url).endsWith("/messages/attachments/presign"))
        return ok({ uploadUrl: "https://files.example.com/api/backend/v1/messages/attachments/upload", key: "t/messages/c/abc-a.png", expiresInSeconds: 900, method: "PUT", headers: { "Content-Type": "image/png" } });
      if (String(url).includes("/messages/attachments/upload")) return Promise.resolve({ ok: true, status: 200 });
      if (String(url).endsWith("/messages/attachments/confirm"))
        return ok({ key: "t/messages/c/abc-a.png", fileUrl: "x", downloadUrl: "y", fileSizeBytes: 3, fileType: "image/png", confirmed: true });
      return ok({ id: "m1", conversationId: CID, body: "", attachments: [] }, 201);
    })
  );
});
afterEach(() => vi.unstubAllGlobals());

const body = (c: Call) => JSON.parse(String(c.init.body));

describe("chat attachment upload", () => {
  it("presign body is {conversationId, fileName, fileType, fileSizeBytes}", async () => {
    await messagesClient.presignAttachment({ conversationId: CID, fileName: "a.png", fileType: "image/png", fileSizeBytes: 3 });
    expect(body(calls[0])).toEqual({ conversationId: CID, fileName: "a.png", fileType: "image/png", fileSizeBytes: 3 });
  });

  it("confirm body is {conversationId, key, fileType, fileSizeBytes}", async () => {
    await messagesClient.confirmAttachment({ conversationId: CID, key: "k1", fileType: "application/pdf", fileSizeBytes: 193 });
    expect(body(calls[0])).toEqual({ conversationId: CID, key: "k1", fileType: "application/pdf", fileSizeBytes: 193 });
  });

  it("uploadChatAttachment: presign -> PUT with only the returned headers (no bearer) -> confirm", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "a.png", { type: "image/png" });
    const res = await uploadChatAttachment(CID, file);
    expect(calls[0].url.endsWith("/messages/attachments/presign")).toBe(true);
    expect(calls[1].url).toBe("https://files.example.com/api/backend/v1/messages/attachments/upload");
    expect(calls[2].url.endsWith("/messages/attachments/confirm")).toBe(true);
    expect(calls).toHaveLength(3);
    const put = calls[1];
    expect(put.init.method).toBe("PUT");
    expect(put.init.headers).toEqual({ "Content-Type": "image/png" }); // no Authorization
    expect(put.init.body).toBe(file);
    expect(body(calls[0])).toEqual({ conversationId: CID, fileName: "a.png", fileType: "image/png", fileSizeBytes: 3 });
    expect(body(calls[2])).toEqual({ conversationId: CID, key: "t/messages/c/abc-a.png", fileType: "image/png", fileSizeBytes: 3 });
    expect(res.key).toBe("t/messages/c/abc-a.png");
  });

  it("a failed PUT throws and never confirms", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation((url: string, init: RequestInit = {}) => {
      calls.push({ url: String(url), init });
      if (String(url).endsWith("/presign")) return ok({ uploadUrl: "https://files.example.com/up", key: "k", expiresInSeconds: 900, method: "PUT", headers: {} });
      return Promise.resolve({ ok: false, status: 403 });
    });
    await expect(uploadChatAttachment(CID, new File(["x"], "a.png", { type: "image/png" }))).rejects.toThrow(/403/);
    expect(calls.some((c) => c.url.endsWith("/confirm"))).toBe(false);
  });
});

describe("sendMessage attachmentKeys", () => {
  it("passes attachmentKeys through, and allows an empty body", async () => {
    await messagesClient.sendMessage(CID, { clientMessageId: "c1", body: "", attachmentKeys: ["k1", "k2"] });
    expect(calls[0].url.endsWith(`/conversations/${CID}/messages`)).toBe(true);
    expect(body(calls[0])).toEqual({ clientMessageId: "c1", body: "", parentMessageId: null, attachmentKeys: ["k1", "k2"] });
  });

  it("leaves attachmentKeys out of a plain text send", async () => {
    await messagesClient.sendMessage(CID, { clientMessageId: "c2", body: "hi" });
    expect(body(calls[0])).toEqual({ clientMessageId: "c2", body: "hi", parentMessageId: null });
  });
});
