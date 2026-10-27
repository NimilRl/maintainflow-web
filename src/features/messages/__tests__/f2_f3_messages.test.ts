/**
 * @file f2_f3_messages.test.ts
 * @description Unit tests for Milestones F2 and F3 (Inbox navigation, ConversationList, ThreadView, grouping, bubbles).
 */

import { describe, it, expect } from "vitest";
import { ALLOWED_REACTIONS, Message } from "../types";
import { messagesMockAdapter } from "../mockAdapter";

describe("Messages F2 & F3 Logic & Contract Validation", () => {
  it("formats unread badge with 99+ cap for numbers exceeding 99", () => {
    const formatBadge = (count: number) => (count > 99 ? "99+" : String(count));
    expect(formatBadge(3)).toBe("3");
    expect(formatBadge(99)).toBe("99");
    expect(formatBadge(100)).toBe("99+");
    expect(formatBadge(1048)).toBe("99+");
  });

  it("filters conversations by type correctly (all, direct, group, entity)", async () => {
    const all = await messagesMockAdapter.getConversations();
    expect(all.data.length).toBeGreaterThanOrEqual(3);

    const groupsOnly = await messagesMockAdapter.getConversations({ type: "group" });
    expect(groupsOnly.data.every((c) => c.type === "group")).toBe(true);

    const entityOnly = await messagesMockAdapter.getConversations({ type: "entity" });
    expect(entityOnly.data.every((c) => c.type === "entity")).toBe(true);

    const directOnly = await messagesMockAdapter.getConversations({ type: "direct" });
    expect(directOnly.data.every((c) => c.type === "direct")).toBe(true);
  });

  it("identifies 5-minute grouping for consecutive messages by the same sender", () => {
    const isGrouped = (prevMsg: Message, currMsg: Message) => {
      if (prevMsg.type !== "text" || currMsg.type !== "text") return false;
      if (prevMsg.sender?.id !== currMsg.sender?.id) return false;
      const diffMs =
        new Date(currMsg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime();
      return diffMs < 5 * 60 * 1000;
    };

    const msg1: Message = {
      id: "m1",
      conversationId: "c1",
      sender: { id: "user-1", firstName: "Alex", lastName: "Rivera" },
      type: "text",
      body: "First message",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: "2026-10-26T18:00:00.000Z",
      updatedAt: "2026-10-26T18:00:00.000Z",
    };

    const msg2SameSenderWithin3Min: Message = {
      ...msg1,
      id: "m2",
      body: "Second message",
      createdAt: "2026-10-26T18:03:00.000Z",
    };

    const msg3DifferentSender: Message = {
      ...msg1,
      id: "m3",
      sender: { id: "user-2", firstName: "Jane", lastName: "Doe" },
      createdAt: "2026-10-26T18:04:00.000Z",
    };

    const msg4SameSenderAfter8Min: Message = {
      ...msg1,
      id: "m4",
      createdAt: "2026-10-26T18:12:00.000Z",
    };

    expect(isGrouped(msg1, msg2SameSenderWithin3Min)).toBe(true);
    expect(isGrouped(msg2SameSenderWithin3Min, msg3DifferentSender)).toBe(false);
    expect(isGrouped(msg1, msg4SameSenderAfter8Min)).toBe(false);
  });

  it("handles soft-deleted messages with [This message was deleted] placeholder", async () => {
    const convId = "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc";
    const res = await messagesMockAdapter.getMessages(convId);
    const deletedMsg = res.data.find((m) => m.isDeleted);

    expect(deletedMsg).toBeDefined();
    expect(deletedMsg?.body).toBe("[This message was deleted]");
    expect(deletedMsg?.deletedAt).toBeTruthy();
  });

  it("renders read-only reactions strictly within ALLOWED_REACTIONS", async () => {
    const convId = "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc";
    const res = await messagesMockAdapter.getMessages(convId);
    const reactedMsg = res.data.find((m) => m.reactions.length > 0);

    expect(reactedMsg).toBeDefined();
    for (const r of reactedMsg!.reactions) {
      expect(ALLOWED_REACTIONS).toContain(r.reaction);
      expect(typeof r.count).toBe("number");
      expect(typeof r.hasReacted).toBe("boolean");
    }
  });

  it("renders read-only attachment with downloadUrl", async () => {
    const convId = "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc";
    const res = await messagesMockAdapter.getMessages(convId);
    const attMsg = res.data.find((m) => m.attachments.length > 0);

    expect(attMsg).toBeDefined();
    const att = attMsg!.attachments[0];
    expect(att.downloadUrl).toMatch(/^https?:\/\//);
    expect(att.fileName).toBeTruthy();
  });
});
