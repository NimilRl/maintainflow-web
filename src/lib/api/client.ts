/**
 * @file client.ts
 * @description Custom API client mutator for Orval-generated React Query hooks.
 * Handles base URL, Bearer token injection, X-Site-Id injection, and 401 refresh
 * with a singleton promise that serialises concurrent refresh calls.
 */
import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";

export interface CustomClientConfig {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

// ─── Error types ────────────────────────────────────────────────────────────

export type ApiErrorCode =
  | "INTERNAL_ERROR"
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNPROCESSABLE"
  | "TOO_MANY_REQUESTS"
  | "SERVICE_UNAVAILABLE"
  | "TENANT_REQUIRED"
  | "INVITE_INVALID"
  | "INVALID_STATE_TRANSITION"
  | "PART_OUT_OF_STOCK"
  | "TIMER_ALREADY_RUNNING"
  | "PM_PLAN_PAUSED"
  | "PM_NO_NEXT_RUN"
  | "PM_RUN_NOW_OPEN_WORK_ORDER"
  | "PM_RUN_NOW_TOO_SOON"
  | "PROCEDURE_INCOMPLETE";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: string[];
}

export interface ApiErrorEnvelope {
  error: ApiErrorBody;
  request_id: string;
}

export class ApiError extends Error {
  public status: number;
  public code: ApiErrorCode | null;
  public details: string[] | undefined;
  public requestId: string | null;
  public rawData: unknown;

  constructor(
    status: number,
    message: string,
    code: ApiErrorCode | null = null,
    details?: string[],
    requestId: string | null = null,
    rawData?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.rawData = rawData;
  }
}

// ─── Error message dictionary ────────────────────────────────────────────────
// One entry per spec ErrorCode. Unknown codes fall back to the server message.

export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  INTERNAL_ERROR: "An unexpected server error occurred. Please try again.",
  VALIDATION_ERROR: "Please check the form for errors and try again.",
  BAD_REQUEST: "The request could not be processed. Please try again.",
  UNAUTHORIZED: "Your session has expired. Please log in again.",
  FORBIDDEN: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested item could not be found.",
  CONFLICT: "This action conflicts with the current state. Please refresh and try again.",
  UNPROCESSABLE: "The request could not be processed.",
  TOO_MANY_REQUESTS: "Too many requests — please wait a moment and try again.",
  SERVICE_UNAVAILABLE: "The service is temporarily unavailable. Please try again shortly.",
  TENANT_REQUIRED: "No workspace selected. Please log in again.",
  INVITE_INVALID: "This invite link has expired or has already been used.",
  INVALID_STATE_TRANSITION: "This action cannot be performed in the current status.",
  PART_OUT_OF_STOCK: "Insufficient part quantity available.",
  TIMER_ALREADY_RUNNING: "A timer is already running on this work order.",
  PM_PLAN_PAUSED: "This maintenance plan is paused.",
  PM_NO_NEXT_RUN: "No upcoming run is scheduled for this plan.",
  PM_RUN_NOW_OPEN_WORK_ORDER: "There is already an open work order for this plan.",
  PM_RUN_NOW_TOO_SOON: "The next run is too soon to trigger manually.",
  PROCEDURE_INCOMPLETE: "Complete all required procedure items before proceeding.",
};

export function getErrorMessage(error: ApiError): string {
  if (error.code && error.code in ERROR_MESSAGES) {
    const isGenericCode =
      error.code === "BAD_REQUEST" ||
      error.code === "UNPROCESSABLE" ||
      error.code === "VALIDATION_ERROR";
    if (!isGenericCode) {
      return ERROR_MESSAGES[error.code];
    }
  }
  return error.message || "An unexpected error occurred.";
}

// ─── Refresh logic ───────────────────────────────────────────────────────────

// Singleton promise prevents multiple concurrent refresh calls.
let activeRefreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, logout } = useAuthStore.getState();

  if (!refreshToken) {
    logout();
    return null;
  }

  try {
    const refreshUrl = buildUrl("/api/v1/auth/refresh");
    const response = await fetch(refreshUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // spec: only refreshToken is required; userId is deprecated/ignored
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      logout();
      return null;
    }

    const resJson = await response.json() as Record<string, unknown>;
    const data = (resJson?.data || resJson) as {
      accessToken?: string;
      refreshToken?: string;
    };

    const newAccessToken = data?.accessToken;
    const newRefreshToken = data?.refreshToken;

    if (!newAccessToken || !newRefreshToken) {
      logout();
      return null;
    }

    // Replace both tokens — refresh tokens rotate on every use
    setTokens(newAccessToken, newRefreshToken);
    return newAccessToken;
  } catch {
    logout();
    return null;
  } finally {
    activeRefreshPromise = null;
  }
}

// ─── URL builder ─────────────────────────────────────────────────────────────

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "";
  }
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://eliteserver.tail46b86c.ts.net:8443"
  );
}

