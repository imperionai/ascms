import { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient from './client';
import { getAccessToken, clearAccessToken, setAccessToken } from '../auth/storage';
import { isUnauthorizedError } from '../utils/errors';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Extend Axios config to track whether we've already retried this request. */
interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

type PendingResolver = (token: string) => void;
type PendingRejector = (err: unknown) => void;

// ---------------------------------------------------------------------------
// Refresh queue
// Prevents multiple simultaneous token refresh calls. While one refresh is
// in-flight all other 401s queue here and are resolved/rejected together.
// ---------------------------------------------------------------------------

let isRefreshing = false;
let pendingQueue: Array<{ resolve: PendingResolver; reject: PendingRejector }> = [];

function flushQueue(token: string) {
  pendingQueue.forEach(({ resolve }) => resolve(token));
  pendingQueue = [];
}

function rejectQueue(err: unknown) {
  pendingQueue.forEach(({ reject }) => reject(err));
  pendingQueue = [];
}

function queueRequest(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    pendingQueue.push({ resolve, reject });
  });
}

// ---------------------------------------------------------------------------
// Silent refresh helper
// Calls the backend refresh endpoint directly (bypasses interceptors to avoid
// infinite loops). The HttpOnly refresh cookie is sent automatically.
// ---------------------------------------------------------------------------

async function silentRefresh(): Promise<string> {
  // Use a plain fetch to avoid re-triggering these interceptors
  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Refresh failed');
  }

  // Backend wraps every response in { success, message, data } — unwrap it.
  const body = (await response.json()) as {
    success: boolean;
    message: string;
    data?: { accessToken: string };
  };

  if (!body.success || !body.data?.accessToken) {
    throw new Error('Refresh failed');
  }

  return body.data.accessToken;
}

// ---------------------------------------------------------------------------
// Logout broadcast
// Allows any component to react when the session is definitively expired.
// ---------------------------------------------------------------------------

export const AUTH_LOGOUT_EVENT = 'ascms:auth:logout' as const;

function broadcastLogout() {
  window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
}

// ---------------------------------------------------------------------------
// Request interceptor
// Attaches the current access token as a Bearer header on every request.
// ---------------------------------------------------------------------------

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => Promise.reject(err),
);

// ---------------------------------------------------------------------------
// Response interceptor
// On 401: attempt silent refresh once, then retry the original request.
// On double failure: broadcast logout so AuthContext can clean up.
// ---------------------------------------------------------------------------

apiClient.interceptors.response.use(
  (response) => response,
  async (err: AxiosError) => {
    const originalConfig = err.config as RetryableConfig | undefined;

    if (!isUnauthorizedError(err) || !originalConfig || originalConfig._retried) {
      return Promise.reject(err);
    }

    // Mark so we never retry twice
    originalConfig._retried = true;

    if (isRefreshing) {
      // Another request already triggered a refresh — join the queue
      try {
        const newToken = await queueRequest();
        originalConfig.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalConfig);
      } catch (queueErr) {
        return Promise.reject(queueErr);
      }
    }

    isRefreshing = true;

    try {
      const newToken = await silentRefresh();
      setAccessToken(newToken);
      flushQueue(newToken);
      originalConfig.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalConfig);
    } catch (refreshErr) {
      rejectQueue(refreshErr);
      clearAccessToken();
      broadcastLogout();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);
