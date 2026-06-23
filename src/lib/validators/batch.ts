// src/lib/validators/batch.ts
// Zod validation schemas for batch management.
// Follows src/lib/validators/coach.ts conventions exactly.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── List Batches Schema ───────────────────────────────────────────────────────
// isActive filter coerced from query-string "true"/"false" → boolean.
// sportId filter coerced from query-string number string → Int.

export const listBatchesSchema = paginationSchema.extend({
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),

  sportId: z
    .string()
    .regex(/^\d+$/, 'sportId must be a positive integer')
    .transform((v) => parseInt(v, 10))
    .optional(),

  search: z
    .string()
    .max(100, 'Search term must not exceed 100 characters')
    .trim()
    .optional(),
})

export type ListBatchesInput = z.infer<typeof listBatchesSchema>

// ── Create Batch Schema ───────────────────────────────────────────────────────
// All fields required — coachId and schedule are non-nullable in the schema.
// monthlyFee accepted as number; stored as Decimal by Prisma.
// currentCount is never accepted — set by Prisma default(0).

export const createBatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2,   'Batch name must be at least 2 characters')
    .max(100, 'Batch name must not exceed 100 characters'),

  sportId: z
    .number({
      error: 'Sport must be a valid ID',
    })
    .int()
    .positive('Sport must be a valid ID'),

  coachId: z
    .number({
      error: 'Coach must be a valid ID',
    })
    .int()
    .positive('Coach must be a valid ID'),

  schedule: z
    .string()
    .trim()
    .min(2,   'Schedule must be at least 2 characters')
    .max(200, 'Schedule must not exceed 200 characters'),

  maxCapacity: z
    .number({
      error: 'Max capacity must be a number',
    })
    .int('Max capacity must be a whole number')
    .min(1, 'Max capacity must be at least 1'),

  monthlyFee: z
    .number({
      error: 'Monthly fee must be a number',
    })
    .positive('Monthly fee must be greater than 0')
    .multipleOf(0.01, 'Monthly fee must not exceed 2 decimal places'),
})

export type CreateBatchInput = z.infer<typeof createBatchSchema>

// ── Update Batch Schema ───────────────────────────────────────────────────────
// isActive excluded — managed exclusively by the status route.
// currentCount excluded — read-only, owned by registration + transfer flows.
// At least one field must be provided.

export const updateBatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2,   'Batch name must be at least 2 characters')
    .max(100, 'Batch name must not exceed 100 characters')
    .optional(),

  coachId: z
    .number({
      error: 'Coach must be a valid ID',
    })
    .int()
    .positive('Coach must be a valid ID')
    .optional(),

  schedule: z
    .string()
    .trim()
    .min(2,   'Schedule must be at least 2 characters')
    .max(200, 'Schedule must not exceed 200 characters')
    .optional(),

  maxCapacity: z
    .number({
      error: 'Max capacity must be a number',
    })
    .int('Max capacity must be a whole number')
    .min(1, 'Max capacity must be at least 1')
    .optional(),

  monthlyFee: z
    .number({
      error: 'Monthly fee must be a number',
    })
    .positive('Monthly fee must be greater than 0')
    .multipleOf(0.01, 'Monthly fee must not exceed 2 decimal places')
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
)

export type UpdateBatchInput = z.infer<typeof updateBatchSchema>

// ── Batch Status Schema ───────────────────────────────────────────────────────
// Batch.isActive is a Boolean — not a status string enum.
// Accepts explicit boolean value from request body.

export const batchStatusSchema = z.object({
  isActive: z.boolean({
    error: 'isActive must be a boolean',
  }),
})

export type BatchStatusInput = z.infer<typeof batchStatusSchema>