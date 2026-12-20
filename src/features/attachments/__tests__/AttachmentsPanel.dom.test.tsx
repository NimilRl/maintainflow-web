// @vitest-environment jsdom
/** Panel states: empty, error, list, no-permission (no API call), delete confirm, rejected file. */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const h = vi.hoisted(() => ({
  perms: vi.fn(),
  hook: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("@/features/auth/hooks/useCan", () => ({ useEffectivePermissions: h.perms }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: h.toastError } }));
vi.mock("../hooks/useAttachments", async (orig) => ({
  ...(await orig<typeof import("../hooks/useAttachments")>()),
  useAttachments: h.hook,
}));

import { AttachmentsPanel } from "../components/AttachmentsPanel";

const base = () => ({
  attachments: [] as unknown[],
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
  uploadFile: vi.fn().mockResolvedValue(undefined),
  getDownloadUrl: vi.fn().mockResolvedValue("/uploads/x.png"),
  deleteAttachment: vi.fn().mockResolvedValue(undefined),
  isDeleting: false,
});

const photo = { id: "a1", fileName: "leak.png", fileType: "image/png", fileSizeBytes: 2 * 1024 * 1024, ownerType: "work_order", ownerId: "wo-1", createdAt: "2026-01-02T00:00:00Z", downloadUrl: "/uploads/leak.png", uploader: { id: "u", firstName: "Sam", lastName: "Rivera" } };
const pdf = { ...photo, id: "a2", fileName: "manual.pdf", fileType: "application/pdf", downloadUrl: undefined };

function mount() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AttachmentsPanel ownerType="work_order" ownerId="wo-1" />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  h.perms.mockReturnValue({ keys: new Set(["attachments.manage"]), ready: true });
  h.hook.mockReturnValue(base());
});
afterEach(cleanup);

describe("AttachmentsPanel", () => {
  it("shows a loading skeleton", () => {
    h.hook.mockReturnValue({ ...base(), isLoading: true });
    mount();
    expect(screen.getByTestId("attachments-loading")).toBeTruthy();
  });

  it("empty state with an upload CTA", () => {
    mount();
    expect(screen.getByText("No attachments yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Upload a file/ })).toBeTruthy();
  });

  it("error state with retry", () => {
    const refetch = vi.fn();
    h.hook.mockReturnValue({ ...base(), isError: true, refetch });
    mount();
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(refetch).toHaveBeenCalled();
  });

  it("lists attachments with name, size and uploader", () => {
    h.hook.mockReturnValue({ ...base(), attachments: [photo, pdf] });
    mount();
    expect(screen.getAllByTestId("attachment-row")).toHaveLength(2);
    expect(screen.getAllByText("leak.png").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2\.0 MB · Sam Rivera/)).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Open manual.pdf" })).toBeTruthy();
  });

  it("clicking an image thumbnail opens the preview dialog", async () => {
    h.hook.mockReturnValue({ ...base(), attachments: [photo] });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Preview leak.png" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
  });

  it("no permission: calm message, and the list hook is disabled (no API call)", () => {
    h.perms.mockReturnValue({ keys: new Set(["work_orders.read"]), ready: true });
    mount();
    expect(screen.getByText("You don't have access to attachments")).toBeTruthy();
    expect(h.hook).toHaveBeenCalledWith("work_order", "wo-1", { enabled: false });
    expect(screen.queryByRole("button", { name: /Upload/ })).toBeNull();
  });

  it("delete asks for confirmation, then deletes", async () => {
    const deleteAttachment = vi.fn().mockResolvedValue(undefined);
    h.hook.mockReturnValue({ ...base(), attachments: [pdf], deleteAttachment });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Delete manual.pdf" }));
    expect(deleteAttachment).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteAttachment).toHaveBeenCalledWith("a2"));
  });

  it("rejects an unsupported file with a toast and never uploads it", () => {
    const uploadFile = vi.fn();
    h.hook.mockReturnValue({ ...base(), uploadFile });
    mount();
    const input = screen.getByTestId("attachments-input");
    fireEvent.change(input, { target: { files: [new File(["x"], "virus.exe", { type: "application/x-msdownload" })] } });
    expect(h.toastError).toHaveBeenCalled();
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it("uploads several files, shows a failed one with Retry, and retry succeeds", async () => {
    const uploadFile = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(undefined);
    h.hook.mockReturnValue({ ...base(), uploadFile });
    mount();
    fireEvent.change(screen.getByTestId("attachments-input"), {
      target: { files: [new File(["1"], "a.png", { type: "image/png" }), new File(["2"], "b.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(screen.getAllByTestId("upload-item")).toHaveLength(1)); // a.png done, b.png failed
    expect(screen.getByText(/Upload failed/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Retry/ }));
    await waitFor(() => expect(screen.queryAllByTestId("upload-item")).toHaveLength(0));
    expect(uploadFile).toHaveBeenCalledTimes(3);
  });
});
