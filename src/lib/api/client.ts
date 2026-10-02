/**
 * @file client.ts
 * @description Custom API client mutator for Orval-generated React Query hooks.
 * Handles base URL configuration, Bearer token injection from authStore,
 * and 401 refresh interception retry logic.
 * Per rules.md: strictly typed, zero 'any'.
 */
import { useAuthStore } from "@/stores/authStore";

export interface CustomClientConfig {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

export class ApiError extends Error {
  public status: number;
  public data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// Track ongoing refresh promise to prevent multiple concurrent refresh calls
let activeRefreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, userId, setTokens, logout } = useAuthStore.getState();

  if (!refreshToken || !userId) {
    logout();
    return null;
  }

  try {
    const refreshUrl = buildUrl("/api/v1/auth/refresh");
    const response = await fetch(refreshUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId, refreshToken }),
    });

    if (!response.ok) {
      logout();
      return null;
    }

    const resJson = await response.json();
    const data = (resJson?.data || resJson) as {
      accessToken?: string;
      refreshToken?: string;
    };

    const newAccessToken = data?.accessToken;
    const newRefreshToken = data?.refreshToken || refreshToken;

    if (!newAccessToken) {
      logout();
      return null;
    }

    setTokens(newAccessToken, newRefreshToken);
    return newAccessToken;
  } catch {
    logout();
    return null;
  } finally {
    activeRefreshPromise = null;
  }
}

function getBaseUrl(): string {
  // In the browser, prefer the local Next.js rewrite proxy to avoid CORS blocks
  if (typeof window !== "undefined") {
    return "";
  }
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://eliteserver.tail46b86c.ts.net:8443"
  );
}

function buildUrl(
  path: string,
  params?: Record<string, unknown>
): string {
  const base = getBaseUrl();
  // If in browser and path starts with /api/, map to /api/backend/ for the Next.js rewrite proxy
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

/**
 * Custom fetch instance invoked by Orval-generated hooks.
 * Supports both Orval's config object and standard (url, options) parameters.
 */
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
    ...(isUrlString ? (requestOptions?.headers as Record<string, string>) : configOrUrl.headers),
  };

  // Inject Bearer token from auth store
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const body =
    bodyData !== undefined
      ? typeof bodyData === "string"
        ? bodyData
        : JSON.stringify(bodyData)
      : undefined;

  let response = await fetch(url, {
    method,
    headers,
    body,
    signal,
  });

  // Handle 401 Unauthorized by attempting a token refresh
  if (response.status === 401 && !rawUrl.includes("/auth/login") && !rawUrl.includes("/auth/refresh")) {
    if (!activeRefreshPromise) {
      activeRefreshPromise = refreshAccessToken();
    }
    const newAccessToken = await activeRefreshPromise;

    if (newAccessToken) {
      headers.Authorization = `Bearer ${newAccessToken}`;
      response = await fetch(url, {
        method,
        headers,
        body,
        signal,
      });
    }
  }

  if (!response.ok) {
    let raw = "";
    try {
      raw = await response.text();
    } catch {
      raw = "";
    }

    let errorData: unknown = null;
    try {
      errorData = raw ? JSON.parse(raw) : null;
    } catch {
      errorData = raw;
    }

    // Extract a clear human-readable error message
    let message = `Request failed with status ${response.status}`;

    if (typeof errorData === "string" && errorData.trim()) {
      if (errorData.trim().startsWith("<")) {
        message = `Server error (${response.status}): ${response.statusText || "Internal Server Error"}`;
      } else {
        message = errorData;
      }
    } else if (typeof errorData === "object" && errorData !== null) {
      const record = errorData as Record<string, unknown>;

      // Shape 1: Backend { error: { message: string | string[], code?: string, details?: string[] } }
      if (typeof record.error === "object" && record.error !== null) {
        const nested = record.error as Record<string, unknown>;
        if (Array.isArray(nested.details) && nested.details.length > 0) {
          message = nested.details.join("; ");
        } else if (nested.message) {
          message = Array.isArray(nested.message)
            ? nested.message.join(", ")
            : String(nested.message);
        } else if (nested.code) {
          message = String(nested.code);
        }
      }
      // Shape 2: Standard NestJS { message: string | string[], error?: string }
      else if (record.message) {
        message = Array.isArray(record.message)
          ? record.message.join(", ")
          : String(record.message);
      }
      // Shape 3: { error: string }
      else if (typeof record.error === "string" && record.error.trim()) {
        message = record.error;
      }
    }

    throw new ApiError(response.status, message, errorData);
  }

  if (response.status === 204) {
    return {} as T;
  }

  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    return {} as T;
  }

  if (!rawText || !rawText.trim()) {
    return {} as T;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    return rawText as unknown as T;
  }
}

export { unwrapData, unwrapArray, unwrapPaginated } from "./unwrap";
export type { PaginationMeta, PaginatedResult } from "./unwrap";

export default customInstance;
