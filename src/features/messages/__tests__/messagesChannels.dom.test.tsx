/**
 * @vitest-environment jsdom
 * @description messages.manage_channels: a KNOWN list without it hides group creation (the "Create a group"
 * call to action and the Group tab, even for an admin); a list with it, or an unknown list, keeps the
 * existing role-based behavior. The network is mocked.
 */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConversationList } from "../components/ConversationList";
import { NewMessageDialog } from "../components/NewMessageDialog";
import { installMeFetch, signIn, type MeReply } from "@/features/auth/__tests__/meFetchStub";

vi.mock("../hooks/useMessagesQueries", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const emptyInfinite = {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    isFetchingNextPage: false,
  };
  return {
    ...actual,
    useConversations: () => ({ data: { data: [], meta: { hasNextPage: false } }, isLoading: false, error: null, refetch: vi.fn() }),
    useInfiniteDirectory: () => emptyInfinite,
  };
});

function client() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function settle() {
  await new Promise((r) => setTimeout(r, 50));
}

async function renderList(reply: MeReply) {
  installMeFetch({ "site-a": reply });
  signIn("admin", "site-a");
  render(
    <QueryClientProvider client={client()}>
      <ConversationList onSelectConversation={vi.fn()} onNewMessage={vi.fn()} />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByText("group", { selector: "button" }));
  await settle();
}

describe("Create a group call to action", () => {
  it("is hidden when the list is known and lacks messages.manage_channels", async () => {
    await renderList({ status: 200, activePermissions: ["messages.read", "messages.send"] });
    expect(screen.getByText("No group channels")).toBeTruthy();
    expect(screen.queryByTestId("empty-create-group-btn")).toBeNull();
  });

  it("is shown when the list has the key", async () => {
    await renderList({ status: 200, activePermissions: ["messages.manage_channels"] });
    expect(screen.getByTestId("empty-create-group-btn")).toBeTruthy();
  });

  it("is shown when the list is unknown", async () => {
    await renderList({ status: 200 });
    expect(screen.getByTestId("empty-create-group-btn")).toBeTruthy();
  });
});

describe("New message dialog Group tab", () => {
  async function renderDialog(reply: MeReply) {
    installMeFetch({ "site-a": reply });
    signIn("admin", "site-a");
    render(
      <QueryClientProvider client={client()}>
        <NewMessageDialog open onOpenChange={vi.fn()} initialMode="direct" onSelectConversation={vi.fn()} />
      </QueryClientProvider>
    );
    await settle();
  }

  it("is hidden for an admin when the list is known and lacks the key", async () => {
    await renderDialog({ status: 200, activePermissions: ["messages.read"] });
    await waitFor(() => expect(screen.getByTestId("mode-tab-direct")).toBeTruthy());
    expect(screen.queryByTestId("mode-tab-group")).toBeNull();
  });

  it("is shown for an admin when the list has the key", async () => {
    await renderDialog({ status: 200, activePermissions: ["messages.manage_channels"] });
    await waitFor(() => expect(screen.getByTestId("mode-tab-group")).toBeTruthy());
  });

  it("is shown for an admin when the list is unknown (role check as before)", async () => {
    await renderDialog({ status: 200 });
    await waitFor(() => expect(screen.getByTestId("mode-tab-group")).toBeTruthy());
  });
});