export function buildUrl(path: string, params?: Record<string, unknown>): string {
  const base = getBaseUrl();
  let normalizedPath = path;

  // Defensive fallback: ensure exports endpoints always route with /api/v1 prefix
  if (normalizedPath === "/exports" || normalizedPath.startsWith("/exports/")) {
    normalizedPath = `/api/v1${normalizedPath}`;
  } else if (normalizedPath.startsWith("/export/")) {
    normalizedPath = `/api/v1${normalizedPath}`;
  }

  if (typeof window !== "undefined" && normalizedPath.startsWith("/api/")) {
    normalizedPath = normalizedPath.replace(/^\/api\//, "/api/");
  }

  const fullUrl = base ? `${base}${normalizedPath}` : normalizedPath;

  if (!params || Object.keys(params).length === 0) {
    return fullUrl;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${fullUrl}?${queryString}` : fullUrl;
}

// ─── Error parser ─────────────────────────────────────────────────────────────

export function parseErrorResponse(
  status: number,
  raw: string
): ApiError {
  let errorData: unknown = null;
  try {
    errorData = raw ? JSON.parse(raw) : null;
  } catch {
    errorData = raw;
  }

  let message = `Request failed with status ${status}`;
  let code: ApiErrorCode | null = null;
  let details: string[] | undefined;
  let requestId: string | null = null;

  if (typeof errorData === "string" && errorData.trim()) {
    if (errorData.trim().startsWith("<")) {
      message = `Server error (${status})`;
    } else {
      message = errorData;
    }
  } else if (typeof errorData === "object" && errorData !== null) {
    const record = errorData as Record<string, unknown>;

    // Shape 1: { error: ErrorBodyDto, request_id: string }  (spec-compliant)
    if (typeof record.error === "object" && record.error !== null) {
      const body = record.error as Record<string, unknown>;
      if (body.code) code = body.code as ApiErrorCode;
      if (body.message) {
        message = Array.isArray(body.message)
          ? (body.message as string[]).join(", ")
          : String(body.message);
      }
      if (Array.isArray(body.details)) {
        details = body.details as string[];
        if (details.length && !code) message = details.join("; ");
      }
      if (record.request_id) requestId = String(record.request_id);
    }
    // Shape 2: NestJS default { message, error, statusCode }
    else if (record.message) {
      message = Array.isArray(record.message)
        ? (record.message as string[]).join(", ")
        : String(record.message);
    } else if (typeof record.error === "string") {
      message = record.error;
    }
  }

  // Generic error codes (BAD_REQUEST, UNPROCESSABLE) should never mask specific server messages (BUG-02)
  const isGenericCode =
    code === "BAD_REQUEST" ||
    code === "UNPROCESSABLE" ||
    code === "VALIDATION_ERROR";

  if (code && code in ERROR_MESSAGES) {
    if (!isGenericCode || !message || message === "Bad Request" || message === "The request could not be processed. Please try again.") {
      message = ERROR_MESSAGES[code];
    }
  }

  return new ApiError(status, message, code, details, requestId, errorData);
}

// ─── Main customInstance ──────────────────────────────────────────────────────

export async function customInstance<T>(
  configOrUrl: string | CustomClientConfig,
  requestOptions?: RequestInit
): Promise<T> {
  const isUrlString = typeof configOrUrl === "string";
  const rawUrl = isUrlString ? configOrUrl : configOrUrl.url;
  const method = isUrlString
    ? requestOptions?.method || "GET"
    : configOrUrl.method || "GET";
  const params = isUrlString ? undefined : configOrUrl.params;
  const bodyData = isUrlString ? requestOptions?.body : configOrUrl.data;
  const signal = isUrlString ? requestOptions?.signal : configOrUrl.signal;

  const url = buildUrl(rawUrl, params);

  const isFormData =
    typeof FormData !== "undefined" && bodyData instanceof FormData;

  const headers: Record<string, string> = {
    ...(!isFormData && { "Content-Type": "application/json" }),
    ...(isUrlString
      ? (requestOptions?.headers as Record<string, string>)
      : configOrUrl.headers),
  };

  if (isFormData) {
    delete headers["Content-Type"];
    delete headers["content-type"];
  }

  // Inject Bearer token
  let { accessToken } = useAuthStore.getState();
  if (
    !accessToken &&
    typeof window !== "undefined" &&
    !rawUrl.includes("/auth/login") &&
    !rawUrl.includes("/auth/refresh") &&
    !rawUrl.includes("/auth/signup")
  ) {
    const { refreshToken } = useAuthStore.getState();
    if (refreshToken) {
      if (!activeRefreshPromise) {
        activeRefreshPromise = refreshAccessToken();
      }
      accessToken = await activeRefreshPromise;
    }
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  // Inject X-Site-Id for site-scoped requests
  const { activeSiteId } = useSiteStore.getState();
  if (activeSiteId) {
    headers["X-Site-Id"] = activeSiteId;
  }

  const body =
    bodyData !== undefined
      ? isFormData
        ? (bodyData as unknown as BodyInit)
        : typeof bodyData === "string"
          ? bodyData
          : JSON.stringify(bodyData)
      : undefined;

  let response = await fetch(url, { method, headers, body, signal });

  // Handle 401 — attempt a single token refresh, then retry
  if (
    response.status === 401 &&
    !rawUrl.includes("/auth/login") &&
    !rawUrl.includes("/auth/refresh")
  ) {
    if (!activeRefreshPromise) {
      activeRefreshPromise = refreshAccessToken();
    }
    const newAccessToken = await activeRefreshPromise;

    if (newAccessToken) {
      headers.Authorization = `Bearer ${newAccessToken}`;
      response = await fetch(url, { method, headers, body, signal });
    }
  }

  if (!response.ok) {
    let raw = "";
    try {
      raw = await response.text();
    } catch {
      raw = "";
    }
    throw parseErrorResponse(response.status, raw);
  }

  // 204 No Content — return empty object, never try to parse a body
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    return undefined as unknown as T;
  }

  if (!rawText || !rawText.trim()) {
    return undefined as unknown as T;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    return rawText as unknown as T;
  }
}

export { unwrapData, unwrapArray, unwrapPaginated, normaliseList } from "./unwrap";
export type { PaginationMeta, PaginatedResult, ListResult } from "./unwrap";

export default customInstance;
