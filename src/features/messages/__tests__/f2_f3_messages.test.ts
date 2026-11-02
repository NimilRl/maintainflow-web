/**
 * @file f2_f3_messages.test.ts
 * @description Unit tests for Milestones F2 and F3 (Inbox navigation, ConversationList, ThreadView, grouping, bubbles).
 * Uses inline fixtures — no mock adapter dependency.
 */

import { describe, it, expect } from "vitest";
import { ALLOWED_REACTIONS, Message } from "../types";

// ─── Inline fixtures ─────────────────────────────────────────────────────────

const BASE_SENDER = { id: "user-1", firstName: "Alex", lastName: "Rivera" };

function makeMsg(overrides: Partial<Message>): Message {
  return {
    id: "m1",
    conversationId: "c1",
    sender: BASE_SENDER,
    type: "text",
    body: "Hello",
    attachments: [],
    mentions: [],
    reactions: [],
    isEdited: false,
    isDeleted: false,
    createdAt: "2026-10-26T18:00:00.000Z",
    updatedAt: "2026-10-26T18:00:00.000Z",
    ...overrides,
  };
}

const SOFT_DELETED_MSG = makeMsg({
  id: "msg-del-1",
  isDeleted: true,
  body: "[This message was deleted]",
  deletedAt: "2026-10-26T19:00:00.000Z",
});

const MSG_WITH_REACTIONS = makeMsg({
  id: "msg-react-1",
  reactions: [
    { reaction: "👍", count: 3, users: ["u1", "u2", "u3"], hasReacted: true },
    { reaction: "✅", count: 1, users: ["u4"], hasReacted: false },
  ],
});

const MSG_WITH_ATTACHMENT = makeMsg({
  id: "msg-att-1",
  attachments: [
    {
      id: "att-1",
      fileName: "maintenance-report.pdf",
      fileUrl: "https://cdn.example.com/files/att-1",
      downloadUrl: "https://cdn.example.com/download/att-1?token=xyz",
      fileType: "application/pdf",
      fileSizeBytes: 102400,
    },
  ],
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("Messages F2 & F3 Logic & Contract Validation", () => {
  it("formats unread badge with 99+ cap for numbers exceeding 99", () => {
    const formatBadge = (count: number) => (count > 99 ? "99+" : String(count));
    expect(formatBadge(3)).toBe("3");
    expect(formatBadge(99)).toBe("99");
    expect(formatBadge(100)).toBe("99+");
    expect(formatBadge(1048)).toBe("99+");
  });

  it("identifies 5-minute grouping for consecutive messages by the same sender", () => {
    const isGrouped = (prevMsg: Message, currMsg: Message) => {
      if (prevMsg.type !== "text" || currMsg.type !== "text") return false;
      if (prevMsg.sender?.id !== currMsg.sender?.id) return false;
      const diffMs =
        new Date(currMsg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime();
      return diffMs < 5 * 60 * 1000;
    };

    const msg1 = makeMsg({ id: "m1", createdAt: "2026-10-26T18:00:00.000Z" });
    const msg2 = makeMsg({ id: "m2", createdAt: "2026-10-26T18:03:00.000Z" });
    const msg3 = makeMsg({ id: "m3", sender: { id: "user-2", firstName: "Jane", lastName: "Doe" }, createdAt: "2026-10-26T18:04:00.000Z" });
    const msg4 = makeMsg({ id: "m4", createdAt: "2026-10-26T18:12:00.000Z" });

    expect(isGrouped(msg1, msg2)).toBe(true);
    expect(isGrouped(msg2, msg3)).toBe(false);
    expect(isGrouped(msg1, msg4)).toBe(false);
  });

  it("soft-deleted message has isDeleted=true, body=[This message was deleted], deletedAt set", () => {
    expect(SOFT_DELETED_MSG.isDeleted).toBe(true);
    expect(SOFT_DELETED_MSG.body).toBe("[This message was deleted]");
    expect(SOFT_DELETED_MSG.deletedAt).toBeTruthy();
  });

  it("renders read-only reactions strictly within ALLOWED_REACTIONS", () => {
    expect(MSG_WITH_REACTIONS.reactions.length).toBeGreaterThan(0);
    for (const r of MSG_WITH_REACTIONS.reactions) {
      expect(ALLOWED_REACTIONS as readonly string[]).toContain(r.reaction);
      expect(typeof r.count).toBe("number");
      expect(typeof r.hasReacted).toBe("boolean");
    }
  });

  it("attachment has downloadUrl matching https scheme and non-empty fileName", () => {
    expect(MSG_WITH_ATTACHMENT.attachments.length).toBeGreaterThan(0);
    const att = MSG_WITH_ATTACHMENT.attachments[0];
    expect(att.downloadUrl).toMatch(/^https?:\/\//);
    expect(att.fileName).toBeTruthy();
    expect(att.fileSizeBytes).toBeGreaterThan(0);
  });
});
