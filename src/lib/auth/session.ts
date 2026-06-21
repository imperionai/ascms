// src/lib/auth/session.ts
// Cookie management for auth tokens
// Access token: in-memory (client-side) — NOT in cookie for XSS protection
// Refresh token: HttpOnly cookie

import { cookies } from 'next/headers'

const REFRESH_COOKIE_NAME = 'ascms_refresh_token'

export async function setRefreshTokenCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
    path: '/',
  })
}

export async function getRefreshTokenCookie(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(REFRESH_COOKIE_NAME)?.value ?? null
}

export async function clearRefreshTokenCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(REFRESH_COOKIE_NAME)
}