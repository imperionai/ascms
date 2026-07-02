// src/lib/validators/registration.ts
// Zod validation schema for student registration request submission.
// Mirrors src/lib/validators/auth.ts conventions exactly.
// All 10 schema corrections from compatibility review applied.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'
import { passwordSchema } from '@/lib/validators/password'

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

  sportId: z
    .number({ error: 'Sport must be a valid ID' })
    .int()
    .positive('Sport must be a valid ID'),

  batchId: z
    .number({ error: 'Batch must be a valid ID' })
    .int()
    .positive('Batch must be a valid ID'),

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

// ── List Registrations Schema ─────────────────────────────────────────────────

export const listRegistrationsSchema = paginationSchema.extend({
  status: z
    .enum(['PENDING', 'APPROVED', 'REJECTED'])
    .optional(),
})

export type ListRegistrationsInput = z.infer<typeof listRegistrationsSchema>