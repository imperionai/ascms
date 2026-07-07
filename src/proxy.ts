// src/proxy.ts
// Next.js Edge Middleware — runs on every request before rendering
// Responsibilities:
//   1. Maintenance mode gate (reads MAINTENANCE_MODE env var)
//   2. Page routes: lightweight refresh-cookie presence check only
//   3. API routes: full JWT verification + role-based access control
//
// Page-level check is presence-only — no JWT verification, no DB query,
// no Prisma. The refresh cookie (ascms_refresh_token) is HttpOnly but
// still readable server-side by middleware, unlike the access token
// (in-memory client-side only, never sent on plain navigations).
// This check confirms a session *might* exist so the page can render;
// it is not the security boundary. Real verification happens when
// AuthProvider calls POST /api/auth/refresh on mount (full JWT + DB
// status check via refreshService()) and when any /api/* call is made
// (full JWT verification below). A missing/invalid/expired cookie that
// somehow passes this presence check will still fail both of those.

import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const REFRESH_COOKIE_NAME = 'ascms_refresh_token'

// Routes that never require authentication
const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/maintenance',
  '/register',
  '/api/health',
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/registration/submit',
  '/api/public/sports',
  '/api/public/batches',
]

// Route prefix to required role mapping — applies to /api/* only
const ROLE_ROUTES: Record<string, string[]> = {
  '/api/admin': ['ADMIN'],
  '/api/coach': ['COACH'],
  '/api/student': ['STUDENT'],
}

export async function proxy(request: NextRequest) {

  const { pathname } = request.nextUrl

  // Allow all static files from the public folder
  if (pathname.includes('.')) {
    return NextResponse.next()
  }

  // ── 1. Allow public routes ──────────────────────────────────────────
  // '/' must be an EXACT match, not a prefix match — every pathname in
  // the app starts with '/', so pathname.startsWith('/') would match
  // everything and disable auth entirely. Every other entry here keeps
  // prefix matching as before.
  const isPublicRoute = PUBLIC_ROUTES.some((route) =>
    route === '/' ? pathname === '/' : pathname.startsWith(route)
  )

  if (isPublicRoute) {
    return NextResponse.next()
  }

  // ── 2. Check maintenance mode ───────────────────────────────────────
  if (process.env.MAINTENANCE_MODE === 'true') {
    const isAdminRoute =
      pathname.startsWith('/admin') || pathname.startsWith('/api/admin')

    if (!isAdminRoute) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { success: false, message: 'System is under maintenance. Please try again later.', code: 'MAINTENANCE_MODE' },
          { status: 503 }
        )
      }
      return NextResponse.redirect(new URL('/maintenance', request.url))
    }
  }

  // ── 3. Page routes — refresh-cookie presence check only ────────────
  // No JWT verification, no DB query. Just confirms a session cookie
  // exists so AuthProvider gets the chance to actually restore it.
  if (!pathname.startsWith('/api/')) {
    const hasRefreshCookie = request.cookies.has(REFRESH_COOKIE_NAME)

    if (!hasRefreshCookie) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    return NextResponse.next()
  }

  // ── 4. Everything below this line applies to /api/* routes only ────
  // Unchanged: Authorization header required, full JWT verification,
  // role-based access control.

  // ── 4a. Verify JWT ───────────────────────────────────────────────────
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : undefined

  if (!token) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized', code: 'UNAUTHORIZED' },
      { status: 401 }
    )
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET)
    const { payload } = await jwtVerify(token, secret)
    const role = payload.role as string

    // ── 4b. Role-based access ─────────────────────────────────────────
    for (const [prefix, allowedRoles] of Object.entries(ROLE_ROUTES)) {
      if (pathname.startsWith(prefix) && !allowedRoles.includes(role)) {
        return NextResponse.json(
          { success: false, message: 'Forbidden', code: 'FORBIDDEN' },
          { status: 403 }
        )
      }
    }

    // Attach user info to request headers for downstream use
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-user-id', String(payload.userId))
    requestHeaders.set('x-user-role', role)
    requestHeaders.set('x-username', String(payload.username))

    return NextResponse.next({ request: { headers: requestHeaders } })
  } catch {
    return NextResponse.json(
      { success: false, message: 'Token is invalid or expired', code: 'TOKEN_INVALID' },
      { status: 401 }
    )
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}