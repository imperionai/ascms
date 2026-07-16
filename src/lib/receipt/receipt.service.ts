// src/lib/receipt/receipt.service.ts
// Receipt management business logic — called by route handlers and payment.service.ts.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no ReceiptServiceError class.
// logger.admin() used for all receipt audit events via safeLog().
// Services return raw Prisma types — route handlers handle serialization.
//
// Phase boundaries:
//   Receipt DB record creation, receipt listing
//   PDF generation + Vercel Blob upload — implemented here
//   WhatsApp document delivery — implemented here
//
// createReceiptService() is called by payment.service.ts after EVERY
// completed payment — partial or full. Receipt creation failure must never
// roll back a completed payment — callers must wrap createReceiptService()
// in a try/catch and suppress errors. WhatsApp failure must never fail
// receipt creation — caught and logged internally.
//
// Phase 8.1 (StudentBatch billing + partial payments): FeeRecord now
// belongs to StudentBatch, not Student directly — every receipt represents
// payment for one specific sport/batch enrollment. Each receipt also carries
// the remaining balance AS OF that specific payment (not the fee's current
// balance), since later payments must not retroactively change what an
// earlier receipt reports.
//
// Phase 8.1 Batch 8b: listReceiptsService gains search/sportId/batchId/
// status. Receipt has no native status column — status filters on the
// FeeStatus of the receipt's underlying FeeRecord (Receipt → Payment →
// FeeRecord → FeeStatus), reusing translateStatusFilter from fee.service.ts
// for the OVERDUE lazy-computation logic (one definition, not two).
// search/sportId/batchId/studentId all narrow through the same
// payment.feeRecord.studentBatch relation, built incrementally so they
// compose (AND semantics) instead of overwriting each other.

import { Prisma }           from '@prisma/client'
import { prisma }           from '@/lib/prisma'
import { logger }           from '@/lib/logger'
import { AppError, Errors } from '@/lib/errors'
import { translateStatusFilter } from '@/lib/fee/fee.service'
import { buildStudentSearchFilter } from '@/lib/search'
import { generateReceiptNumber }  from '@/lib/receipt'
import { generateReceiptPdf }     from '@/lib/pdf/pdf.service'
import { uploadReceiptPdf }       from '@/lib/storage/blob'
import { sendReceiptWhatsApp, sendReceiptDocument } from '@/lib/whatsapp'
import type { ListReceiptsInput } from '@/lib/validators/receipt'

// ── Types ───────────────────────────────────────────────────────────────────────

export interface ReceiptSport {
  id:   number
  name: string
}

export interface ReceiptCoach {
  id:       number
  fullName: string
}

export interface ReceiptBatch {
  id:    number
  name:  string
  sport: ReceiptSport
  coach: ReceiptCoach
}

export interface ReceiptStudent {
  id:       number
  fullName: string
  user: {
    username: string
  }
}

export interface ReceiptStudentDetailStudent extends ReceiptStudent {
  phone:        string
  guardianName: string | null
}

export interface ReceiptStudentBatch {
  id:      number
  student: ReceiptStudent
  batch:   ReceiptBatch
}

export interface ReceiptDetailStudentBatch {
  id:      number
  student: ReceiptStudentDetailStudent
  batch:   ReceiptBatch
}

export interface ReceiptSummary {
  id:               number
  receiptNumber:    string
  year:             number
  sequence:         number
  pdfUrl:           string | null
  whatsappSent:     boolean
  createdAt:        Date
  remainingBalance: Prisma.Decimal
  payment: {
    id:     number
    method: string
    amount: Prisma.Decimal
    paidAt: Date | null
    feeRecord: {
      id:           number
      month:        number
      year:         number
      status:       string
      studentBatch: ReceiptStudentBatch
    }
  }
}

export interface ReceiptDetail {
  id:               number
  receiptNumber:    string
  year:             number
  sequence:         number
  pdfUrl:           string | null
  whatsappSent:     boolean
  whatsappSentAt:   Date | null
  createdAt:        Date
  updatedAt:        Date
  remainingBalance: Prisma.Decimal
  payment: {
    id:                number
    method:            string
    status:            string
    amount:            Prisma.Decimal
    razorpayOrderId:   string | null
    razorpayPaymentId: string | null
    paidAt:            Date | null
    notes:             string | null
    feeRecord: {
      id:           number
      month:        number
      year:         number
      amount:       Prisma.Decimal
      status:       string
      studentBatch: ReceiptDetailStudentBatch
    }
  }
}

