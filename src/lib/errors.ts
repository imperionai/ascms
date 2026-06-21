// src/lib/errors.ts
// Custom error class for structured, typed error handling
// All API routes catch AppError and return the correct HTTP status + message

export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true

    Object.setPrototypeOf(this, AppError.prototype)
  }
}

// ── Pre-defined error factories ────────────────────────────────────────────

export const Errors = {
  // Auth
  INVALID_CREDENTIALS: () => new AppError('Invalid username or password', 401, 'INVALID_CREDENTIALS'),
  TOKEN_EXPIRED: () => new AppError('Token has expired', 401, 'TOKEN_EXPIRED'),
  TOKEN_INVALID: () => new AppError('Invalid token', 401, 'TOKEN_INVALID'),
  UNAUTHORIZED: () => new AppError('Unauthorized', 401, 'UNAUTHORIZED'),
  FORBIDDEN: () => new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'),

  // Resources
  NOT_FOUND: (resource: string) => new AppError(`${resource} not found`, 404, 'NOT_FOUND'),
  ALREADY_EXISTS: (resource: string) => new AppError(`${resource} already exists`, 409, 'ALREADY_EXISTS'),

  // Validation
  VALIDATION_ERROR: (message: string) => new AppError(message, 400, 'VALIDATION_ERROR'),

  // Batch / Registration
  BATCH_FULL: () => new AppError('This batch is at full capacity', 400, 'BATCH_FULL'),
  BATCH_INACTIVE: () => new AppError('This batch is no longer accepting registrations', 400, 'BATCH_INACTIVE'),

  // Payments
  PAYMENT_FAILED: () => new AppError('Payment verification failed', 400, 'PAYMENT_FAILED'),
  DUPLICATE_PAYMENT: () => new AppError('This fee has already been paid', 409, 'DUPLICATE_PAYMENT'),

  // System
  MAINTENANCE_MODE: () => new AppError('System is under maintenance. Please try again later.', 503, 'MAINTENANCE_MODE'),
  INTERNAL: () => new AppError('An unexpected error occurred', 500, 'INTERNAL_ERROR'),
}

// ── Error handler for API routes ───────────────────────────────────────────

import { NextResponse } from 'next/server'

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError && error.isOperational) {
    return NextResponse.json(
      { success: false, message: error.message, code: error.code },
      { status: error.statusCode }
    )
  }

  console.error('[ASCMS] Unhandled error:', error)
  return NextResponse.json(
    { success: false, message: 'An unexpected error occurred', code: 'INTERNAL_ERROR' },
    { status: 500 }
  )
}