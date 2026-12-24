/**
 * @vitest-environment jsdom
 * @description Composer attachment states (chips, uploading blocks Send, attachment-only send, failed -> retry,
 * remove, 10-file cap, drop overlay, paste image) and bubble rendering (image grid + preview, doc row + download,
 * expired URL refetch). useSendMessage keeps attachmentKeys on retry.
 */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const h = vi.hoisted(() => ({ upload: vi.fn(), getUrl: vi.fn(), send: vi.fn(), toastError: vi.fn(), download: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: h.toastError } }));
vi.mock("@/stores/authStore", () => {
  const state = { user: { id: "u1", tenantId: "t1", firstName: "Sam", lastName: "R", accountType: "Technician" } };
  const useAuthStore = Object.assign(() => state, { getState: () => state, setState: vi.fn() });
  return { useAuthStore };
});
vi.mock("@/features/auth/hooks/useCan", () => ({ useCan: () => true, useEffectivePermissions: () => ({ keys: null, ready: true }) }));
vi.mock("../realtime", () => ({ messagesRealtime: { startTyping: vi.fn(), stopTyping: vi.fn() } }));
vi.mock("../attachmentUpload", () => ({ uploadChatAttachment: h.upload }));
vi.mock("../client", async (orig) => ({
  ...(await orig<typeof import("../client")>()),
  messagesClient: { getAttachmentUrl: h.getUrl, sendMessage: h.send },
}));
vi.mock("@/features/attachments/components/AttachmentsPanel", async (orig) => ({
  ...(await orig<typeof import("@/features/attachments/components/AttachmentsPanel")>()),
  triggerDownload: h.download,
}));

import { MessageComposer } from "../components/MessageComposer";
import { MessageBubble } from "../components/MessageBubble";
import { useSendMessage } from "../hooks/useSendMessage";
import type { Message, MessageAttachment } from "../types";

const png = (n = "a.png") => new File(["x"], n, { type: "image/png" });
const pdf = (n = "m.pdf") => new File(["x"], n, { type: "application/pdf" });
const input = () => screen.getByTestId("composer-file-input");
const sendBtn = () => document.querySelector<HTMLButtonElement>("[data-slot='message-composer-send']")!;
const pick = (...files: File[]) => fireEvent.change(input(), { target: { files } });

function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const promise = new Promise<T>((a, b) => ((resolve = a), (reject = b)));
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
  h.upload.mockImplementation(async (_c: string, f: File) => ({ key: `key-${f.name}`, fileType: f.type, fileSizeBytes: f.size, fileName: f.name }));
});
afterEach(cleanup);

