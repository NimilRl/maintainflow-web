/**
 * @file flag.test.ts
 * @description NEXT_PUBLIC_MESSAGES_ENABLED gates the Messages nav item and routes (backend not live yet).
 */
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { isMessagesEnabled } from "../flag";
import { MessagesGate } from "../components/MessagesGate";
import { MessagesComingSoon } from "../components/MessagesComingSoon";
import { getNavItemsForSection } from "@/components/layout/navConfig";

const original = process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
  else process.env.NEXT_PUBLIC_MESSAGES_ENABLED = original;
});

const workIds = () => getNavItemsForSection("work", "admin").map((i) => i.id);

describe("NEXT_PUBLIC_MESSAGES_ENABLED", () => {
  it("is off by default and for anything other than the exact string 'true'", () => {
    delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
    expect(isMessagesEnabled()).toBe(false);
    for (const v of ["", "false", "1", "TRUE", "yes"]) {
      process.env.NEXT_PUBLIC_MESSAGES_ENABLED = v;
      expect(isMessagesEnabled()).toBe(false);
    }
    process.env.NEXT_PUBLIC_MESSAGES_ENABLED = "true";
    expect(isMessagesEnabled()).toBe(true);
  });

  it("hides the Messages nav item when off, shows it when on, and keeps the other Work items", () => {
    delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
    expect(workIds()).not.toContain("messages");
    expect(workIds()).toContain("work-orders");
    process.env.NEXT_PUBLIC_MESSAGES_ENABLED = "true";
    expect(workIds()).toContain("messages");
  });

  it("route gate renders the coming-soon state and never the children when off", () => {
    delete process.env.NEXT_PUBLIC_MESSAGES_ENABLED;
    const child = React.createElement("div", { id: "shell" });
    const out = MessagesGate({ children: child }) as React.ReactElement;
    expect(out.type).toBe(MessagesComingSoon);
    expect(JSON.stringify(out)).not.toContain("shell");
  });

  it("route gate renders the children when on", () => {
    process.env.NEXT_PUBLIC_MESSAGES_ENABLED = "true";
    const child = React.createElement("div", { id: "shell" });
    const out = MessagesGate({ children: child }) as React.ReactElement<{ children: React.ReactNode }>;
    expect(out.type).toBe(React.Fragment);
    expect(out.props.children).toBe(child);
  });
});
