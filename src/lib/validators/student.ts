// src/lib/validators/student.ts
// Zod validation schemas for student management.
// Replaces the incorrect stub from Phase 1.1.
// Follows src/lib/validators/registration.ts conventions exactly.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── List Students Schema ──────────────────────────────────────────────────────
// status filter maps to UserStatus enum: ACTIVE | INACTIVE | SUSPENDED

export const listStudentsSchema = paginationSchema.extend({
  status: z
    .enum(['ACTIVE', 'INACTIVE', 'SUSPENDED'])
    .optional(),
  search: z
    .string()
    .max(100, 'Search term must not exceed 100 characters')
    .trim()
    .optional(),
})

export type ListStudentsInput = z.infer<typeof listStudentsSchema>

// ── Update Student Schema ─────────────────────────────────────────────────────
// Only fields that are allowed to change after registration.
// username → never updatable (locked at registration)
// gender   → never updatable (locked at registration)
// userId   → never updatable (system field)

export const updateStudentSchema = z.object({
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

  address: z
    .string()
    .max(500, 'Address must not exceed 500 characters')
    .trim()
    .optional()
    .nullable(),

  guardianName: z
    .string()
    .max(100, 'Guardian name must not exceed 100 characters')
    .trim()
    .optional()
    .nullable(),

  guardianPhone: z
    .string()
    .regex(
      /^[6-9]\d{9}$/,
      'Guardian phone must be a valid 10-digit Indian mobile number'
    )
    .optional()
    .nullable(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
)

export type UpdateStudentInput = z.infer<typeof updateStudentSchema>

// ── Student Status Schema ─────────────────────────────────────────────────────
// Used for deactivate / reactivate endpoint.
// SUSPENDED is intentionally excluded — not a student self-service action.

export const studentStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], {
    error: 'Status must be ACTIVE or INACTIVE',
  }),
})

export type StudentStatusInput = z.infer<typeof studentStatusSchema>

// ── Batch Transfer Schema ─────────────────────────────────────────────────────

export const batchTransferSchema = z.object({
  batchId: z
    .number({
      error: 'Batch must be a valid ID',
    })
    .int()
    .positive('Batch must be a valid ID'),
})

export type BatchTransferInput = z.infer<typeof batchTransferSchema>