export interface ListReceiptsResult {
  receipts: ReceiptSummary[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

// ── computeReceiptBalance ────────────────────────────────────────────────────────
// Computes the remaining balance AS OF one specific payment — i.e. the fee
// amount minus every COMPLETED payment up to and including this one, ordered
// by creation time. This is deliberately NOT "the fee's current balance",
// since a later payment must never retroactively change what an earlier
// receipt reports.

function computeReceiptBalance(
  feeAmount:     Prisma.Decimal,
  allPayments:   { id: number; status: string; amount: Prisma.Decimal; createdAt: Date }[],
  thisPaymentId: number
): Prisma.Decimal {

  const completedInOrder = allPayments
    .filter((p) => p.status === 'COMPLETED')
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  let cumulative = new Prisma.Decimal(0)

  for (const p of completedInOrder) {
    cumulative = cumulative.add(p.amount)
    if (p.id === thisPaymentId) {
      break
    }
  }

  const rawRemaining = feeAmount.sub(cumulative)
  return rawRemaining.isNegative() ? new Prisma.Decimal(0) : rawRemaining
}

// ── createReceiptService ────────────────────────────────────────────────────────
// Creates a Receipt record for a completed Payment, then generates the PDF
// and uploads it to Vercel Blob, saving the public URL in Receipt.pdfUrl.
// Called by payment.service.ts after verifyPaymentService and
// offlinePaymentService — for EVERY completed payment, partial or full.
//
// Duplicate protection: if a receipt already exists for the given paymentId,
// the existing receipt is returned without error (idempotent).
//
// PDF generation: attempted after receipt DB row is created.
//   — On success: Receipt.pdfUrl = Vercel Blob public URL
//   — On failure: logged and suppressed — receipt returned with pdfUrl = null
//
// IMPORTANT: callers must wrap this in try/catch — receipt creation failure
// must never roll back or surface as an error on a completed payment.

export async function createReceiptService(
  paymentId: number
): Promise<ReceiptDetail> {

  // 1. Guard: confirm payment exists and is COMPLETED
  const payment = await prisma.payment.findUnique({
    where:  { id: paymentId },
    select: {
      id:     true,
      status: true,
    },
  })

  if (!payment) {
    throw Errors.NOT_FOUND('Payment')
  }

  if (payment.status !== 'COMPLETED') {
    throw new AppError(
      'Receipt can only be generated for a completed payment',
      400,
      'VALIDATION_ERROR'
    )
  }

  // 2. Duplicate protection: return existing receipt if already created
  const existingRaw = await prisma.receipt.findUnique({
    where:  { paymentId },
    select: receiptDetailSelect,
  })

  if (existingRaw) {
    return mapReceiptDetail(existingRaw)
  }

  // 3. Generate receipt number — uses existing src/lib/receipt.ts utility
  //    Sequence gaps are acceptable (see Architecture Decision 1).
  const { receiptNumber, year, sequence } = await generateReceiptNumber()

  // 4. Create receipt record
  //    pdfUrl = null initially — updated below if PDF generation succeeds
  //    whatsappSent = false
  const receiptRaw = await prisma.receipt.create({
    data: {
      paymentId,
      receiptNumber,
      year,
      sequence,
      pdfUrl:         null,
      whatsappSent:   false,
      whatsappSentAt: null,
    },
    select: receiptDetailSelect,
  })

  await safeLog('RECEIPT_CREATED', {
    receiptId:     receiptRaw.id,
    receiptNumber: receiptRaw.receiptNumber,
    paymentId,
    year,
    sequence,
  })

  const student   = receiptRaw.payment.feeRecord.studentBatch.student
  const batch     = receiptRaw.payment.feeRecord.studentBatch.batch
  const feeRecord = receiptRaw.payment.feeRecord

  // 5. Generate PDF and upload to Vercel Blob
  //    Failure must never surface to the caller — receipt row already committed.
  try {
    const pdfBuffer = await generateReceiptPdf(receiptRaw.id)

    await safeLog('PDF_GENERATED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
    })

    const pdfUrl = await uploadReceiptPdf(pdfBuffer, receiptNumber, year)

    await prisma.receipt.update({
      where: { id: receiptRaw.id },
      data:  { pdfUrl },
    })

    await safeLog('PDF_UPLOADED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
      pdfUrl,
    })

    // 6. Send WhatsApp notifications.
    //    (a) Approved template message -- reliable, exempt from the 24-hour
    //        customer-service window. This is the authoritative signal for
    //        whatsappSent -- confirmed via manual testing that document-type
    //        sends silently fail outside that window while templates don't.
    //    (b) PDF document -- best-effort only, restricted to the 24-hour
    //        window. Never affects whatsappSent; failures are logged only.
    //    Failure of either must never surface -- PDF and receipt are
    //    already committed.
    const pdfUrlPath = `${year}/${receiptNumber}.pdf`

    try {
      const templateResult = await sendReceiptWhatsApp({
        recipientPhone: normalizePhone(student.phone),
        studentName:    student.fullName,
        receiptNumber:  receiptRaw.receiptNumber,
        amount:         receiptRaw.payment.amount.toString(),
        month:          monthName(feeRecord.month),
        year:           feeRecord.year,
        pdfUrlPath,
      })

      if (templateResult.success) {
        const now = new Date()

        try {
          await prisma.receipt.update({
            where: { id: receiptRaw.id },
            data:  { whatsappSent: true, whatsappSentAt: now },
          })
        } catch (dbError) {
          await safeLog('WHATSAPP_STATUS_UPDATE_FAILED', {
            receiptId:     receiptRaw.id,
            receiptNumber: receiptRaw.receiptNumber,
            error: dbError instanceof Error ? dbError.message : 'Unknown error',
          })
          // DB update failed but the template message was sent -- return
          // with pdfUrl only, skip the best-effort document attempt below.
          return mapReceiptDetail({ ...receiptRaw, pdfUrl })
        }

        await safeLog('WHATSAPP_RECEIPT_SENT', {
          receiptId:     receiptRaw.id,
          receiptNumber: receiptRaw.receiptNumber,
          messageId:     templateResult.messageId,
          phone:         normalizePhone(student.phone),
        })

        // (b) Best-effort PDF document -- only succeeds within the 24h
        //     window. Never affects whatsappSent; failures are logged only.
        try {
          const documentResult = await sendReceiptDocument({
            recipientPhone: normalizePhone(student.phone),
            pdfUrl,
            receiptNumber:  receiptRaw.receiptNumber,
            studentName:    student.fullName,
            amount:         receiptRaw.payment.amount.toString(),
            month:          monthName(feeRecord.month),
            year:           feeRecord.year,
          })

          if (!documentResult.success) {
            await safeLog('WHATSAPP_DOCUMENT_FAILED', {
              receiptId:     receiptRaw.id,
              receiptNumber: receiptRaw.receiptNumber,
              phone:         normalizePhone(student.phone),
              error:         documentResult.error,
            })
          }
        } catch (docError) {
          await safeLog('WHATSAPP_DOCUMENT_FAILED', {
            receiptId:     receiptRaw.id,
            receiptNumber: receiptRaw.receiptNumber,
            error: docError instanceof Error ? docError.message : 'Unknown WhatsApp error',
          })
        }

        return mapReceiptDetail({
          ...receiptRaw,
          pdfUrl,
          whatsappSent:   true,
          whatsappSentAt: now,
        })

      } else {
        await safeLog('WHATSAPP_RECEIPT_FAILED', {
          receiptId:     receiptRaw.id,
          receiptNumber: receiptRaw.receiptNumber,
          phone:         normalizePhone(student.phone),
          error:         templateResult.error,
        })
      }
    } catch (waError) {
      await safeLog('WHATSAPP_RECEIPT_FAILED', {
        receiptId:     receiptRaw.id,
        receiptNumber: receiptRaw.receiptNumber,
        error: waError instanceof Error ? waError.message : 'Unknown WhatsApp error',
      })
    }

    // WhatsApp template failed -- return with pdfUrl, whatsappSent remains false
    return mapReceiptDetail({ ...receiptRaw, pdfUrl })

  } catch (pdfError) {
    await safeLog('PDF_GENERATION_FAILED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
      error: pdfError instanceof Error ? pdfError.message : 'Unknown error',
    })
    // Return receipt with pdfUrl = null -- WhatsApp not attempted
    return mapReceiptDetail(receiptRaw)
  }

  // Unreachable -- every branch above returns -- kept only to satisfy the
  // batch variable being referenced for the eslint no-unused-vars rule
  void batch
}
// ── getReceiptService ───────────────────────────────────────────────────────────
// Returns full receipt detail for admin or student view.
// studentId is passed for student-facing calls to enforce ownership.
// For admin calls, pass studentId = undefined to skip ownership check.

