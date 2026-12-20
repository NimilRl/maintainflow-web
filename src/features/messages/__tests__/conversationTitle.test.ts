/** F3: chat titles. DMs show the OTHER person; "<entity>:<uuid>" threads never show a raw UUID. */
import { describe, it, expect, beforeEach } from "vitest";
import { resolveConversationTitle, entityDiscussionTitle } from "../client";
import { useAuthStore } from "@/stores/authStore";

const UUID = "3f2b8c1e-9a4d-4e6f-8b1a-0c9d7e5f4a3b";
const me = { id: "u-me", userId: "u-me", firstName: "Nimil", lastName: "Lathiya" };
const other = { id: "u-other", userId: "u-other", firstName: "Sam", lastName: "Rivera" };

beforeEach(() => {
  useAuthStore.setState({
    userId: "u-me",
    user: { id: "u-me", email: "me@x.test", firstName: "Nimil", lastName: "Lathiya" },
  });
});

describe("direct conversation titles", () => {
  it("shows the other participant even when the current user is listed first", () => {
    expect(resolveConversationTitle({ type: "direct", title: null, participants: [me, other] })).toBe("Sam Rivera");
  });

  it("ignores a backend title that is the current user's own name", () => {
    expect(resolveConversationTitle({ type: "direct", title: "Nimil Lathiya", participants: [me, other] })).toBe("Sam Rivera");
  });

  it("works with participants nested under user", () => {
    const nested = { id: "p2", user: { id: "u-other", firstName: "Sam", lastName: "Rivera" } };
    const self = { id: "p1", user: { id: "u-me", firstName: "Nimil", lastName: "Lathiya" } };
    expect(resolveConversationTitle({ type: "direct", participants: [self, nested] })).toBe("Sam Rivera");
  });

  it("never falls back to the user's own name when no participants are available", () => {
    expect(resolveConversationTitle({ type: "direct", title: "Nimil Lathiya" })).toBe("Direct Message");
  });
});

describe("entity thread titles", () => {
  it("turns work_order:<uuid> into a readable title", () => {
    const title = resolveConversationTitle({ type: "group", title: `work_order:${UUID}` });
    expect(title).toBe("Work order discussion");
    expect(title).not.toContain(UUID);
  });

  it("handles any <entity>:<uuid>", () => {
    expect(resolveConversationTitle({ type: "group", title: `purchase_order:${UUID}` })).toBe("Purchase order discussion");
    expect(entityDiscussionTitle("asset")).toBe("Asset discussion");
  });

  it("uses entityType when the title is empty, and keeps normal titles", () => {
    expect(resolveConversationTitle({ type: "group", title: "", entityType: "work_order" })).toBe("Work order discussion");
    expect(resolveConversationTitle({ type: "group", title: "Night shift" })).toBe("Night shift");
  });
});
