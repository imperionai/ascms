// src/lib/validators/registration.ts
// Zod validation schema for student registration request submission.
// Mirrors src/lib/validators/auth.ts conventions exactly.
// Phase 8.1: sportId/batchId (singular) replaced with sportBatches array —
// a student now selects one or more sports, each with exactly one batch,
// at submission time. See RegistrationBatchSelection in schema.prisma.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'
import { passwordSchema } from '@/lib/validators/password'

// ── Sport + Batch selection pair ──────────────────────────────────────────────
// Shared shape between submission and approval — a single (sportId, batchId)
// pair representing one selected sport and its chosen batch.

const sportBatchSelectionSchema = z.object({
  sportId: z
    .number({ error: 'Sport must be a valid ID' })
    .int()
    .positive('Sport must be a valid ID'),

  batchId: z
    .number({ error: 'Batch must be a valid ID' })
    .int()
    .positive('Batch must be a valid ID'),
})

export const registrationRequestSchema = z.object({

  // ── Required ─────────────────────────────────────────────────────────────

  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must not exceed 100 characters'),

  gender: z.enum(['MALE', 'FEMALE'], {
    error: 'Gender must be MALE or FEMALE',
  }),

  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number'),

  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must not exceed 50 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores'
    )
    .transform((val) => val.toLowerCase().trim()),

  sportBatches: z
    .array(sportBatchSelectionSchema)
    .min(1, 'Select at least one sport and batch')
    .refine(
      (arr) => new Set(arr.map((s) => s.batchId)).size === arr.length,
      { message: 'Duplicate batch selections are not allowed' }
    )
    .refine(
      (arr) => new Set(arr.map((s) => s.sportId)).size === arr.length,
      { message: 'Each sport can only be selected once' }
    ),

  password: passwordSchema,

  // ── Optional ─────────────────────────────────────────────────────────────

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
})

export type RegistrationRequestInput = z.infer<typeof registrationRequestSchema>

// ── Rejection Schema ──────────────────────────────────────────────────────────

export const rejectRegistrationSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5,   'Rejection reason must be at least 5 characters')
    .max(500, 'Rejection reason must not exceed 500 characters'),
})

export type RejectRegistrationInput = z.infer<typeof rejectRegistrationSchema>

// ── Approve Registration Schema ───────────────────────────────────────────────
// Optional body — only sent when the admin is resubmitting approval after one
// or more originally-selected batches became unavailable (see
// BatchUnavailableError in registration.service.ts). This represents the
// COMPLETE final resolved list, not a diff — every sport from the original
// registration must be present, each with its currently-intended batchId.
// Sports/batches that were never affected keep their original batchId;
// only the ones the admin had to replace differ from the original selection.

export const approveRegistrationSchema = z.object({
  batchSelections: z
    .array(sportBatchSelectionSchema)
    .min(1, 'At least one batch selection is required')
    .optional(),
})

export type ApproveRegistrationInput = z.infer<typeof approveRegistrationSchema>

// ── List Registrations Schema ─────────────────────────────────────────────────

export const listRegistrationsSchema = paginationSchema.extend({
  status: z
    .enum(['PENDING', 'APPROVED', 'REJECTED'])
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

export type ListRegistrationsInput = z.infer<typeof listRegistrationsSchema>