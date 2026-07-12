// src/lib/validators/payment.ts
// Zod validation schemas for payment management.
// Follows src/lib/validators/fee.ts and batch.ts conventions.
// createOrderSchema, verifyPaymentSchema -- unchanged from stub.
// listPaymentsSchema -- added for GET /api/admin/payments.
// offlinePaymentSchema -- Phase 8.1: supports partial payments, exact-match
// restriction removed. See offlinePaymentService for the remaining-balance
// validation, which requires a DB read this schema doesn't have access to.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// -- Create Order Schema -----------------------------------------------------
// Student initiates online payment for a specific fee record.

export const createOrderSchema = z.object({
  feeRecordId: z.number().int().positive(),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>

// -- Verify Payment Schema ---------------------------------------------------
// Student submits Razorpay callback fields for signature verification.
// feeRecordId is required to locate the existing PENDING Payment row.

export const verifyPaymentSchema = z.object({
  razorpayOrderId:   z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  feeRecordId:       z.number().int().positive(),
})

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>

// -- Offline Payment Schema ---------------------------------------------------
// Admin manually records a cash/offline payment for a fee record.
// Supports partial payments -- amount just needs to be positive; the service
// layer validates it doesn't exceed the remaining balance (which requires a
// DB read the validator doesn't have access to). Razorpay (ONLINE) payments
// are not affected by this schema -- they always collect the full remaining
// balance automatically, with no user-entered amount at all.

export const offlinePaymentSchema = z.object({
  feeRecordId: z.number().int().positive(),
  amount:      z.number().positive('Amount must be greater than zero'),
  notes:       z.string().max(500).optional(),
})

export type OfflinePaymentInput = z.infer<typeof offlinePaymentSchema>

// -- List Payments Schema ----------------------------------------------------
// Admin lists payment records with optional filters.
// All numeric query params use z.coerce -- query strings are always strings.
//
// Phase 8.1 Batch 8b: added search (student name/username/ID), sportId,
// batchId -- the shared Sport->Batch cascading filter bar.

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

  sportId: z.coerce
    .number()
    .int()
    .positive('Sport ID must be a positive integer')
    .optional(),

  batchId: z.coerce
    .number()
    .int()
    .positive('Batch ID must be a positive integer')
    .optional(),

  search: z
    .string()
    .trim()
    .max(100, 'Search term must not exceed 100 characters')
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