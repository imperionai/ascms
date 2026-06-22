// src/lib/auth/jwt.ts
// JWT utilities using jose — Edge Runtime compatible (required for Next.js middleware)
// Do NOT use jsonwebtoken — it is not Edge-compatible
// Access token: 15 minutes | Refresh token: 7 days

import { SignJWT, jwtVerify } from 'jose'

// ── Payload Types ──────────────────────────────────────────────────────────────

export interface JWTPayload {
  userId:   number
  username: string
  role:     'ADMIN' | 'COACH' | 'STUDENT'
}

// Refresh tokens carry an extra tokenId field.
// This lets the service identify the specific token during refresh
// and look up the user to check their status — without a sessions table.
export interface RefreshTokenPayload extends JWTPayload {
  tokenId: string
}

export interface TokenPair {
  accessToken:        string
  refreshToken:       string
  refreshTokenId:     string  // returned so the service can log it if needed
}

// ── Secrets ────────────────────────────────────────────────────────────────────

function getAccessSecret(): Uint8Array {
  if (!process.env.JWT_ACCESS_SECRET) throw new Error('JWT_ACCESS_SECRET not set')
  return new TextEncoder().encode(process.env.JWT_ACCESS_SECRET)
}

function getRefreshSecret(): Uint8Array {
  if (!process.env.JWT_REFRESH_SECRET) throw new Error('JWT_REFRESH_SECRET not set')
  return new TextEncoder().encode(process.env.JWT_REFRESH_SECRET)
}

// ── Sign Access Token ──────────────────────────────────────────────────────────

export async function signAccessToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_ACCESS_EXPIRES_IN ?? '15m')
    .sign(getAccessSecret())
}

// ── Sign Refresh Token ─────────────────────────────────────────────────────────
// Returns the signed token string AND the tokenId embedded inside it.
// The tokenId is a random UUID generated at sign time.
// On /api/auth/refresh, we extract the tokenId from the verified payload
// and use it to look up the user — confirming they are still ACTIVE
// before issuing a new access token.

export async function signRefreshToken(
  payload: JWTPayload
): Promise<{ token: string; tokenId: string }> {
  const tokenId = crypto.randomUUID()

  const token = await new SignJWT({ ...payload, tokenId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_REFRESH_EXPIRES_IN ?? '7d')
    .sign(getRefreshSecret())

  return { token, tokenId }
}

// ── Verify Access Token ────────────────────────────────────────────────────────
// Returns the typed payload on success.
// THROWS on failure — callers must catch (middleware handles this already).

export async function verifyAccessToken(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, getAccessSecret())
  return payload as unknown as JWTPayload
}

// ── Verify Refresh Token ───────────────────────────────────────────────────────
// Returns the typed payload (including tokenId) on success.
// THROWS on failure — the refresh route handler must catch.

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  const { payload } = await jwtVerify(token, getRefreshSecret())
  return payload as unknown as RefreshTokenPayload
}

// ── Sign Token Pair ────────────────────────────────────────────────────────────
// Convenience function — signs both tokens in parallel.

export async function signTokenPair(payload: JWTPayload): Promise<TokenPair> {
  const [accessToken, { token: refreshToken, tokenId: refreshTokenId }] =
    await Promise.all([
      signAccessToken(payload),
      signRefreshToken(payload),
    ])

  return { accessToken, refreshToken, refreshTokenId }
}