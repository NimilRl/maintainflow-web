/**
 * @file pmErrorCodes.ts
 * @description Single source of truth for the stable PM error codes returned on 409 by
 * POST /preventive-maintenance/:id/run-now and /skip-next, plus the user-facing copy.
 * Envelope: { error: { code, message }, request_id }. Hooks switch on the code, never on text.
 */
import { ApiError } from "@/lib/api/client";

export const PM_ERROR_CODES = {
  RUN_NOW_OPEN_WORK_ORDER: "PM_RUN_NOW_OPEN_WORK_ORDER",
  PLAN_PAUSED: "PM_PLAN_PAUSED",
  RUN_NOW_TOO_SOON: "PM_RUN_NOW_TOO_SOON",
  NO_NEXT_RUN: "PM_NO_NEXT_RUN",
} as const;

export type PmErrorKind = "open_work_order" | "paused" | "too_soon" | "no_next_run";

const KIND_BY_CODE: Record<string, PmErrorKind> = {
  [PM_ERROR_CODES.RUN_NOW_OPEN_WORK_ORDER]: "open_work_order",
  [PM_ERROR_CODES.PLAN_PAUSED]: "paused",
  [PM_ERROR_CODES.RUN_NOW_TOO_SOON]: "too_soon",
  [PM_ERROR_CODES.NO_NEXT_RUN]: "no_next_run",
};

export const PM_ERROR_COPY = {
  openWorkOrder: "Not created: this plan already has an open work order",
  paused: "Plan is paused",
  tooSoon: "This plan was just run. Please wait before running it again.",
  noNextRun: "This plan has no upcoming run to skip.",
  forbidden: "You do not have permission to run plans",
  notFound: "This plan no longer exists",
} as const;

/**
 * Reads error.code from the backend envelope. The API client already parses it into
 * ApiError.code; rawData is the fallback for the unparsed envelope.
 */
export function getPmErrorCode(err: ApiError): string | undefined {
  if (typeof err.code === "string" && err.code) return err.code;
  const data = err.rawData;
  if (typeof data !== "object" || data === null) return undefined;
  const inner = (data as Record<string, unknown>).error;
  if (typeof inner !== "object" || inner === null) return undefined;
  const code = (inner as Record<string, unknown>).code;
  return typeof code === "string" ? code : undefined;
}

/**
 * Classifies a 409 into a PmErrorKind. Code first. The message-text match is a FALLBACK
 * only for responses without error.code (older backend builds / proxies that strip it).
 */
export function classifyPmConflict(err: ApiError): PmErrorKind | undefined {
  const code = getPmErrorCode(err);
  if (code) return KIND_BY_CODE[code];

  const msg = String(err.message || "");
  if (msg.includes("unfinished work order") || msg.includes("skipIfOpen")) return "open_work_order";
  if (msg.includes("just run")) return "too_soon";
  if (msg.includes("inactive")) return "paused";
  return undefined;
}
