// src/middleware.ts
// Next.js Edge Middleware — runs on every request before rendering
// Responsibilities:
//   1. Maintenance mode gate (reads MAINTENANCE_MODE env var)
//   2. Authentication check (verifies JWT from Authorization header or cookie)
//   3. Role-based route protection

import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

// Routes that never require authentication
const PUBLIC_ROUTES = [
  '/login',
  '/maintenance',
  '/api/health',
  '/api/auth/login',
  '/api/auth/refresh',
]

// Route prefix to required role mapping
const ROLE_ROUTES: Record<string, string[]> = {
  '/admin': ['ADMIN'],
  '/api/admin': ['ADMIN'],
  '/coach': ['COACH'],
  '/api/coach': ['COACH'],
  '/student': ['STUDENT'],
  '/api/student': ['STUDENT'],
}

export async function proxy(request: NextRequest) {


  const { pathname } = request.nextUrl
  // Allow all static files from the public folder
  if (pathname.includes('.')) {
    return NextResponse.next()
  }
  // ── 1. Allow public routes ───────────────────────────────────────────
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  // ── 2. Check maintenance mode ────────────────────────────────────────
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

  // ── 3. Verify JWT ─────────────────────────────────────────────────────
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : request.cookies.get('ascms_access_token')?.value

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET)
    const { payload } = await jwtVerify(token, secret)
    const role = payload.role as string

    // ── 4. Role-based access ─────────────────────────────────────────
    for (const [prefix, allowedRoles] of Object.entries(ROLE_ROUTES)) {
      if (pathname.startsWith(prefix) && !allowedRoles.includes(role)) {
        if (pathname.startsWith('/api/')) {
          return NextResponse.json(
            { success: false, message: 'Forbidden', code: 'FORBIDDEN' },
            { status: 403 }
          )
        }
        return NextResponse.redirect(new URL('/login', request.url))
      }
    }

    // Attach user info to request headers for downstream use
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-user-id', String(payload.userId))
    requestHeaders.set('x-user-role', role)
    requestHeaders.set('x-username', String(payload.username))

    return NextResponse.next({ request: { headers: requestHeaders } })
  } catch {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Token is invalid or expired', code: 'TOKEN_INVALID' },
        { status: 401 }
      )
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}