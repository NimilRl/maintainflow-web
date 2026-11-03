/**
 * @file effectivePermissions.test.ts
 * @description activePermissions is used only when it is an array of strings; everything else is UNKNOWN.
 */
import { describe, it, expect } from "vitest";
import { authMeKey, AUTH_ME_KEY, parseActivePermissions } from "../effectivePermissions";

describe("parseActivePermissions", () => {
  it("returns a set for an array of strings, including an empty array", () => {
    expect([...(parseActivePermissions({ activePermissions: ["a.read", "b.send"] }) ?? [])]).toEqual(["a.read", "b.send"]);
    expect(parseActivePermissions({ activePermissions: [] })?.size).toBe(0);
  });

  it.each([
    ["missing", {}],
    ["null", { activePermissions: null }],
    ["a string", { activePermissions: "messages.read" }],
    ["an object", { activePermissions: { "messages.read": true } }],
    ["an array with a non-string", { activePermissions: ["messages.read", 3] }],
    ["no response at all", undefined],
    ["a non-object response", "oops"],
  ])("is unknown (null) when the value is %s", (_label, input) => {
    expect(parseActivePermissions(input)).toBeNull();
  });
});

describe("authMeKey", () => {
  it("starts with the shared prefix and differs per facility", () => {
    expect(authMeKey("a").slice(0, 2)).toEqual([...AUTH_ME_KEY]);
    expect(authMeKey("a")).not.toEqual(authMeKey("b"));
    expect(authMeKey(null)).toEqual(["auth", "me", null]);
  });
});
