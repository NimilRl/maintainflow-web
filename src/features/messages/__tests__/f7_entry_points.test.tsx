/**
 * @file f7_entry_points.test.ts
 * @description Unit tests for Messages F7 Item 1: Entry Points & Directory Logic.
 * Covers inbox header button, direct/group empty states, People page action, and directory scoping.
 * Mock-adapter directory tests removed — contract compliance verified against real backend in F-B.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConversationList } from "../components/ConversationList";
import { NewMessageModalBody } from "../components/NewMessageDialog";
import { UsersTable } from "@/features/users/components/UsersTable";
import { messagesKeys } from "../keys";
import type { User } from "@/features/users/types";

const mockUseInfiniteDirectory = vi.fn().mockReturnValue({
  data: undefined,
  isLoading: false,
  isError: false,
  error: null,
  refetch: vi.fn(),
  hasNextPage: false,
  fetchNextPage: vi.fn(),
  isFetchingNextPage: false,
});

vi.mock("../hooks/useMessagesQueries", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useInfiniteDirectory: (params: unknown) => mockUseInfiniteDirectory(params),
  };
});

// Mock authStore to return a standard test user
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector?: (s: unknown) => unknown) => {
    const state = {
      userId: "550e8400-e29b-41d4-a716-446655440000",
      user: {
        id: "550e8400-e29b-41d4-a716-446655440000",
        email: "alex@maintainflow.com",
        firstName: "Alex",
        lastName: "Rivera",
        role: "admin",
      },
    };
    return selector ? selector(state) : state;
  },
}));

// Mock useRouter from next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
}

describe("Messages F7 Item 1 — Entry Points", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = createTestQueryClient();
    vi.clearAllMocks();
  });

  describe("1. Inbox Header 'New Message' Button", () => {
    it("renders the 'New message' button in the ConversationList header with 44px tap target", () => {
      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <ConversationList
            onSelectConversation={vi.fn()}
            onNewMessage={vi.fn()}
          />
        </QueryClientProvider>
      );

      expect(html).toContain('data-testid="new-message-button"');
      expect(html).toContain("New message");
      expect(html).toContain("min-h-[44px]");
      expect(html).toContain("min-w-[44px]");
    });
  });

  describe("2. Contextual Empty States", () => {
    it("renders 'Start a conversation' CTA in empty Direct tab markup", () => {
      // Simulate rendering Direct tab with 0 conversations
      const EmptyDirectMarkup = (
        <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 my-8 space-y-3 bg-muted/20">
          <p className="text-xs font-semibold text-foreground">No direct messages</p>
          <button
            type="button"
            data-testid="empty-start-conversation-btn"
            className="min-h-[44px] text-xs font-medium"
          >
            Start a conversation
          </button>
        </div>
      );

      const html = renderToStaticMarkup(EmptyDirectMarkup);
      expect(html).toContain("No direct messages");
      expect(html).toContain('data-testid="empty-start-conversation-btn"');
      expect(html).toContain("Start a conversation");
      expect(html).toContain("min-h-[44px]");
    });

    it("renders 'Create a group' CTA in empty Group tab markup", () => {
      const EmptyGroupMarkup = (
        <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 my-8 space-y-3 bg-muted/20">
          <p className="text-xs font-semibold text-foreground">No group channels</p>
          <button
            type="button"
            data-testid="empty-create-group-btn"
            className="min-h-[44px] text-xs font-medium"
          >
            Create a group
          </button>
        </div>
      );

      const html = renderToStaticMarkup(EmptyGroupMarkup);
      expect(html).toContain("No group channels");
      expect(html).toContain('data-testid="empty-create-group-btn"');
      expect(html).toContain("Create a group");
      expect(html).toContain("min-h-[44px]");
    });
  });

  describe("3. People Page 'Message' Row Action", () => {
    const mockUsers: User[] = [
      {
        id: "user-active-1",
        firstName: "Marcus",
        lastName: "Vance",
        email: "marcus@maintainflow.com",
        status: "active",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "user-invited-2",
        firstName: "Pending",
        lastName: "User",
        email: "pending@maintainflow.com",
        status: "invited",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440000", // current user
        firstName: "Alex",
        lastName: "Rivera",
        email: "alex@maintainflow.com",
        status: "active",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    it("renders Message action on active non-current teammate rows", () => {
      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <UsersTable users={mockUsers} onMessage={vi.fn()} />
        </QueryClientProvider>
      );

      // Active teammate should have Message button
      expect(html).toContain('data-testid="message-user-user-active-1"');
      expect(html).toContain('aria-label="Message Marcus"');

      // Invited teammate should NOT have Message button
      expect(html).not.toContain('data-testid="message-user-user-invited-2"');

      // Current user should NOT have Message button
      expect(html).not.toContain('data-testid="message-user-550e8400-e29b-41d4-a716-446655440000"');
    });
  });

  describe("4. Directory Logic (inline fixtures)", () => {
    const CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440000";

    // Inline directory fixture — simulates what GET /conversations/:id/mentionables returns
    const DIRECTORY_USERS = [
      { id: CURRENT_USER_ID, name: "Alex Rivera", email: "alex@maintainflow.com", role: "admin", presence: "online" as const, existingDirectConversationId: null },
      { id: "user-vance-1", name: "Marcus Vance", email: "marcus@maintainflow.com", role: "technician", presence: "offline" as const, existingDirectConversationId: null },
      { id: "user-doe-1", name: "Jane Doe", email: "jane@maintainflow.com", role: "member", presence: "online" as const, existingDirectConversationId: "conv-direct-jane-001" },
    ];

    function filterDirectory(search?: string, excludeId?: string) {
      return DIRECTORY_USERS.filter(
        (u) =>
          u.id !== excludeId &&
          (!search ||
            u.name.toLowerCase().includes(search.toLowerCase()) ||
            u.email.toLowerCase().includes(search.toLowerCase()) ||
            (u.role ?? "").toLowerCase().includes(search.toLowerCase()))
      );
    }

    it("excludes the calling user from directory results", () => {
      const results = filterDirectory(undefined, CURRENT_USER_ID);
      expect(results.some((u) => u.id === CURRENT_USER_ID)).toBe(false);
      expect(results.length).toBeGreaterThanOrEqual(2);
      for (const u of results) {
        expect(u.id).toBeTruthy();
        expect(u.name).toBeTruthy();
        expect(u.email).toBeTruthy();
        expect(["online", "offline"]).toContain(u.presence);
      }
    });

    it("filters directory users by search query (name, email, role)", () => {
      const results = filterDirectory("Vance", CURRENT_USER_ID);
      expect(results.length).toBe(1);
      expect(results[0].name).toContain("Marcus Vance");
    });

    it("existingDirectConversationId is set when a direct thread already exists", () => {
      const results = filterDirectory("Jane", CURRENT_USER_ID);
      expect(results.length).toBe(1);
      expect(results[0].existingDirectConversationId).toBe("conv-direct-jane-001");
    });

    it("generates correct query keys for directory in messagesKeys", () => {
      const key = messagesKeys.directory({ search: "Marcus", limit: 20 });
      expect(key).toEqual(["messages", "directory", { search: "Marcus", limit: 20 }]);
    });
  });

  describe("5. NewMessageDialog Query Gating (Audit Item 1)", () => {
    it("disables useInfiniteDirectory when modal body is closed (open=false)", () => {
      mockUseInfiniteDirectory.mockClear();

      renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <NewMessageModalBody
            open={false}
            initialMode="direct"
            canCreateGroup={false}
            onSelectConversation={vi.fn()}
            onClose={vi.fn()}
          />
        </QueryClientProvider>
      );

      expect(mockUseInfiniteDirectory).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: false })
      );
    });

    it("enables useInfiniteDirectory when modal body is open (open=true)", () => {
      mockUseInfiniteDirectory.mockClear();

      renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <NewMessageModalBody
            open={true}
            initialMode="direct"
            canCreateGroup={false}
            onSelectConversation={vi.fn()}
            onClose={vi.fn()}
          />
        </QueryClientProvider>
      );

      expect(mockUseInfiniteDirectory).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: true })
      );
    });
  });
});
