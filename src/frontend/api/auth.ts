import { get, post } from './request';
import type { LoginCredentials, LoginResponse, MeResponse, RefreshResponse } from '@/frontend/types/auth';

/**
 * POST /api/auth/login
 * Backend lowercases the username — we mirror that client-side before
 * sending so what the user sees in the field matches what is stored.
 */
export async function loginApi(credentials: LoginCredentials): Promise<LoginResponse> {
  return post<LoginResponse>('/auth/login', {
    username: credentials.username.toLowerCase().trim(),
    password: credentials.password,
  });
}

/**
 * POST /api/auth/logout
 * Backend clears the HttpOnly refresh cookie.
 */
export async function logoutApi(): Promise<void> {
  await post<void>('/auth/logout');
}

/**
 * POST /api/auth/refresh
 * Uses the HttpOnly cookie (sent automatically via withCredentials).
 * Returns a new access token.
 * Note: this is also called internally by the interceptor via fetch()
 * to avoid interceptor re-entrancy — this export is for direct usage.
 */
export async function refreshApi(): Promise<RefreshResponse> {
  return post<RefreshResponse>('/auth/refresh');
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
export async function meApi(): Promise<MeResponse> {
  return get<MeResponse>('/auth/me');
}
