// src/lib/auth/auth.service.ts
// Authentication business logic — called by route handlers in Phase 3.
// No HTTP concerns here (no NextRequest / NextResponse).
// All four auth operations: login, logout, refresh, me.

import { prisma } from '@/lib/prisma'
import { comparePassword } from '@/lib/auth/password'
import { signAccessToken, signTokenPair, verifyRefreshToken } from '@/lib/auth/jwt'
import { logger } from '@/lib/logger'
import type { LoginInput } from '@/lib/validators/auth'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface RequestMeta {
  ipAddress?: string
  userAgent?: string
}

export interface LoginResult {
  accessToken:  string
  refreshToken: string
  user: {
    id:       number
    username: string
    role:     string
  }
}

export interface MeResult {
  id:       number
  username: string
  role:     string
  status:   string
}

// ── Auth Service Error ─────────────────────────────────────────────────────────
// A typed error class so route handlers can distinguish auth failures
// from unexpected crashes and return the correct HTTP status code.

export class AuthServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 401
  ) {
    super(message)
    this.name = 'AuthServiceError'
  }
}

// ── loginService ───────────────────────────────────────────────────────────────

export async function loginService(
  input: LoginInput,
  meta: RequestMeta
): Promise<LoginResult> {

  // 1. Find user by lowercase username
  //    input.username is already lowercased by the Zod validator transform
  const user = await prisma.user.findUnique({
    where: { username: input.username },
    select: {
      id:           true,
      username:     true,
      role:         true,
      status:       true,
      passwordHash: true,
    },
  })

  // 2. User not found — return generic message to prevent username enumeration
  if (!user) {
    await safeLog('LOGIN_FAILED', null, meta, { reason: 'User not found' })
    throw new AuthServiceError('Invalid username or password', 401)
  }

  // 3. Check user is ACTIVE
  //    Schema has three statuses: ACTIVE, INACTIVE, SUSPENDED
  //    Only ACTIVE users may log in
  if (user.status !== 'ACTIVE') {
    await safeLog('LOGIN_FAILED', user.id, meta, {
      reason: `Account status: ${user.status}`,
    })
    throw new AuthServiceError(
      'Your account has been disabled. Please contact the administrator.',
      403
    )
  }

  // 4. Verify password — bcrypt compare
  //    NEVER log the password or include it in error details
  const passwordValid = await comparePassword(input.password, user.passwordHash)
  if (!passwordValid) {
    await safeLog('LOGIN_FAILED', user.id, meta, { reason: 'Invalid password' })
    throw new AuthServiceError('Invalid username or password', 401)
  }

  // 5. Sign both tokens
  const tokenPayload = {
    userId:   user.id,
    username: user.username,
    role:     user.role as 'ADMIN' | 'COACH' | 'STUDENT',
  }

  const { accessToken, refreshToken } = await signTokenPair(tokenPayload)

  // 6. Write success audit log — failure must never break login
  await safeLog('LOGIN_SUCCESS', user.id, meta)

  return {
    accessToken,
    refreshToken,
    user: {
      id:       user.id,
      username: user.username,
      role:     user.role,
    },
  }
}

// ── logoutService ──────────────────────────────────────────────────────────────

export async function logoutService(
  userId: number,
  meta: RequestMeta
): Promise<void> {
  // JWT-only architecture — no session row to delete.
  // Logout is handled by the route handler clearing the HttpOnly cookie.
  // This function exists solely to write the audit log.
  await safeLog('LOGOUT', userId, meta)
}

// ── refreshService ─────────────────────────────────────────────────────────────

export async function refreshService(
  refreshToken: string
): Promise<{ accessToken: string }> {

  // 1. Verify refresh token signature and expiry
  //    verifyRefreshToken throws if invalid or expired — catch in route handler
  let payload: Awaited<ReturnType<typeof verifyRefreshToken>>
  try {
    payload = await verifyRefreshToken(refreshToken)
  } catch {
    throw new AuthServiceError('Invalid or expired refresh token', 401)
  }

  const { userId, username, role } = payload

  // 2. Look up user — confirm they still exist and are ACTIVE
  //    This is the key check that makes JWT-only revocation work:
  //    A disabled user is blocked on their next refresh (max 15 min window)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true },
  })

  if (!user) {
    throw new AuthServiceError('User no longer exists', 401)
  }

  if (user.status !== 'ACTIVE') {
    throw new AuthServiceError(
      'Your account has been disabled. Please contact the administrator.',
      403
    )
  }

  // 3. Issue new access token
  const accessToken = await signAccessToken({ userId, username, role })

  // 4. Audit log — failure must never break refresh
  await safeLog('TOKEN_REFRESH', userId, {})

  return { accessToken }
}

// ── getMeService ───────────────────────────────────────────────────────────────

export async function getMeService(userId: number): Promise<MeResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id:       true,
      username: true,
      role:     true,
      status:   true,
    },
  })

  if (!user) {
    throw new AuthServiceError('User not found', 404)
  }

  return {
    id:       user.id,
    username: user.username,
    role:     user.role,
    status:   user.status,
  }
}

// ── safeLog ────────────────────────────────────────────────────────────────────
// Internal wrapper — logging failures must NEVER break any auth operation.
// All auth log calls go through here, never directly to logger.auth().

async function safeLog(
  action: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT' | 'TOKEN_REFRESH',
  userId: number | null,
  meta: RequestMeta,
  details?: Record<string, unknown>
): Promise<void> {
  try {
    await logger.auth(
      action,
      details,
      userId ?? undefined,
      { ip: meta.ipAddress, ua: meta.userAgent }
    )
  } catch {
    // Intentionally swallowed.
    // A logging failure must never cause an auth operation to fail.
    // The console.error in logger.ts already handles visibility.
  }
}