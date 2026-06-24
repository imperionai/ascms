// src/lib/validators/payment.ts
// Zod validation schemas for payment management.
// Follows src/lib/validators/fee.ts and batch.ts conventions.
// createOrderSchema, verifyPaymentSchema, offlinePaymentSchema — unchanged from stub.
// listPaymentsSchema — added for GET /api/admin/payments.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── Create Order Schema ─────────────────────────────────────────────────────────
// Student initiates online payment for a specific fee record.

export const createOrderSchema = z.object({
  feeRecordId: z.number().int().positive(),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>

// ── Verify Payment Schema ───────────────────────────────────────────────────────
// Student submits Razorpay callback fields for signature verification.
// feeRecordId is required to locate the existing PENDING Payment row.

export const verifyPaymentSchema = z.object({
  razorpayOrderId:   z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  feeRecordId:       z.number().int().positive(),
})

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>

// ── Offline Payment Schema ──────────────────────────────────────────────────────
// Admin manually records a cash/offline payment for a fee record.
// amount must equal FeeRecord.amount exactly — no partial payments in v1.

export const offlinePaymentSchema = z.object({
  feeRecordId: z.number().int().positive(),
  amount:      z.number().positive(),
  notes:       z.string().max(500).optional(),
})

export type OfflinePaymentInput = z.infer<typeof offlinePaymentSchema>

// ── List Payments Schema ────────────────────────────────────────────────────────
// Admin lists payment records with optional filters.
// All numeric query params use z.coerce — query strings are always strings.

export const listPaymentsSchema = paginationSchema.extend({
  feeRecordId: z.coerce
    .number()
    .int()
    .positive('Fee record ID must be a positive integer')
    .optional(),

  studentId: z.coerce
    .number()
    .int()
    .positive('Student ID must be a positive integer')
    .optional(),

  method: z
    .enum(['ONLINE', 'OFFLINE'], {
      error: 'Method must be ONLINE or OFFLINE',
    })
    .optional(),

  status: z
    .enum(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'], {
      error: 'Status must be PENDING, COMPLETED, FAILED, or REFUNDED',
    })
    .optional(),
})

export type ListPaymentsInput = z.infer<typeof listPaymentsSchema>