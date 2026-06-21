// src/lib/logger.ts
// Structured logging via the AppLogs database table (logs)
// 6 categories: AUTH, PAYMENT, REGISTRATION, ADMIN, SYSTEM, ERROR

import { prisma } from '@/lib/prisma'
import { LogCategory } from '@prisma/client'

interface LogPayload {
  userId?: number
  category: LogCategory
  action: string
  details?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
}

export async function createLog(payload: LogPayload): Promise<void> {
  try {
    await prisma.log.create({
      data: {
        userId: payload.userId ?? null,
        category: payload.category,
        action: payload.action,
        details: (payload.details ?? undefined) as object | undefined,
        ipAddress: payload.ipAddress ?? null,
        userAgent: payload.userAgent ?? null,
      },
    })
  } catch (error) {
    // Logger must never throw and crash the calling operation
    console.error('[ASCMS Logger] Failed to write log:', error)
  }
}

// Convenience wrappers for each category

export const logger = {
  auth: (action: string, details?: Record<string, unknown>, userId?: number, meta?: { ip?: string; ua?: string }) =>
    createLog({ category: 'AUTH', action, details, userId, ipAddress: meta?.ip, userAgent: meta?.ua }),

  payment: (action: string, details?: Record<string, unknown>, userId?: number) =>
    createLog({ category: 'PAYMENT', action, details, userId }),

  registration: (action: string, details?: Record<string, unknown>, userId?: number) =>
    createLog({ category: 'REGISTRATION', action, details, userId }),

  admin: (action: string, details?: Record<string, unknown>, userId?: number) =>
    createLog({ category: 'ADMIN', action, details, userId }),

  system: (action: string, details?: Record<string, unknown>) =>
    createLog({ category: 'SYSTEM', action, details }),

  error: (action: string, details?: Record<string, unknown>, userId?: number) =>
    createLog({ category: 'ERROR', action, details, userId }),
}