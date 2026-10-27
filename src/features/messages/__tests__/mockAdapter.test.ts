/**
 * @file mockAdapter.test.ts
 * @description Unit tests for MessagesMockAdapter validating strict adherence to MESSAGES_API.md v1.1.1 contract.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { MessagesMockAdapter } from "../mockAdapter";
import { ALLOWED_REACTIONS } from "../types";

describe("MessagesMockAdapter Contract Fidelity", () => {
  let adapter: MessagesMockAdapter;

  beforeEach(() => {
    adapter = new MessagesMockAdapter();
  });

  it("produces system message with sender: null and type: system", async () => {
    const res = await adapter.getMessages("0192b2a9-fc05-7bc3-9e1d-3663444ac0dc");
    const sysMsg = res.data.find((m) => m.type === "system");

    expect(sysMsg).toBeDefined();
    expect(sysMsg?.sender).toBeNull();
    expect(sysMsg?.type).toBe("system");
    expect(sysMsg?.body).toContain("Work Order status changed");
  });

  it("produces an edited message with isEdited: true and editedAt timestamp", async () => {
    const res = await adapter.getMessages("0192b2a9-fc05-7bc3-9e1d-3663444ac0dc");
    const editedMsg = res.data.find((m) => m.isEdited);

    expect(editedMsg).toBeDefined();
    expect(editedMsg?.isEdited).toBe(true);
    expect(editedMsg?.editedAt).toBeTruthy();
    expect(editedMsg?.sender).not.toBeNull();
  });

  it("produces a soft-deleted message with isDeleted: true and placeholder body", async () => {
    const res = await adapter.getMessages("0192b2a9-fc05-7bc3-9e1d-3663444ac0dc");
    const deletedMsg = res.data.find((m) => m.isDeleted);

    expect(deletedMsg).toBeDefined();
    expect(deletedMsg?.isDeleted).toBe(true);
    expect(deletedMsg?.body).toBe("[This message was deleted]");
    expect(deletedMsg?.deletedAt).toBeTruthy();
  });

  it("produces attachments with downloadUrl and metadata", async () => {
    const res = await adapter.getMessages("0192b2a9-fc05-7bc3-9e1d-3663444ac0dc");
    const msgWithAtt = res.data.find((m) => m.attachments.length > 0);

    expect(msgWithAtt).toBeDefined();
    const att = msgWithAtt!.attachments[0];
    expect(att.fileName).toBe("pressure_test_run3.pdf");
    expect(att.downloadUrl).toContain("http");
    expect(att.fileSizeBytes).toBeGreaterThan(0);
    expect(att.fileType).toBe("application/pdf");
  });

  it("supports allowlisted emoji reactions and rejects non-allowlisted emojis", async () => {
    expect(ALLOWED_REACTIONS).toEqual(["👍", "❤️", "👀", "🎉", "🔧", "✅"]);

    // Add valid reaction
    const addRes = await adapter.addReaction(
      "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      "msg-101",
      "❤️"
    );
    expect(addRes.data.reaction).toBe("❤️");
    expect(addRes.data.action).toBe("add");
    expect(addRes.data.count).toBeGreaterThan(0);

    // Reject invalid reaction
    await expect(
      adapter.addReaction("0192b2a9-fc05-7bc3-9e1d-3663444ac0dc", "msg-101", "🚀")
    ).rejects.toThrow("Reaction 🚀 is not allowed");
  });

  it("supports cursor-based pagination with limit and direction", async () => {
    const convId = "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc";
    const res = await adapter.getMessages(convId, { limit: 2, direction: "before" });

    expect(res.data.length).toBeLessThanOrEqual(2);
    expect(res.meta.limit).toBe(2);
    expect(res.meta.hasNextPage).toBe(true);
    expect(res.request_id).toBeTruthy();
  });

  it("guarantees idempotency on send with clientMessageId", async () => {
    const convId = "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc";
    const payload = {
      clientMessageId: "unique-uuid-12345",
      body: "Testing idempotent message submission",
    };

    const first = await adapter.sendMessage(convId, payload);
    const second = await adapter.sendMessage(convId, payload);

    expect(first.data.id).toBe(second.data.id);
    expect(first.data.clientMessageId).toBe("unique-uuid-12345");
  });

  it("returns delta sync response with exact contract envelope", async () => {
    const syncRes = await adapter.sync("cursor-seq-sync-mock-init");

    expect(syncRes.meta.resyncRequired).toBe(false);
    expect(syncRes.meta.hasMore).toBe(false);
    expect(syncRes.data).not.toBeNull();
    expect(syncRes.data?.createdMessages.length).toBeGreaterThan(0);
    expect(syncRes.data?.updatedMessages.length).toBeGreaterThan(0);
    expect(syncRes.data?.deletedMessageIds.length).toBeGreaterThan(0);
    expect(syncRes.data?.readStates.length).toBeGreaterThan(0);
    expect(syncRes.data?.conversationsUpdated.length).toBeGreaterThan(0);
  });

  it("supports S3 attachment presigning and confirmation workflow", async () => {
    const presign = await adapter.presignAttachment({
      conversationId: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      fileName: "test_report.pdf",
      fileType: "application/pdf",
      sizeBytes: 2048,
    });

    expect(presign.data.uploadUrl).toContain("http");
    expect(presign.data.method).toBe("PUT");
    expect(presign.data.key).toContain("test_report.pdf");

    const confirm = await adapter.confirmAttachment({
      key: presign.data.key,
      expectedFileType: "application/pdf",
      expectedSizeBytes: 2048,
    });

    expect(confirm.data.confirmed).toBe(true);
    expect(confirm.data.downloadUrl).toContain("http");
    expect(confirm.data.fileType).toBe("application/pdf");
  });

  it("supports 1:1 direct, group, and entity thread conversation retrieval", async () => {
    const list = await adapter.getConversations();

    const group = list.data.find((c) => c.type === "group");
    const entity = list.data.find((c) => c.type === "entity");
    const direct = list.data.find((c) => c.type === "direct");

    expect(group).toBeDefined();
    expect(entity).toBeDefined();
    expect(entity?.entityType).toBe("work_order");
    expect(direct).toBeDefined();
  });
});
