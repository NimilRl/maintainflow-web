import { describe, it, expect } from "vitest";
import { ApiError } from "../client";
import { isHandledByCaller } from "../handleApiError";

describe("isHandledByCaller", () => {
  const conflict = new ApiError(409, "x");
  const server = new ApiError(500, "x");
  it("is false without meta", () => {
    expect(isHandledByCaller(conflict, undefined)).toBe(false);
    expect(isHandledByCaller(conflict, {})).toBe(false);
  });
  it("matches only listed statuses", () => {
    const meta = { handledStatuses: [403, 404, 409] };
    expect(isHandledByCaller(conflict, meta)).toBe(true);
    expect(isHandledByCaller(server, meta)).toBe(false);
  });
  it("'all' suppresses every ApiError status", () => {
    expect(isHandledByCaller(server, { handledStatuses: "all" })).toBe(true);
  });
  it("non-ApiError is not handled unless 'all'", () => {
    expect(isHandledByCaller(new Error("boom"), { handledStatuses: [409] })).toBe(false);
  });
});
