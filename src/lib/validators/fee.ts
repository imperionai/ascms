// src/lib/validators/fee.ts
// Zod validation schemas for fee management.
// Follows src/lib/validators/student.ts and batch.ts conventions exactly.
// All IDs are Int (number), not string/cuid.
// status filter uses FeeStatus enum values: PENDING | PAID | OVERDUE | WAIVED
// OVERDUE is a valid filter value — translated to a DB-level query in the service layer.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── Generate Fees Schema ────────────────────────────────────────────────────────
// Admin triggers fee generation for a specific month + year.
// month: 1–12 (calendar month)
// year:  4-digit calendar year, floor 2024

export const generateFeeSchema = z.object({
  month: z
    .number({
      error: 'Month must be a number',
    })
    .int('Month must be an integer')
    .min(1,  'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12'),

  year: z
    .number({
      error: 'Year must be a number',
    })
    .int('Year must be an integer')
    .min(2024, 'Year must be 2024 or later'),
})

export type GenerateFeeInput = z.infer<typeof generateFeeSchema>

// ── List Fees Schema ────────────────────────────────────────────────────────────
// Admin lists fee records with optional filters.
// All numeric query params require z.coerce (query strings are always strings).
// status = OVERDUE translates to { status: PENDING, dueDate: { lt: now } } in service.

export const listFeesSchema = paginationSchema.extend({
  studentId: z.coerce
    .number()
    .int()
    .positive('Student ID must be a positive integer')
    .optional(),

  month: z.coerce
    .number()
    .int()
    .min(1,  'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12')
    .optional(),

  year: z.coerce
    .number()
    .int()
    .min(2024, 'Year must be 2024 or later')
    .optional(),

  status: z
    .enum(['PENDING', 'PAID', 'OVERDUE', 'WAIVED'], {
      error: 'Status must be PENDING, PAID, OVERDUE, or WAIVED',
    })
    .optional(),
})

export type ListFeesInput = z.infer<typeof listFeesSchema>

// ── Waive Fee Schema ────────────────────────────────────────────────────────────
// PATCH /api/admin/fees/[id]/waive
// No required body — id comes from the route param (validated via idParamSchema).
// Schema exists for forward-compatibility and to make the intent explicit.

export const waiveFeeSchema = z.object({})

export type WaiveFeeInput = z.infer<typeof waiveFeeSchema>