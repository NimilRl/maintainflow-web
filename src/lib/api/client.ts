/**
 * @file client.ts
 * @description Custom API client mutator for Orval-generated React Query hooks.
 * Handles base URL, Bearer token injection, X-Site-Id injection, and token refresh.
 *
 * Session rules (AUTH-401 fix):
 *  - The access token lives in memory only; after a reload only the refresh token is restored.
 *    A request that needs auth therefore WAITS for the session restore (`ensureSession`) instead of
 *    being sent without a token, getting a 401, and being retried.
 *  - Every refresh goes through ONE in-flight promise (`refreshSingleFlight`), shared by the restore
 *    and by 401 handling. A 401 for a token that was replaced meanwhile just retries with the new one.
 *  - A failed refresh logs out once; later requests fail locally with a 401 ApiError, no network, no loop.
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

// PM_* wording must equal PM_ERROR_COPY (features/maintenance-plans/pmErrorCodes.ts); a unit test enforces it.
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
  PM_PLAN_PAUSED: "Plan is paused",
  PM_NO_NEXT_RUN: "This plan has no upcoming run to skip.",
  PM_RUN_NOW_OPEN_WORK_ORDER: "Not created: this plan already has an open work order",
  PM_RUN_NOW_TOO_SOON: "This plan was just run. Please wait before running it again.",
  PROCEDURE_INCOMPLETE: "Complete all required procedure items before proceeding.",
};

export function getErrorMessage(error: ApiError): string {
  if (error.code && error.code in ERROR_MESSAGES) {
    return ERROR_MESSAGES[error.code];
  }
  return error.message;
}

// ─── Refresh logic ───────────────────────────────────────────────────────────

// Singleton promise: every refresh in this tab shares ONE in-flight call. The backend rotates the
// refresh token on each use and revokes the whole session if an old one is replayed.
let activeRefreshPromise: Promise<string | null> | null = null;

const REFRESH_LOCK_NAME = "maintainflow-refresh";
const REFRESH_TOKEN_STORAGE_KEY = "maintainflow_refresh_token";
const REFRESH_MAX_TRIES = 3;
const REFRESH_DEFAULT_DELAY_MS = 2000;
const REFRESH_MAX_DELAY_MS = 10000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Retry-After (seconds) when present and sane, else ~2s. Capped so a user is never stuck waiting. */
function retryDelayMs(response: Response | null): number {
  const raw = response?.headers?.get?.("Retry-After");
  const seconds = raw == null ? NaN : Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, REFRESH_MAX_DELAY_MS);
  }
  return REFRESH_DEFAULT_DELAY_MS;
}

/** Latest refresh token: another tab may have rotated it since this tab loaded. */
function latestRefreshToken(fallback: string): string {
  try {
    const stored = globalThis.window?.localStorage?.getItem(REFRESH_TOKEN_STORAGE_KEY);
    return stored || fallback;
  } catch {
    return fallback;
  }
}

/** Runs fn under a cross-tab Web Lock; falls back to a plain call when the API is missing. */
function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    return locks.request(REFRESH_LOCK_NAME, fn) as Promise<T>;
  }
  return fn();
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken: initialToken, logout } = useAuthStore.getState();

  if (!initialToken) {
    logout();
    return null;
  }

  return withRefreshLock(async () => {
    const { setTokens } = useAuthStore.getState();
    const refreshUrl = buildUrl("/api/v1/auth/refresh");

    for (let attempt = 1; attempt <= REFRESH_MAX_TRIES; attempt += 1) {
      // Re-read inside the lock so a tab that lost the race uses the token the winner stored
      const refreshToken = latestRefreshToken(useAuthStore.getState().refreshToken ?? initialToken);
      let response: Response | null = null;
      try {
        response = await fetch(refreshUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // spec: only refreshToken is required; userId is deprecated/ignored
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        response = null; // network error: transient
      }

      if (response?.ok) {
        const resJson = (await response.json()) as Record<string, unknown>;
        const data = (resJson?.data || resJson) as { accessToken?: string; refreshToken?: string };
        if (!data?.accessToken || !data?.refreshToken) {
          logout();
          return null;
        }
        // Replace both tokens: refresh tokens rotate on every use
        setTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      }

      // Only 401/403 mean the session is dead
      if (response && (response.status === 401 || response.status === 403)) {
        logout();
        return null;
      }

      // Other 4xx: not a verdict on the session and not worth retrying; keep the session
      if (response && response.status >= 400 && response.status < 500 && response.status !== 429) {
        return null;
      }

      // 429 / 5xx / network error: keep the session, wait, retry
      if (attempt < REFRESH_MAX_TRIES) await sleep(retryDelayMs(response));
    }
    return null; // still failing: caller surfaces a normal error; session is NOT cleared
  });
}

