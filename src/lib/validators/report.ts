// src/lib/validators/report.ts
// Zod validation schemas for the Reports & Analytics module.
// Follows src/lib/validators/fee.ts and payment.ts conventions exactly.
// All query params use z.coerce for numeric fields (query strings are always strings).

import { z } from 'zod'

// ── Shared date range ────────────────────────────────────────────────────────────
// Used by financial, payment, receipt, and export schemas.
// from/to are ISO date strings: YYYY-MM-DD

const dateRangeSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'from must be YYYY-MM-DD').optional(),
  to:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'to must be YYYY-MM-DD').optional(),
})

// ── Financial Report Schema ──────────────────────────────────────────────────────
// period=custom requires both from and to.

export const financialReportSchema = dateRangeSchema.extend({
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom'], {
    error: 'period must be daily, weekly, monthly, yearly, or custom',
  }).default('monthly'),
  year:  z.coerce.number().int().min(2024).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
}).refine(
  (data) => data.period !== 'custom' || (data.from !== undefined && data.to !== undefined),
  { message: 'from and to are required when period is custom' }
)

export type FinancialReportInput = z.infer<typeof financialReportSchema>

// ── Student Report Schema ────────────────────────────────────────────────────────

export const studentReportSchema = dateRangeSchema.extend({
  type: z.enum(['active', 'inactive', 'new_registrations', 'pending_fees'], {
    error: 'type must be active, inactive, new_registrations, or pending_fees',
  }).default('active'),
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

export type StudentReportInput = z.infer<typeof studentReportSchema>

// ── Batch Report Schema ──────────────────────────────────────────────────────────

export const batchReportSchema = z.object({
  type: z.enum(['occupancy', 'coach', 'sport'], {
    error: 'type must be occupancy, coach, or sport',
  }).default('occupancy'),
  sportId: z.coerce.number().int().positive().optional(),
  coachId: z.coerce.number().int().positive().optional(),
})

export type BatchReportInput = z.infer<typeof batchReportSchema>

// ── Payment Report Schema ────────────────────────────────────────────────────────

export const paymentReportSchema = dateRangeSchema.extend({
  type: z.enum(['mode_summary', 'revenue_trend', 'monthly_comparison'], {
    error: 'type must be mode_summary, revenue_trend, or monthly_comparison',
  }).default('mode_summary'),
  year: z.coerce.number().int().min(2024).optional(),
})

export type PaymentReportInput = z.infer<typeof paymentReportSchema>

// ── Receipt Report Schema ────────────────────────────────────────────────────────

export const receiptReportSchema = dateRangeSchema.extend({
  type: z.enum(['summary', 'pdf_stats', 'whatsapp_stats'], {
    error: 'type must be summary, pdf_stats, or whatsapp_stats',
  }).default('summary'),
})

export type ReceiptReportInput = z.infer<typeof receiptReportSchema>

// ── Export Schema ────────────────────────────────────────────────────────────────

export const exportReportSchema = dateRangeSchema.extend({
  report: z.enum(['financial', 'students', 'batches', 'payments', 'receipts'], {
    error: 'report must be financial, students, batches, payments, or receipts',
  }),
  // Financial / payment filters
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom']).optional(),
  year:   z.coerce.number().int().min(2024).optional(),
  month:  z.coerce.number().int().min(1).max(12).optional(),
  // Student filter
  type: z.string().optional(),
  // Batch filters
  sportId: z.coerce.number().int().positive().optional(),
  coachId: z.coerce.number().int().positive().optional(),
})

export type ExportReportInput = z.infer<typeof exportReportSchema>