describe("composer attachments", () => {
  const mount = (onSend = vi.fn()) => {
    render(<MessageComposer conversationId="c1" onSend={onSend} />);
    return onSend;
  };

  it("shows a chip per file, with a thumbnail for images and an icon for documents", async () => {
    mount();
    pick(png(), pdf());
    expect(screen.getAllByTestId("composer-chip")).toHaveLength(2);
    expect(document.querySelector("[data-testid='composer-chip'] img")).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText(/Ready/)).toHaveLength(2));
  });

  it("Send is disabled while uploading, then an attachment-only message sends with keys and empty body", async () => {
    const d = deferred<{ key: string; fileType: string; fileSizeBytes: number; fileName: string }>();
    h.upload.mockReturnValueOnce(d.promise);
    const onSend = mount();
    pick(png());
    expect(screen.getByText(/Uploading/)).toBeTruthy();
    expect(sendBtn().disabled).toBe(true);
    await act(async () => d.resolve({ key: "key-a.png", fileType: "image/png", fileSizeBytes: 1, fileName: "a.png" }));
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.click(sendBtn());
    await waitFor(() => expect(onSend).toHaveBeenCalled());
    const arg = onSend.mock.calls[0][0];
    expect(arg.body).toBe("");
    expect(arg.attachmentKeys).toEqual(["key-a.png"]);
    expect(arg.attachments[0]).toMatchObject({ fileName: "a.png", fileType: "image/png", thumbnailUrl: "blob:preview" });
    await waitFor(() => expect(screen.queryAllByTestId("composer-chip")).toHaveLength(0));
  });

  it("failed upload shows Retry and blocks Send; retry succeeds; remove drops the chip", async () => {
    h.upload.mockRejectedValueOnce(new Error("boom"));
    mount();
    pick(png());
    await waitFor(() => expect(screen.getByText(/Upload failed: boom/)).toBeTruthy());
    expect(sendBtn().disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Retry a.png" }));
    await waitFor(() => expect(screen.getByText(/Ready/)).toBeTruthy());
    expect(sendBtn().disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Remove a.png" }));
    expect(screen.queryAllByTestId("composer-chip")).toHaveLength(0);
    expect(sendBtn().disabled).toBe(true);
  });

  it("rejects unsupported files with a toast and caps at 10 files", () => {
    mount();
    pick(new File(["x"], "v.exe", { type: "application/x-msdownload" }));
    expect(h.toastError).toHaveBeenCalled();
    expect(screen.queryAllByTestId("composer-chip")).toHaveLength(0);
    pick(...Array.from({ length: 12 }, (_, i) => png(`p${i}.png`)));
    expect(screen.getAllByTestId("composer-chip")).toHaveLength(10);
    expect(h.upload).toHaveBeenCalledTimes(10);
    expect((screen.getByRole("button", { name: "Attach files" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("drag over shows the drop overlay and dropping adds files", () => {
    mount();
    const box = screen.getByTestId("message-composer");
    fireEvent.dragOver(box, { dataTransfer: { types: ["Files"], files: [] } });
    expect(screen.getByText("Drop to attach")).toBeTruthy();
    fireEvent.drop(box, { dataTransfer: { types: ["Files"], files: [png("d.png")] } });
    expect(screen.queryByText("Drop to attach")).toBeNull();
    expect(screen.getAllByTestId("composer-chip")).toHaveLength(1);
  });

  it("pasting an image attaches it", () => {
    mount();
    const ta = document.querySelector("[data-slot='message-composer-textarea']")!;
    fireEvent.paste(ta, { clipboardData: { files: [png("pasted.png")], types: ["Files"] } });
    expect(screen.getAllByTestId("composer-chip")).toHaveLength(1);
  });

  it("attach button opens the picker, which accepts images and documents", () => {
    mount();
    expect(input().getAttribute("accept")).toContain("image/png");
    expect(input().getAttribute("accept")).toContain("application/pdf");
    expect(screen.getByRole("button", { name: "Attach files" })).toBeTruthy();
  });
});

const att = (o: Partial<MessageAttachment> = {}): MessageAttachment => ({
  id: "a1", fileName: "leak.png", fileType: "image/png", fileSizeBytes: 2048, downloadUrl: "https://x/api/backend/v1/messages/attachments/a1/download", thumbnailUrl: "https://x/api/backend/v1/messages/attachments/a1/download", ...o,
});
const msg = (attachments: MessageAttachment[], body = ""): Message => ({
  id: "m1", conversationId: "c1", type: "text", body, sender: { id: "u2", firstName: "Ann", lastName: "B" }, attachments, mentions: [], reactions: [],
  isEdited: false, editedAt: null, isDeleted: false, deletedAt: null, createdAt: "2026-12-24T10:00:00Z", updatedAt: "2026-12-24T10:00:00Z", status: "sent",
});

describe("message bubble attachments", () => {
  it("renders images as a thumbnail grid and opens a preview dialog with Download and Close", async () => {
    render(<MessageBubble message={msg([att(), att({ id: "a2", fileName: "pump.png" })])} isSelf={false} showSender />);
    expect(screen.getAllByTestId("message-image-tile")).toHaveLength(2);
    h.getUrl.mockResolvedValue({ data: { id: "a1", downloadUrl: "https://x/fresh", expiresInSeconds: 900 } });
    fireEvent.click(screen.getByRole("button", { name: "Preview leak.png" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toMatch(/Download/);
    expect(dialog.textContent).toMatch(/Close/);
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(h.download).toHaveBeenCalledWith("https://x/fresh", "leak.png"));
  });

  it("renders a document row with type badge, name, size and a Download that refetches the URL", async () => {
    h.getUrl.mockResolvedValue({ data: { id: "d1", downloadUrl: "https://x/new", expiresInSeconds: 900 } });
    render(<MessageBubble message={msg([att({ id: "d1", fileName: "manual.pdf", fileType: "application/pdf", fileSizeBytes: 193, thumbnailUrl: null })])} isSelf showSender={false} />);
    expect(screen.getByTestId("message-type-badge").textContent).toBe("PDF");
    expect(screen.getByText("manual.pdf")).toBeTruthy();
    expect(screen.getByText("193 B")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download manual.pdf" }));
    await waitFor(() => expect(h.download).toHaveBeenCalledWith("https://x/new", "manual.pdf"));
    expect(h.getUrl).toHaveBeenCalledWith("d1");
  });

  it("an image that fails to load refetches /messages/attachments/:id/url once and uses the new URL", async () => {
    h.getUrl.mockResolvedValue({ data: { id: "a1", downloadUrl: "https://x/refreshed", expiresInSeconds: 900 } });
    render(<MessageBubble message={msg([att()])} isSelf={false} showSender />);
    fireEvent.error(document.querySelector("[data-testid='message-image-tile'] img")!);
    await waitFor(() => expect(document.querySelector("[data-testid='message-image-tile'] img")?.getAttribute("src")).toBe("https://x/refreshed"));
    expect(h.getUrl).toHaveBeenCalledTimes(1);
  });

  it("a relative/non-absolute URL is never requested: a fresh signed URL is fetched instead", async () => {
    h.getUrl.mockResolvedValue({ data: { id: "a1", downloadUrl: "https://x/signed", expiresInSeconds: 900 } });
    render(<MessageBubble message={msg([att({ downloadUrl: "/messages/tenant/key.png", thumbnailUrl: "/messages/tenant/key.png" })])} isSelf={false} showSender />);
    await waitFor(() => expect(document.querySelector("[data-testid='message-image-tile'] img")?.getAttribute("src")).toBe("https://x/signed"));
    expect(h.getUrl).toHaveBeenCalledWith("a1");
  });

  it("shows tap-to-retry when the freshly signed URL also fails to load", async () => {
    h.getUrl.mockResolvedValue({ data: { id: "a1", downloadUrl: "https://x/signed", expiresInSeconds: 900 } });
    render(<MessageBubble message={msg([att({ downloadUrl: "https://x/expired", thumbnailUrl: null })])} isSelf={false} showSender />);
    const img = () => document.querySelector("[data-testid='message-image-tile'] img")!;
    fireEvent.error(img());
    await waitFor(() => expect(img().getAttribute("src")).toBe("https://x/signed"));
    fireEvent.error(img());
    await waitFor(() => expect(document.querySelector("[data-testid='message-image-tile']")?.textContent).toContain("tap to retry"));
  });

  it("attachment-only message renders no empty body paragraph", () => {
    render(<MessageBubble message={msg([att()])} isSelf={false} showSender />);
    expect(document.querySelector("[data-slot='message-bubble-body']")).toBeNull();
  });
});

describe("useSendMessage keeps attachmentKeys", () => {
  it("send and retry both post attachmentKeys with the same clientMessageId", async () => {
    h.send.mockRejectedValueOnce(new Error("net")).mockResolvedValueOnce({ data: msg([]) });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const { result } = renderHook(() => useSendMessage("c1"), { wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
    await act(async () => { await result.current.send({ body: "", attachmentKeys: ["k1"], clientMessageId: "cm1" }).catch(() => {}); });
    expect(h.send).toHaveBeenLastCalledWith("c1", expect.objectContaining({ clientMessageId: "cm1", body: "", attachmentKeys: ["k1"] }));
    await act(async () => { await result.current.retry({ ...msg([]), id: "cm1", clientMessageId: "cm1", attachmentKeys: ["k1"], status: "failed" }); });
    expect(h.send).toHaveBeenLastCalledWith("c1", expect.objectContaining({ clientMessageId: "cm1", attachmentKeys: ["k1"] }));
  });
});
