import { describe, it, expect } from "vitest";
import { ERROR_MESSAGES } from "@/lib/api/client";
import { PM_ERROR_COPY } from "../pmErrorCodes";

describe("PM copy single source", () => {
  it("global ERROR_MESSAGES match PM_ERROR_COPY so either toast path reads the same", () => {
    expect(ERROR_MESSAGES.PM_PLAN_PAUSED).toBe(PM_ERROR_COPY.paused);
    expect(ERROR_MESSAGES.PM_RUN_NOW_TOO_SOON).toBe(PM_ERROR_COPY.tooSoon);
    expect(ERROR_MESSAGES.PM_NO_NEXT_RUN).toBe(PM_ERROR_COPY.noNextRun);
    expect(ERROR_MESSAGES.PM_RUN_NOW_OPEN_WORK_ORDER).toBe(PM_ERROR_COPY.openWorkOrder);
  });
});
