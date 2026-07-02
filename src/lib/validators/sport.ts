// src/lib/validators/sport.ts
// Zod validation schemas for sport management.
// Follows src/lib/validators/batch.ts and coach.ts conventions exactly.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── List Sports Schema ────────────────────────────────────────────────────────
// isActive filter coerced from query-string "true"/"false" → boolean.
// search is case-insensitive substring match on name.

export const listSportsSchema = paginationSchema.extend({
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),

  search: z
    .string()
    .max(100, 'Search term must not exceed 100 characters')
    .trim()
    .optional(),
})

export type ListSportsInput = z.infer<typeof listSportsSchema>

// ── Create Sport Schema ───────────────────────────────────────────────────────
// name required, must be unique (validated at service layer, not here).
// description optional.
// isActive defaults to true via Prisma schema — never accepted as input.

export const createSportSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Sport name must be at least 2 characters')
    .max(100, 'Sport name must not exceed 100 characters'),

  description: z
    .string()
    .max(500, 'Description must not exceed 500 characters')
    .trim()
    .optional()
    .nullable(),
})

export type CreateSportInput = z.infer<typeof createSportSchema>

// ── Update Sport Schema ───────────────────────────────────────────────────────
// name and description both optional, but at least one must be provided.
// isActive is never updatable — managed exclusively by the status route.

export const updateSportSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Sport name must be at least 2 characters')
      .max(100, 'Sport name must not exceed 100 characters')
      .optional(),

    description: z
      .string()
      .max(500, 'Description must not exceed 500 characters')
      .trim()
      .optional()
      .nullable(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: 'At least one field must be provided for update' }
  )

export type UpdateSportInput = z.infer<typeof updateSportSchema>

// ── Sport Status Schema ───────────────────────────────────────────────────────
// isActive is a boolean toggle — activate or deactivate a sport.

export const sportStatusSchema = z.object({
  isActive: z.boolean({
    error: 'Status must be a boolean (true or false)',
  }),
})

export type SportStatusInput = z.infer<typeof sportStatusSchema>
