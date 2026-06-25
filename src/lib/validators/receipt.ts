// src/lib/validators/receipt.ts
// Zod validation schemas for receipt management.
// Follows src/lib/validators/fee.ts and payment.ts conventions exactly.
// Receipt creation is internal — no create schema needed.
// listReceiptsSchema used for GET /api/admin/receipts.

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
})

export type ListReceiptsInput = z.infer<typeof listReceiptsSchema>