/**
 * @file founderClient.ts
 * @description Dedicated API client for Platform Admin / Founder Panel requests.
 * Uses isolated founder token storage and automatic refresh token rotation.
 */

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'founder_access_token',
  REFRESH_TOKEN: 'founder_refresh_token',
  ADMIN_USER: 'founder_admin_user',
};

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
}

let activeRefreshPromise: Promise<string | null> | null = null;

async function refreshFounderToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  if (!refreshToken) {
    clearFounderSession();
    return null;
  }

  try {
    const res = await fetch(`${getApiBaseUrl()}/founder/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      clearFounderSession();
      return null;
    }

    const data = await res.json();
    if (data.accessToken && data.refreshToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
      return data.accessToken;
    }

    clearFounderSession();
    return null;
  } catch {
    clearFounderSession();
    return null;
  }
}

export function clearFounderSession(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.ADMIN_USER);
  }
}

export interface FounderRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
}

export async function founderFetch<T = any>(
  endpoint: string,
  options: FounderRequestOptions = {}
): Promise<T> {
  const { method = 'GET', headers = {}, body, params } = options;

  let url = `${getApiBaseUrl()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    }
    const query = searchParams.toString();
    if (query) {
      url += (url.includes('?') ? '&' : '?') + query;
    }
  }

  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  let token = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) : null;
  if (token) {
    reqHeaders['Authorization'] = `Bearer ${token}`;
  }

  let res = await fetch(url, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Handle 401 Unauthorized by attempting a token refresh
  if (res.status === 401 && !endpoint.includes('/founder/auth/login') && !endpoint.includes('/founder/auth/refresh')) {
    if (!activeRefreshPromise) {
      activeRefreshPromise = refreshFounderToken();
    }
    const newToken = await activeRefreshPromise;
    activeRefreshPromise = null;

    if (newToken) {
      reqHeaders['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(url, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    }
  }

  if (!res.ok) {
    let errorData: any = null;
    try {
      errorData = await res.json();
    } catch {
      errorData = { message: res.statusText || 'Platform admin request failed' };
    }
    const message = errorData?.message || `Request failed with status ${res.status}`;
    const error: any = new Error(Array.isArray(message) ? message.join(', ') : message);
    error.status = res.status;
    error.data = errorData;
    throw error;
  }

  if (res.status === 204) {
    return {} as T;
  }

  const json = await res.json();
  if (json && typeof json === 'object' && 'data' in json) {
    return json.data as T;
  }
  return json as T;
}

