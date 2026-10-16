import { describe, it, expect } from "vitest";
import { ApiError } from "@/lib/api/client";
import { mapLoginError } from "../hooks/useLogin";

describe("mapLoginError (Task 6.6)", () => {
  it("translates 401 UNAUTHORIZED session expired into 'Invalid email or password. Please try again.'", () => {
    const err = new ApiError(
      401,
      "Your session has expired. Please log in again.",
      "UNAUTHORIZED" as never,
      undefined,
      undefined,
      { error: { code: "UNAUTHORIZED", message: "Invalid email or password" } }
    );
    expect(mapLoginError(err)).toBe("Invalid email or password. Please try again.");
  });

  it("translates 401 without specific payload into 'Invalid email or password. Please try again.'", () => {
    const err = new ApiError(
      401,
      "Your session has expired. Please log in again.",
      "UNAUTHORIZED" as never
    );
    expect(mapLoginError(err)).toBe("Invalid email or password. Please try again.");
  });

  it("handles unknown email returning 401 safely without leaking email existence", () => {
    const err = {
      status: 401,
      message: "Your session has expired. Please log in again.",
    };
    expect(mapLoginError(err)).toBe("Invalid email or password. Please try again.");
  });

  it("preserves locked or suspended account message if sent by backend", () => {
    const rawData = {
      error: {
        code: "UNAUTHORIZED",
        message: "Your account has been suspended. Please contact support.",
      },
    };
    const err = new ApiError(
      401,
      "Your session has expired. Please log in again.",
      "UNAUTHORIZED" as never,
      undefined,
      undefined,
      rawData
    );
    expect(mapLoginError(err)).toBe(
      "Your account has been suspended. Please contact support."
    );
  });

  it("preserves account locked message if sent by backend", () => {
    const rawData = {
      error: {
        code: "UNAUTHORIZED",
        message: "Account locked due to too many failed attempts.",
      },
    };
    const err = new ApiError(
      401,
      "Your session has expired. Please log in again.",
      "UNAUTHORIZED" as never,
      undefined,
      undefined,
      rawData
    );
    expect(mapLoginError(err)).toBe(
      "Account locked due to too many failed attempts."
    );
  });

  it("passes through standard non-401 error messages", () => {
    const err = new Error("Network connection lost");
    expect(mapLoginError(err)).toBe("Network connection lost");
  });
});
