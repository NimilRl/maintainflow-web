/**
 * @vitest-environment jsdom
 * @description Effective permissions on Messages: no messages.read -> no-access state and ZERO Messages API
 * calls or websocket connection (real route composition, mocked network); no messages.send -> composer
 * disabled with an explanation. Unknown changes nothing. (Channel management: messagesChannels.dom.test.tsx.)
 */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MessagesGate } from "../components/MessagesGate";
import { MessagesAccessGate } from "../components/MessagesAccessGate";
import { MessagesShell } from "../components/MessagesShell";
import { MessageComposer } from "../components/MessageComposer";
import { messagesRealtime } from "../realtime";
import { installMeFetch, signIn, type MeReply } from "@/features/auth/__tests__/meFetchStub";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/messages",
}));

function client() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function Routes() {
  // Same composition as src/app/(app)/messages/page.tsx
  return (
    <MessagesGate>
      <MessagesAccessGate>
        <MessagesShell />
      </MessagesAccessGate>
    </MessagesGate>
  );
}

const originalFlag = process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
beforeEach(() => {
  process.env.NEXT_PUBLIC_MESSAGES_ENABLED = "true";
  vi.unstubAllGlobals();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (originalFlag === undefined) delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
  else process.env.NEXT_PUBLIC_MESSAGES_ENABLED = originalFlag;
});

function mount(replies: Record<string, MeReply>) {
  const net = installMeFetch(replies);
  signIn("technician", "site-a");
  const connect = vi.spyOn(messagesRealtime, "connect").mockImplementation(() => {});
  render(
    <QueryClientProvider client={client()}>
      <Routes />
    </QueryClientProvider>
  );
  return { net, connect };
}

describe("Messages routes: messages.read", () => {
  it("known without messages.read: shows the no-access state, makes no Messages API call, opens no websocket", async () => {
    const { net, connect } = mount({ "site-a": { status: 200, activePermissions: ["work_orders.read"] } });
    await waitFor(() => expect(screen.getByText("You don't have access to Messages")).toBeTruthy());
    expect(screen.getByText("Ask your administrator.")).toBeTruthy();
    // let any stray effect/query run
    await new Promise((r) => setTimeout(r, 50));
    expect(net.otherCalls()).toEqual([]);
    expect(connect).not.toHaveBeenCalled();
  });

  it("known with messages.read: mounts the shell, which does call the conversations API and connect", async () => {
    const { net, connect } = mount({ "site-a": { status: 200, activePermissions: ["messages.read"] } });
    await waitFor(() => expect(net.otherCalls().length).toBeGreaterThan(0));
    expect(connect).toHaveBeenCalled();
    expect(screen.queryByText("You don't have access to Messages")).toBeNull();
  });

  it("unknown (server sends no list): behaves as before, the shell mounts", async () => {
    const { net, connect } = mount({ "site-a": { status: 200 } });
    await waitFor(() => expect(net.otherCalls().length).toBeGreaterThan(0));
    expect(connect).toHaveBeenCalled();
    expect(screen.queryByText("You don't have access to Messages")).toBeNull();
  });
});

describe("Composer: messages.send", () => {
  async function renderComposer(reply: MeReply) {
    installMeFetch({ "site-a": reply });
    signIn("technician", "site-a");
    render(
      <QueryClientProvider client={client()}>
        <MessageComposer conversationId="c1" onSend={vi.fn()} />
      </QueryClientProvider>
    );
    // let /auth/me settle
    await new Promise((r) => setTimeout(r, 50));
  }
  const textarea = () => document.querySelector<HTMLTextAreaElement>("[data-slot='message-composer-textarea']")!;
  const sendBtn = () => document.querySelector<HTMLButtonElement>("[data-slot='message-composer-send']")!;

  it("known without messages.send: textarea and send are disabled and the reason is shown", async () => {
    await renderComposer({ status: 200, activePermissions: ["messages.read"] });
    await waitFor(() => expect(textarea().disabled).toBe(true));
    expect(sendBtn().disabled).toBe(true);
    expect(document.querySelector("[data-slot='message-composer-locked']")?.textContent).toContain(
      "you can't send messages"
    );
  });

  it("known with messages.send: enabled, no explanation", async () => {
    await renderComposer({ status: 200, activePermissions: ["messages.read", "messages.send"] });
    expect(textarea().disabled).toBe(false);
    expect(document.querySelector("[data-slot='message-composer-locked']")).toBeNull();
  });

  it("unknown: enabled, no explanation", async () => {
    await renderComposer({ status: 200 });
    expect(textarea().disabled).toBe(false);
    expect(document.querySelector("[data-slot='message-composer-locked']")).toBeNull();
  });
});
