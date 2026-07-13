// src/lib/validators/coach.ts
// Zod validation schemas for coach management.
// Follows src/lib/validators/student.ts conventions exactly.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'
import { passwordSchema } from '@/lib/validators/password'

// ── List Coaches Schema ───────────────────────────────────────────────────────

export const listCoachesSchema = paginationSchema.extend({
  status: z
    .enum(['ACTIVE', 'INACTIVE', 'SUSPENDED'])
    .optional(),
  search: z
    .string()
    .max(100, 'Search term must not exceed 100 characters')
    .trim()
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
})

export type ListCoachesInput = z.infer<typeof listCoachesSchema>

// ── Create Coach Schema ───────────────────────────────────────────────────────
// username normalized to lowercase + trim before storage.
// password is admin-set at creation time — see src/lib/validators/password.ts
// for the shared length policy (8–100 chars, no complexity requirements).

export const createCoachSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2,   'Full name must be at least 2 characters')
    .max(100, 'Full name must not exceed 100 characters'),

  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number'),

  password: passwordSchema,

  username: z
    .string()
    .min(3,  'Username must be at least 3 characters')
    .max(50, 'Username must not exceed 50 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores'
    )
    .transform((val) => val.toLowerCase().trim()),

  specialization: z
    .string()
    .max(200, 'Specialization must not exceed 200 characters')
    .trim()
    .optional()
    .nullable(),
})

export type CreateCoachInput = z.infer<typeof createCoachSchema>

// ── Update Coach Schema ───────────────────────────────────────────────────────
// username    → never updatable (locked at creation)
// userId      → never updatable (system field)
// joiningDate → never updatable (system field)

export const updateCoachSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2,   'Full name must be at least 2 characters')
    .max(100, 'Full name must not exceed 100 characters')
    .optional(),

  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number')
    .optional(),

  specialization: z
    .string()
    .max(200, 'Specialization must not exceed 200 characters')
    .trim()
    .optional()
    .nullable(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
)

export type UpdateCoachInput = z.infer<typeof updateCoachSchema>

// ── Coach Status Schema ───────────────────────────────────────────────────────
// SUSPENDED intentionally excluded — cannot be set via API.
// List filter allows SUSPENDED for viewing purposes only.

export const coachStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], {
    error: 'Status must be ACTIVE or INACTIVE',
  }),
})

export type CoachStatusInput = z.infer<typeof coachStatusSchema>