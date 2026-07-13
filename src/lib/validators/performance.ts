// src/lib/validators/performance.ts
// Zod validation schemas for performance management.
// Follows src/lib/validators/fee.ts and payment.ts conventions exactly.
// All IDs are Int (number), not string/cuid.
// Ratings (punctuality, technique, fitness, discipline) are 1-5 integers.
// Attendance is intentionally excluded — deferred to a future standalone Attendance module.

import { z } from 'zod'
import { paginationSchema } from '@/lib/validators/common'

// ── Rating Schema ────────────────────────────────────────────────────────────
// Shared 1-5 integer rating, reused across punctuality/technique/fitness/discipline.
// Takes a field label so error messages stay field-specific without duplicating
// the min/max/int logic four times.

const performanceRatingSchema = (label: string) =>
  z.coerce
    .number({
      error: `${label} must be a number`,
    })
    .int(`${label} must be an integer`)
    .min(1, `${label} must be between 1 and 5`)
    .max(5, `${label} must be between 1 and 5`)

// ── Create Performance Schema ──────────────────────────────────────────────
// Coach records a single evaluation for a student on a given date.
// coachId is never accepted from the client — resolved server-side from the JWT.
// studentId ownership (coach must be assigned to the student's batch) is
// verified in the service layer, not here.

export const createPerformanceSchema = z.object({
  studentId: z.coerce
    .number({
      error: 'Student must be a valid ID',
    })
    .int('Student ID must be an integer')
    .positive('Student ID must be a positive integer'),

  evaluationDate: z.coerce.date({
    error: 'Evaluation date must be a valid date',
  }),

  punctuality: performanceRatingSchema('Punctuality'),
  technique: performanceRatingSchema('Technique'),
  fitness: performanceRatingSchema('Fitness'),
  discipline: performanceRatingSchema('Discipline'),

  remarks: z
    .string()
    .max(500, 'Remarks must not exceed 500 characters')
    .trim()
    .optional()
    .nullable(),
})

export type CreatePerformanceInput = z.infer<typeof createPerformanceSchema>

// ── List Performance Schema ─────────────────────────────────────────────────
// Shared by GET /api/coach/performance and GET /api/student/performance.
// studentId is an optional filter for the coach route (narrow to one student);
// it is ignored by the student route, which always scopes to the caller's own
// records in the service layer regardless of any query param supplied.
// All numeric query params use z.coerce — query strings are always strings.

export const listPerformanceSchema = paginationSchema.extend({
  studentId: z.coerce
    .number()
    .int()
    .positive('Student ID must be a positive integer')
    .optional(),
  search: z
    .string()
    .max(100, 'Search term must not exceed 100 characters')
    .trim()
    .optional(),
})
export type ListPerformanceInput = z.infer<typeof listPerformanceSchema>