/** The one shared refresh. Every caller (session restore, any 401, Messages) awaits the same promise. */
export function refreshSingleFlight(): Promise<string | null> {
  if (!activeRefreshPromise) {
    // The reset runs on success AND failure, so a rejection can never leave a stuck promise
    activeRefreshPromise = refreshAccessToken().finally(() => {
      activeRefreshPromise = null;
    });
  }
  return activeRefreshPromise;
}

/** Auth state, after reading localStorage if AuthGuard's effect has not run yet (requests can fire first). */
function readAuthState() {
  const state = useAuthStore.getState();
  if (state.isLoading && typeof state.initAuth === "function") {
    state.initAuth();
    return useAuthStore.getState();
  }
  return state;
}

/**
 * Resolves with a usable access token, restoring the session from the stored refresh token if needed.
 * Returns null when there is no session (never logged in) or the restore failed (user is logged out).
 */
export async function ensureSession(): Promise<string | null> {
  const state = readAuthState();
  if (state.accessToken) return state.accessToken;
  if (!state.refreshToken) return null;
  return refreshSingleFlight();
}

/** Endpoints that must never wait for, or trigger, a session restore. */
const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/signup",
  "/auth/forgot-password",
  "/auth/reset-password",
];

export function isPublicAuthPath(rawUrl: string): boolean {
  return PUBLIC_AUTH_PATHS.some((p) => rawUrl.includes(p));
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

function buildUrl(path: string, params?: Record<string, unknown>): string {
  const base = getBaseUrl();
  let normalizedPath = path;
  if (typeof window !== "undefined" && path.startsWith("/api/")) {
    normalizedPath = path.replace(/^\/api\//, "/api/backend/");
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

  // Apply code-based message override
  if (code && code in ERROR_MESSAGES) {
    message = ERROR_MESSAGES[code];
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

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(isUrlString
      ? (requestOptions?.headers as Record<string, string>)
      : configOrUrl.headers),
  };

  // Inject Bearer token. No token yet but a stored session: wait for the restore, never send blind.
  const publicPath = isPublicAuthPath(rawUrl);
  const authBefore = readAuthState();
  const hadStoredSession = Boolean(authBefore.refreshToken);
  let accessToken = authBefore.accessToken;
  if (!accessToken && !publicPath) {
    accessToken = await ensureSession();
    if (!accessToken && hadStoredSession) {
      // Session kept (refresh failed transiently): surface a normal error, no logout, no redirect.
      if (useAuthStore.getState().refreshToken) {
        throw new ApiError(503, ERROR_MESSAGES.SERVICE_UNAVAILABLE, "SERVICE_UNAVAILABLE");
      }
      // Restore failed (user already logged out once): fail locally instead of a 401 round trip.
      throw new ApiError(401, ERROR_MESSAGES.UNAUTHORIZED, "UNAUTHORIZED");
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

  // FormData goes out untouched; the browser sets the multipart Content-Type (with boundary) itself.
  const isFormData = typeof FormData !== "undefined" && bodyData instanceof FormData;
  if (isFormData) delete headers["Content-Type"];

  const body =
    bodyData !== undefined
      ? isFormData
        ? (bodyData as FormData)
        : typeof bodyData === "string"
          ? bodyData
          : JSON.stringify(bodyData)
      : undefined;

  let response = await fetch(url, { method, headers, body, signal });

  // Handle 401 — one refresh (shared), then retry once
  if (response.status === 401 && !publicPath) {
    const current = useAuthStore.getState();
    let newAccessToken: string | null = null;
    if (current.accessToken && current.accessToken !== accessToken) {
      // Another request already refreshed while this one was in flight: just use the new token.
      newAccessToken = current.accessToken;
    } else if (current.refreshToken) {
      newAccessToken = await refreshSingleFlight();
    }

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
