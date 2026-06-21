// src/lib/auth/jwt.ts
// JWT utilities using jose — Edge Runtime compatible (required for Next.js middleware)
// Do NOT use jsonwebtoken — it is not Edge-compatible
// Access token: 15 minutes | Refresh token: 7 days

import { SignJWT, jwtVerify } from 'jose'

export interface JWTPayload {
  userId: number
  username: string
  role: 'ADMIN' | 'COACH' | 'STUDENT'
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

function getAccessSecret(): Uint8Array {
  if (!process.env.JWT_ACCESS_SECRET) throw new Error('JWT_ACCESS_SECRET not set')
  return new TextEncoder().encode(process.env.JWT_ACCESS_SECRET)
}

function getRefreshSecret(): Uint8Array {
  if (!process.env.JWT_REFRESH_SECRET) throw new Error('JWT_REFRESH_SECRET not set')
  return new TextEncoder().encode(process.env.JWT_REFRESH_SECRET)
}

export async function signAccessToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_ACCESS_EXPIRES_IN ?? '15m')
    .sign(getAccessSecret())
}

export async function signRefreshToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_REFRESH_EXPIRES_IN ?? '7d')
    .sign(getRefreshSecret())
}

export async function verifyAccessToken(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, getAccessSecret())
  return payload as unknown as JWTPayload
}

export async function verifyRefreshToken(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, getRefreshSecret())
  return payload as unknown as JWTPayload
}

export async function signTokenPair(payload: JWTPayload): Promise<TokenPair> {
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(payload),
    signRefreshToken(payload),
  ])
  return { accessToken, refreshToken }
}