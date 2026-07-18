// src/app/api/admin/health/route.ts
// GET /api/admin/health
// Admin only — detailed per-service diagnostics. Role enforcement handled
// by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// Moved here from the now-public, minimal GET /api/health (see that file's
// comment) — this is where the original detailed breakdown lives now,
// gated behind authentication instead of exposed to anonymous callers.

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface ServiceHealth {
  name: string
  status: 'healthy' | 'degraded' | 'down'
  latencyMs?: number
  error?: string
}

export async function GET() {
  const services: ServiceHealth[] = []
  const startTime = Date.now()

  // 1. Database
  try {
    const dbStart = Date.now()
    await prisma.$queryRaw`SELECT 1`
    services.push({
      name: 'database',
      status: 'healthy',
      latencyMs: Date.now() - dbStart,
    })
  } catch {
    services.push({
      name: 'database',
      status: 'down',
      error: 'Cannot connect to PostgreSQL',
    })
  }

  // 2. Razorpay config
  services.push({
    name: 'razorpay',
    status:
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
        ? 'healthy'
        : 'degraded',
    error:
      !process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET
        ? 'Razorpay credentials missing'
        : undefined,
  })

  // 3. WhatsApp config
  services.push({
    name: 'whatsapp',
    status:
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
        ? 'healthy'
        : 'degraded',
    error:
      !process.env.WHATSAPP_ACCESS_TOKEN
        ? 'WhatsApp access token missing'
        : undefined,
  })

  // 4. JWT config
  services.push({
    name: 'jwt',
    status:
      process.env.JWT_ACCESS_SECRET && process.env.JWT_REFRESH_SECRET
        ? 'healthy'
        : 'down',
    error:
      !process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET
        ? 'JWT secrets missing'
        : undefined,
  })

  // 5. Settings table
  try {
    const settingsStart = Date.now()
    await prisma.setting.findFirst({ where: { key: 'maintenance_mode' } })
    services.push({
      name: 'settings',
      status: 'healthy',
      latencyMs: Date.now() - settingsStart,
    })
  } catch {
    services.push({
      name: 'settings',
      status: 'degraded',
      error: 'Cannot read settings table',
    })
  }

  const allHealthy = services.every((s) => s.status === 'healthy')
  const anyDown = services.some((s) => s.status === 'down')

  return NextResponse.json(
    {
      success: true,
      message: allHealthy ? 'All systems operational' : 'Some services degraded',
      data: {
        status: anyDown ? 'down' : allHealthy ? 'healthy' : 'degraded',
        totalLatencyMs: Date.now() - startTime,
        services,
        timestamp: new Date().toISOString(),
      },
    },
    { status: anyDown ? 503 : 200 }
  )
}