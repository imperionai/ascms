// src/app/api/health/route.ts
// GET /api/health
// Public endpoint for uptime monitoring (Vercel, UptimeRobot, Pingdom, etc.)
// — proxy.ts PUBLIC_ROUTES intentionally leaves this unauthenticated so
// external monitors can reach it without credentials.
//
// Deliberately minimal: does NOT expose database connectivity/latency,
// third-party integration configuration status (Razorpay/WhatsApp/JWT),
// or any other infrastructure detail — that information has real
// reconnaissance value to an attacker mapping the app's stack, and
// monitoring tools only need a binary healthy/unhealthy signal.
//
// For detailed per-service diagnostics, use the admin-only
// GET /api/admin/health endpoint instead (requires ADMIN auth via
// proxy.ts ROLE_ROUTES).

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Minimal liveness check — confirms the app can reach the database
    // at all, without exposing latency, error detail, or which specific
    // service failed.
    await prisma.$queryRaw`SELECT 1`

    return NextResponse.json(
      {
        status:    'ok',
        timestamp: new Date().toISOString(),
        version:   process.env.APP_VERSION ?? '1.0.0',
      },
      { status: 200 }
    )
  } catch {
    return NextResponse.json(
      {
        status:    'down',
        timestamp: new Date().toISOString(),
        version:   process.env.APP_VERSION ?? '1.0.0',
      },
      { status: 503 }
    )
  }
}