export async function getReceiptService(
  receiptId: number,
  studentId?: number
): Promise<ReceiptDetail> {

  const receiptRaw = await prisma.receipt.findUnique({
    where:  { id: receiptId },
    select: receiptDetailSelect,
  })

  if (!receiptRaw) {
    throw Errors.NOT_FOUND('Receipt')
  }

  // Ownership check for student-facing calls
  if (studentId !== undefined) {
    if (receiptRaw.payment.feeRecord.studentBatch.student.id !== studentId) {
      throw Errors.FORBIDDEN()
    }
  }

  return mapReceiptDetail(receiptRaw)
}

// ── resendWhatsAppReceiptService ─────────────────────────────────────────────────
// Manually resends an already-generated PDF receipt via WhatsApp.
// Admin-only action — no ownership check (mirrors getReceiptService's
// admin-call convention of omitting studentId).
// Sends the approved template first (reliable, exempt from the 24-hour
// window) — this alone determines success/failure and whatsappSent.
// The PDF document is then attempted as a best-effort bonus; its failure
// is logged but never fails the request or affects whatsappSent, since
// it's restricted to the 24-hour window and the student was already
// notified via the template either way.

export async function resendWhatsAppReceiptService(
  receiptId: number
): Promise<ReceiptDetail> {

  // 1. Fetch receipt — reuses existing detail select
  const receiptRaw = await prisma.receipt.findUnique({
    where:  { id: receiptId },
    select: receiptDetailSelect,
  })

  if (!receiptRaw) {
    throw Errors.NOT_FOUND('Receipt')
  }

  // 2. Guard: PDF must already exist — this action never generates one
  if (!receiptRaw.pdfUrl) {
    throw new AppError(
      'Receipt has no PDF available to resend',
      400,
      'VALIDATION_ERROR'
    )
  }

  const student   = receiptRaw.payment.feeRecord.studentBatch.student
  const feeRecord = receiptRaw.payment.feeRecord

  // 3. Send the approved template — reliable, authoritative for success/failure
  const pdfUrlPath = `${receiptRaw.year}/${receiptRaw.receiptNumber}.pdf`

  const templateResult = await sendReceiptWhatsApp({
    recipientPhone: normalizePhone(student.phone),
    studentName:    student.fullName,
    receiptNumber:  receiptRaw.receiptNumber,
    amount:         receiptRaw.payment.amount.toString(),
    month:          monthName(feeRecord.month),
    year:           feeRecord.year,
    pdfUrlPath,
  })

  if (!templateResult.success) {
    await safeLog('WHATSAPP_RECEIPT_RESEND_FAILED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
      phone:         normalizePhone(student.phone),
      error:         templateResult.error,
    })
    throw new AppError(
      templateResult.error ?? 'Failed to send WhatsApp message',
      502,
      'WHATSAPP_SEND_FAILED'
    )
  }

  // 4. Best-effort PDF document -- only succeeds within the 24h window.
  //    Never affects success/failure or whatsappSent below.
  try {
    const documentResult = await sendReceiptDocument({
      recipientPhone: normalizePhone(student.phone),
      pdfUrl:         receiptRaw.pdfUrl,
      receiptNumber:  receiptRaw.receiptNumber,
      studentName:    student.fullName,
      amount:         receiptRaw.payment.amount.toString(),
      month:          monthName(feeRecord.month),
      year:           feeRecord.year,
    })

    if (!documentResult.success) {
      await safeLog('WHATSAPP_DOCUMENT_RESEND_FAILED', {
        receiptId:     receiptRaw.id,
        receiptNumber: receiptRaw.receiptNumber,
        phone:         normalizePhone(student.phone),
        error:         documentResult.error,
      })
    }
  } catch (docError) {
    await safeLog('WHATSAPP_DOCUMENT_RESEND_FAILED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
      error: docError instanceof Error ? docError.message : 'Unknown WhatsApp error',
    })
  }

  // 5. Update whatsappSent / whatsappSentAt only after confirmed template success
  const now = new Date()

  try {
    await prisma.receipt.update({
      where: { id: receiptRaw.id },
      data:  { whatsappSent: true, whatsappSentAt: now },
    })
  } catch (dbError) {
    await safeLog('WHATSAPP_STATUS_UPDATE_FAILED', {
      receiptId:     receiptRaw.id,
      receiptNumber: receiptRaw.receiptNumber,
      error: dbError instanceof Error ? dbError.message : 'Unknown error',
    })
    // Message was sent but the DB update failed — still report the send as successful
    return mapReceiptDetail({ ...receiptRaw, whatsappSent: true, whatsappSentAt: now })
  }

  await safeLog('WHATSAPP_RECEIPT_RESENT', {
    receiptId:     receiptRaw.id,
    receiptNumber: receiptRaw.receiptNumber,
    messageId:     templateResult.messageId,
    phone:         normalizePhone(student.phone),
  })

  return mapReceiptDetail({ ...receiptRaw, whatsappSent: true, whatsappSentAt: now })
}

