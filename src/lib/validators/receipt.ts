// src/lib/validators/receipt.ts
// Zod validation schemas for receipt management.
// Follows src/lib/validators/fee.ts and payment.ts conventions exactly.
// Receipt creation is internal — no create schema needed.
// listReceiptsSchema used for GET /api/admin/receipts.
//
// Phase 8.1 Batch 8b: added search (student name/username/ID), sportId,
// batchId, and status. Receipt has no native status column — status
// filters on the FeeStatus of the receipt's underlying FeeRecord
// (Receipt → Payment → FeeRecord → FeeStatus), including OVERDUE's lazy
// (never-stored) computation, same as Fees' own status filter.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── List Receipts Schema ────────────────────────────────────────────────────────
// Admin lists receipts with optional filters.
// All numeric query params use z.coerce — query strings are always strings.

export const listReceiptsSchema = paginationSchema.extend({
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

  year: z.coerce
    .number()
    .int()
    .min(2024, 'Year must be 2024 or later')
    .optional(),

  month: z.coerce
    .number()
    .int()
    .min(1,  'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12')
    .optional(),

  status: z
    .enum(['PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'WAIVED'], {
      error: 'Status must be PENDING, PARTIAL, PAID, OVERDUE, or WAIVED',
    })
    .optional(),
})

export type ListReceiptsInput = z.infer<typeof listReceiptsSchema>