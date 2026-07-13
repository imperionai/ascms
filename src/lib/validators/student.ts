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
// fromBatchId identifies WHICH active sport assignment to move — required
// now that a student can hold several at once (see student.service.ts's
// transferStudentBatchService).

export const batchTransferSchema = z.object({
  fromBatchId: z
    .number({ error: 'Source batch must be a valid ID' })
    .int()
    .positive('Source batch must be a valid ID'),
  toBatchId: z
    .number({ error: 'Target batch must be a valid ID' })
    .int()
    .positive('Target batch must be a valid ID'),
})

export type BatchTransferInput = z.infer<typeof batchTransferSchema>

// ── Assign Batch Schema ───────────────────────────────────────────────────────
// Used when assigning a student to an ADDITIONAL sport/batch they are not
// currently enrolled in (Phase 8.1A).

export const assignBatchSchema = z.object({
  batchId: z
    .number({ error: 'Batch must be a valid ID' })
    .int()
    .positive('Batch must be a valid ID'),
})

export type AssignBatchInput = z.infer<typeof assignBatchSchema>

// ── Deactivate Sport Schema ───────────────────────────────────────────────────
// Used when ending a student's assignment to ONE specific sport/batch
// (Phase 8.1A). Reason is optional.

export const deactivateSportSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500, 'Reason must not exceed 500 characters')
    .optional(),
})

export type DeactivateSportInput = z.infer<typeof deactivateSportSchema>