// ── listReceiptsService ─────────────────────────────────────────────────────────
// Returns paginated receipts for admin view.
// Supports filtering by studentId, sportId, batchId, search (student name/
// username/ID), year, month, and status (the underlying FeeRecord's
// FeeStatus, including OVERDUE's lazy computation).
// studentId/sportId/batchId/search all narrow through the SAME
// payment.feeRecord.studentBatch relation — built incrementally so they
// compose (AND semantics) instead of overwriting each other.

export async function listReceiptsService(
  input: ListReceiptsInput
): Promise<ListReceiptsResult> {

  const { page, limit, studentId, sportId, batchId, search, year, month, status } = input
  const skip = (page - 1) * limit

  const feeRecordWhere: Prisma.FeeRecordWhereInput = {}
  if (month !== undefined) feeRecordWhere.month = month
  if (status !== undefined) Object.assign(feeRecordWhere, translateStatusFilter(status))

  const studentBatchWhere: Prisma.StudentBatchWhereInput = {}
  if (studentId !== undefined) studentBatchWhere.studentId = studentId
  if (batchId !== undefined) studentBatchWhere.batchId = batchId
  if (sportId !== undefined) studentBatchWhere.batch = { sportId }
  if (search) studentBatchWhere.student = buildStudentSearchFilter(search)
  if (Object.keys(studentBatchWhere).length > 0) {
    feeRecordWhere.studentBatch = studentBatchWhere
  }

  const where: Prisma.ReceiptWhereInput = {}
  if (year !== undefined) where.year = year
  if (Object.keys(feeRecordWhere).length > 0) {
    where.payment = { feeRecord: feeRecordWhere }
  }

  const [rawReceipts, total] = await prisma.$transaction([
    prisma.receipt.findMany({
      where,
      select: receiptSummarySelect,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.receipt.count({ where }),
  ])

  return {
    receipts: rawReceipts.map(mapReceiptSummary),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getStudentReceiptsService ───────────────────────────────────────────────────
// Returns receipts for the authenticated student within the 3-month window,
// across ALL of their StudentBatch enrollments.
// studentId resolved from User.id inside this function — matches fee/payment pattern.
// 3-month window: current month + 2 prior months, year-boundary safe.

export async function getStudentReceiptsService(
  userId: number
): Promise<ReceiptSummary[]> {

  // 1. Resolve student from userId
  const student = await prisma.student.findUnique({
    where:  { userId },
    select: { id: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  // 2. Build 3-month window — current month + 2 prior, year-boundary safe
  const window = compute3MonthWindow(new Date())

  // 3. Fetch receipts within window for this student, across every sport
  const rawReceipts = await prisma.receipt.findMany({
    where: {
      payment: {
        feeRecord: {
          studentBatch: { studentId: student.id },
          OR: window.map(({ month, year }) => ({ month, year })),
        },
      },
    },
    select:  receiptSummarySelect,
    orderBy: { createdAt: 'desc' },
  })

  return rawReceipts.map(mapReceiptSummary)
}
// ── mapReceiptSummary / mapReceiptDetail ─────────────────────────────────────────
// Both compute the receipt's remaining balance AS OF its own payment (via
// computeReceiptBalance) and strip the raw feeRecord.payments array that was
// only fetched to compute it — never exposed directly in the API response.

function mapReceiptSummary(raw: {
  id:            number
  receiptNumber: string
  year:          number
  sequence:      number
  pdfUrl:        string | null
  whatsappSent:  boolean
  createdAt:     Date
  payment: {
    id:     number
    method: string
    amount: Prisma.Decimal
    paidAt: Date | null
    feeRecord: {
      id:           number
      month:        number
      year:         number
      status:       string
      amount:       Prisma.Decimal
      studentBatch: ReceiptStudentBatch
      payments:     { id: number; status: string; amount: Prisma.Decimal; createdAt: Date }[]
    }
  }
}): ReceiptSummary {

  const remainingBalance = computeReceiptBalance(
    raw.payment.feeRecord.amount,
    raw.payment.feeRecord.payments,
    raw.payment.id
  )

  return {
    id:               raw.id,
    receiptNumber:    raw.receiptNumber,
    year:             raw.year,
    sequence:         raw.sequence,
    pdfUrl:           raw.pdfUrl,
    whatsappSent:     raw.whatsappSent,
    createdAt:        raw.createdAt,
    remainingBalance,
    payment: {
      id:     raw.payment.id,
      method: raw.payment.method,
      amount: raw.payment.amount,
      paidAt: raw.payment.paidAt,
      feeRecord: {
        id:           raw.payment.feeRecord.id,
        month:        raw.payment.feeRecord.month,
        year:         raw.payment.feeRecord.year,
        status:       raw.payment.feeRecord.status,
        studentBatch: raw.payment.feeRecord.studentBatch,
      },
    },
  }
}

function mapReceiptDetail(raw: {
  id:             number
  receiptNumber:  string
  year:           number
  sequence:       number
  pdfUrl:         string | null
  whatsappSent:   boolean
  whatsappSentAt: Date | null
  createdAt:      Date
  updatedAt:      Date
  payment: {
    id:                number
    method:            string
    status:            string
    amount:            Prisma.Decimal
    razorpayOrderId:   string | null
    razorpayPaymentId: string | null
    paidAt:            Date | null
    notes:             string | null
    feeRecord: {
      id:           number
      month:        number
      year:         number
      amount:       Prisma.Decimal
      status:       string
      studentBatch: ReceiptDetailStudentBatch
      payments:     { id: number; status: string; amount: Prisma.Decimal; createdAt: Date }[]
    }
  }
}): ReceiptDetail {

  const remainingBalance = computeReceiptBalance(
    raw.payment.feeRecord.amount,
    raw.payment.feeRecord.payments,
    raw.payment.id
  )

  return {
    id:               raw.id,
    receiptNumber:    raw.receiptNumber,
    year:             raw.year,
    sequence:         raw.sequence,
    pdfUrl:           raw.pdfUrl,
    whatsappSent:     raw.whatsappSent,
    whatsappSentAt:   raw.whatsappSentAt,
    createdAt:        raw.createdAt,
    updatedAt:        raw.updatedAt,
    remainingBalance,
    payment: {
      id:                raw.payment.id,
      method:            raw.payment.method,
      status:            raw.payment.status,
      amount:            raw.payment.amount,
      razorpayOrderId:   raw.payment.razorpayOrderId,
      razorpayPaymentId: raw.payment.razorpayPaymentId,
      paidAt:            raw.payment.paidAt,
      notes:             raw.payment.notes,
      feeRecord: {
        id:           raw.payment.feeRecord.id,
        month:        raw.payment.feeRecord.month,
        year:         raw.payment.feeRecord.year,
        amount:       raw.payment.feeRecord.amount,
        status:       raw.payment.feeRecord.status,
        studentBatch: raw.payment.feeRecord.studentBatch,
      },
    },
  }
}

// ── normalizePhone ───────────────────────────────────────────────────────────────
// Normalizes an Indian mobile number to WhatsApp format: 91XXXXXXXXXX (no +).
// Accepts: 9876543210 | 919876543210 | +919876543210

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')   // strip all non-digits
  if (digits.length === 10) return '91' + digits
  if (digits.length === 12 && digits.startsWith('91')) return digits
  // Fallback — return as-is stripped of non-digits
  return digits
}

// ── monthName ────────────────────────────────────────────────────────────────────
// Converts a 1-indexed month integer to a full English month name.
// Example: 6 → "June"

function monthName(month: number): string {
  return new Date(2000, month - 1, 1).toLocaleString('en-IN', { month: 'long' })
}

// ── compute3MonthWindow ─────────────────────────────────────────────────────────
// Returns current month + previous 2 months as (month, year) pairs.
// Year-boundary safe — e.g. Feb 2027 → Dec 2026, Jan 2027, Feb 2027.
// Mirrors the same function in fee.service.ts — defined locally to keep
// receipt.service.ts self-contained with no cross-service imports beyond
// translateStatusFilter (status filtering) and buildStudentSearchFilter
// (search filtering), both explicitly narrow, single-purpose imports.

function compute3MonthWindow(
  now: Date
): Array<{ month: number; year: number }> {
  const result: Array<{ month: number; year: number }> = []

  for (let i = 0; i < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    result.push({
      month: d.getMonth() + 1,
      year:  d.getFullYear(),
    })
  }

  return result
}

// ── receiptStudentBatchSelect ────────────────────────────────────────────────────
// Shared nested select for studentBatch → student/batch/sport/coach.

const receiptStudentBatchSelect = {
  select: {
    id: true,
    student: {
      select: {
        id:       true,
        fullName: true,
        user: {
          select: { username: true },
        },
      },
    },
    batch: {
      select: {
        id:   true,
        name: true,
        sport: {
          select: { id: true, name: true },
        },
        coach: {
          select: { id: true, fullName: true },
        },
      },
    },
  },
} satisfies { select: Prisma.StudentBatchSelect }

const receiptDetailStudentBatchSelect = {
  select: {
    id: true,
    student: {
      select: {
        id:           true,
        fullName:     true,
        phone:        true,
        guardianName: true,
        user: {
          select: { username: true },
        },
      },
    },
    batch: {
      select: {
        id:   true,
        name: true,
        sport: {
          select: { id: true, name: true },
        },
        coach: {
          select: { id: true, fullName: true },
        },
      },
    },
  },
} satisfies { select: Prisma.StudentBatchSelect }

// ── receiptSummarySelect ────────────────────────────────────────────────────────
// Shared select for list endpoints — includes enough for list display.
// feeRecord.payments is fetched ONLY so computeReceiptBalance can work —
// stripped out by mapReceiptSummary, never exposed directly.

const receiptSummarySelect = {
  id:            true,
  receiptNumber: true,
  year:          true,
  sequence:      true,
  pdfUrl:        true,
  whatsappSent:  true,
  createdAt:     true,
  payment: {
    select: {
      id:     true,
      method: true,
      amount: true,
      paidAt: true,
      feeRecord: {
        select: {
          id:           true,
          month:        true,
          year:         true,
          status:       true,
          amount:       true,
          studentBatch: receiptStudentBatchSelect,
          payments: {
            select: { id: true, status: true, amount: true, createdAt: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ReceiptSelect

// ── receiptDetailSelect ─────────────────────────────────────────────────────────
// Shared select for detail endpoints — full receipt with payment + feeRecord data.
// feeRecord.payments is fetched ONLY so computeReceiptBalance can work —
// stripped out by mapReceiptDetail, never exposed directly.

const receiptDetailSelect = {
  id:             true,
  receiptNumber:  true,
  year:           true,
  sequence:       true,
  pdfUrl:         true,
  whatsappSent:   true,
  whatsappSentAt: true,
  createdAt:      true,
  updatedAt:      true,
  payment: {
    select: {
      id:                true,
      method:            true,
      status:            true,
      amount:            true,
      razorpayOrderId:   true,
      razorpayPaymentId: true,
      paidAt:            true,
      notes:             true,
      feeRecord: {
        select: {
          id:           true,
          month:        true,
          year:         true,
          amount:       true,
          status:       true,
          studentBatch: receiptDetailStudentBatchSelect,
          payments: {
            select: { id: true, status: true, amount: true, createdAt: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ReceiptSelect

// ── safeLog ─────────────────────────────────────────────────────────────────────
// Logging failures must never break any receipt operation.

async function safeLog(
  action:   string,
  details?: Record<string, unknown>,
  userId?:  number
): Promise<void> {
  try {
    await logger.admin(action, details, userId)
  } catch {
    // Intentionally swallowed.
  }
}