// src/lib/payment/payment.service.ts
// Payment management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no PaymentServiceError class.
// logger.payment() used for all payment audit events via safeLog().
// Services return raw Prisma types — route handlers handle serialization.
//
// Phase boundaries:
//   Payment creation, verification, offline recording, FeeRecord status updates
//   Receipt generation — createReceiptService called here after completion
//   WhatsApp delivery (not here)
//
// OVERDUE/PARTIAL/PAID status transitions are computed inline here — no
// import of resolveFeeStatus from fee.service.ts, since lazy OVERDUE
// resolution remains that module's concern. computeFeeBalance IS imported
// from fee.service.ts — it's a pure Decimal calculation with no business
// ownership attached, and duplicating balance math in two files would be
// worse than this one narrow, explicit import.
//
// Phase 8.1 (StudentBatch billing + partial payments):
//   - FeeRecord now belongs to StudentBatch, not Student directly.
//   - Partial payments are supported for OFFLINE payments only. Razorpay
//     (ONLINE) always collects the full remaining balance of a FeeRecord —
//     no partial online payment UI or workflow exists or is planned.
//   - Total Paid / Remaining Balance are always computed from COMPLETED
//     Payment rows, never stored as columns.
//
// Phase 8.1 Batch 8b: listPaymentsService gains search/sportId/batchId —
// all merge into a single feeRecord.studentBatch where-clause, built
// incrementally so studentId/sportId/batchId/search can all be combined
// (AND semantics). buildStudentSearchFilter is shared with fee.service.ts
// and receipt.service.ts (src/lib/search.ts).

import crypto                         from 'crypto'
import Razorpay                       from 'razorpay'
import { Prisma, FeeStatus,
         PaymentStatus, PaymentMethod } from '@prisma/client'
import { prisma }                     from '@/lib/prisma'
import { logger }                     from '@/lib/logger'
import { AppError, Errors }           from '@/lib/errors'
import { computeFeeBalance }          from '@/lib/fee/fee.service'
import { buildStudentSearchFilter }   from '@/lib/search'
import type {
  CreateOrderInput,
  VerifyPaymentInput,
  OfflinePaymentInput,
  ListPaymentsInput,
} from '@/lib/validators/payment'
import { createReceiptService } from '@/lib/receipt/receipt.service'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface PaymentFeeRecordSport {
  id:   number
  name: string
}

export interface PaymentFeeRecordCoach {
  id:       number
  fullName: string
}

export interface PaymentFeeRecordBatch {
  id:    number
  name:  string
  sport: PaymentFeeRecordSport
  coach: PaymentFeeRecordCoach
}

export interface PaymentFeeRecordStudent {
  id:       number
  fullName: string
  user: {
    username: string
  }
}

export interface PaymentFeeRecordStudentBatch {
  id:      number
  student: PaymentFeeRecordStudent
  batch:   PaymentFeeRecordBatch
}

export interface PaymentRecord {
  id:                number
  feeRecordId:       number
  method:            PaymentMethod
  status:            PaymentStatus
  amount:            Prisma.Decimal
  razorpayOrderId:   string | null
  razorpayPaymentId: string | null
  paidAt:            Date | null
  notes:             string | null
  createdAt:         Date
  updatedAt:         Date
  feeRecord: {
    id:               number
    month:            number
    year:             number
    amount:           Prisma.Decimal
    status:           FeeStatus
    studentBatch:     PaymentFeeRecordStudentBatch
    totalPaid:        Prisma.Decimal
    remainingBalance: Prisma.Decimal
  }
}

export interface CreateOrderResult {
  orderId:     string
  amount:      Prisma.Decimal
  currency:    string
  feeRecordId: number
  paymentId:   number
}

export interface ListPaymentsResult {
  payments: PaymentRecord[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

// ── Razorpay client ─────────────────────────────────────────────────────────────
// Instantiated once — env vars validated at runtime on first use.

function getRazorpayClient(): Razorpay {
  const keyId     = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  if (!keyId || !keySecret) {
    throw new AppError(
      'Razorpay credentials are not configured',
      500,
      'INTERNAL_ERROR'
    )
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret })
}

// ── resolveFeePayability ────────────────────────────────────────────────────────
// Inline lazy OVERDUE check — no import of resolveFeeStatus from fee.service.ts.
// Returns the resolved status for guard purposes only.
// PENDING (not overdue) → payable
// OVERDUE (PENDING + dueDate < now) → payable (late payment accepted)
// PARTIAL → payable (remaining balance still owed) — falls through unchanged,
//           same as PENDING/OVERDUE; no explicit branch needed
// PAID   → throw DUPLICATE_PAYMENT
// WAIVED → throw VALIDATION_ERROR

function resolveFeePayability(
  status:  FeeStatus,
  dueDate: Date
): void {
  // Lazy OVERDUE: stored as PENDING with dueDate in the past
  const isOverdue = status === FeeStatus.PENDING && dueDate < new Date()

  if (status === FeeStatus.PAID) {
    throw Errors.DUPLICATE_PAYMENT()
  }

  if (status === FeeStatus.WAIVED) {
    throw new AppError(
      'Fee record has been waived and cannot be paid',
      400,
      'VALIDATION_ERROR'
    )
  }

  // PENDING (on time), OVERDUE (lazy), and PARTIAL are all payable — no
  // action needed for any of them.
  void isOverdue
}

// ── mapPaymentRecord ──────────────────────────────────────────────────────────────
// Attaches computed totalPaid/remainingBalance onto the nested feeRecord and
// strips the raw payments array that was only fetched to compute them —
// shared by every function below that returns a PaymentRecord.

function mapPaymentRecord(raw: {
  id:                number
  feeRecordId:       number
  method:            PaymentMethod
  status:            PaymentStatus
  amount:            Prisma.Decimal
  razorpayOrderId:   string | null
  razorpayPaymentId: string | null
  paidAt:            Date | null
  notes:             string | null
  createdAt:         Date
  updatedAt:         Date
  feeRecord: {
    id:           number
    month:        number
    year:         number
    amount:       Prisma.Decimal
    status:       FeeStatus
    studentBatch: PaymentFeeRecordStudentBatch
    payments:     { status: PaymentStatus; amount: Prisma.Decimal }[]
  }
}): PaymentRecord {

  const { totalPaid, remainingBalance } = computeFeeBalance(
    raw.feeRecord.amount,
    raw.feeRecord.payments
  )

  return {
    id:                raw.id,
    feeRecordId:       raw.feeRecordId,
    method:            raw.method,
    status:            raw.status,
    amount:            raw.amount,
    razorpayOrderId:   raw.razorpayOrderId,
    razorpayPaymentId: raw.razorpayPaymentId,
    paidAt:            raw.paidAt,
    notes:             raw.notes,
    createdAt:         raw.createdAt,
    updatedAt:         raw.updatedAt,
    feeRecord: {
      id:               raw.feeRecord.id,
      month:            raw.feeRecord.month,
      year:             raw.feeRecord.year,
      amount:           raw.feeRecord.amount,
      status:           raw.feeRecord.status,
      studentBatch:     raw.feeRecord.studentBatch,
      totalPaid,
      remainingBalance,
    },
  }
}

// ── createOrderService ──────────────────────────────────────────────────────────
// Creates a Razorpay order for an online payment.
// Creates a Payment row with status=PENDING to track the attempt.
// The frontend uses the returned orderId to open the Razorpay checkout.
//
// Razorpay always collects the CURRENT REMAINING BALANCE of the fee record —
// not necessarily FeeRecord.amount. If an offline partial payment already
// reduced what's owed, the online order reflects that lower amount. There is
// no partial-online-payment path; the order is always for "whatever is left".
//
// Flow:
//   1. Validate fee record exists and is payable
//   2. Compute remaining balance from existing COMPLETED payments
//   3. Create Razorpay order for the remaining balance
//   4. Create Payment row (status=PENDING, method=ONLINE, amount=remaining balance)
//   5. Return orderId + paymentId to frontend

export async function createOrderService(
  input:  CreateOrderInput,
  userId: number
): Promise<CreateOrderResult> {

  const { feeRecordId } = input

  // 1. Fetch fee record, its studentBatch → student (for ownership check),
  //    and its existing payments (to compute remaining balance)
  const feeRecord = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:      true,
      amount:  true,
      status:  true,
      dueDate: true,
      studentBatch: {
        select: {
          student: {
            select: {
              id: true,
              user: { select: { id: true } },
            },
          },
        },
      },
      payments: {
        select: { status: true, amount: true },
      },
    },
  })

  if (!feeRecord) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Guard: only the fee record's student can initiate payment
  if (feeRecord.studentBatch.student.user.id !== userId) {
    throw Errors.FORBIDDEN()
  }

  // 3. Guard: check payability (throws on PAID or WAIVED)
  resolveFeePayability(feeRecord.status, feeRecord.dueDate)

  // 4. Compute remaining balance — this is what Razorpay will collect,
  //    which may be less than feeRecord.amount if a partial offline
  //    payment already reduced it.
  const { remainingBalance } = computeFeeBalance(feeRecord.amount, feeRecord.payments)

  if (remainingBalance.lte(0)) {
    throw Errors.DUPLICATE_PAYMENT()
  }

  // 5. Create Razorpay order for the remaining balance
  //    amount in paise (Razorpay requires smallest currency unit)
  const razorpay  = getRazorpayClient()
  const amountNum = Number(remainingBalance.toString())

  let order: { id: string; amount: number; currency: string }
  try {
    order = await razorpay.orders.create({
      amount:   Math.round(amountNum * 100),  // convert ₹ to paise
      currency: 'INR',
      receipt:  `fee_${feeRecordId}`,
    }) as { id: string; amount: number; currency: string }
  } catch {
    throw new AppError(
      'Failed to create payment order. Please try again.',
      502,
      'INTERNAL_ERROR'
    )
  }

  // 6. Create Payment row to track this attempt — amount is the remaining
  //    balance being collected, not the fee's original total amount.
  const payment = await prisma.payment.create({
    data: {
      feeRecordId,
      method:          PaymentMethod.ONLINE,
      status:          PaymentStatus.PENDING,
      amount:          remainingBalance,
      razorpayOrderId: order.id,
    },
    select: { id: true },
  })

  await safeLog('PAYMENT_ORDER_CREATED', {
    paymentId:   payment.id,
    feeRecordId,
    orderId:     order.id,
    amount:      remainingBalance.toString(),
  }, userId)

  return {
    orderId:     order.id,
    amount:      remainingBalance,
    currency:    'INR',
    feeRecordId,
    paymentId:   payment.id,
  }
}

// ── verifyPaymentService ────────────────────────────────────────────────────────
// Verifies Razorpay signature and completes the payment.
// Updates the existing PENDING Payment row — does NOT create a new row.
//
// After marking the Payment COMPLETED, FeeRecord.status is set by
// recomputing the balance from ALL completed payments (including this one),
// not by blindly setting PAID — this stays correct even in the narrow race
// where an offline partial payment was recorded between order creation and
// verification, which would otherwise leave the fee under-marked.
//
// Flow:
//   1. Verify HMAC-SHA256 signature
//   2. Find existing PENDING Payment row for this feeRecordId
//   3. On success: transaction → Payment=COMPLETED + FeeRecord status recomputed
//   4. On failure: Payment=FAILED, FeeRecord untouched, throw PAYMENT_FAILED

export async function verifyPaymentService(
  input:  VerifyPaymentInput,
  userId: number
): Promise<PaymentRecord> {

  const {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    feeRecordId,
  } = input

  // 1. Verify HMAC-SHA256 signature
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keySecret) {
    throw new AppError(
      'Razorpay credentials are not configured',
      500,
      'INTERNAL_ERROR'
    )
  }

  const body   = razorpayOrderId + '|' + razorpayPaymentId
  const digest = crypto
    .createHmac('sha256', keySecret)
    .update(body)
    .digest('hex')

  const signatureValid = digest === razorpaySignature

  // 2. Find existing PENDING Payment row created by createOrderService
  const existingPayment = await prisma.payment.findFirst({
    where: {
      feeRecordId,
      method:         PaymentMethod.ONLINE,
      status:         PaymentStatus.PENDING,
      razorpayOrderId,
    },
    select: { id: true, amount: true },
  })

  if (!existingPayment) {
    throw Errors.NOT_FOUND('Payment')
  }

  // 3. Signature failed — update Payment to FAILED, leave FeeRecord untouched
  if (!signatureValid) {
    await prisma.payment.update({
      where: { id: existingPayment.id },
      data:  { status: PaymentStatus.FAILED },
    })

    await safeLog('PAYMENT_FAILED', {
      paymentId:   existingPayment.id,
      feeRecordId,
      razorpayOrderId,
    }, userId)

    throw Errors.PAYMENT_FAILED()
  }

  // 4. Signature valid — complete payment in a single transaction, then
  //    recompute the fee's status from every completed payment.
  const now = new Date()

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: existingPayment.id },
      data: {
        status:            PaymentStatus.COMPLETED,
        paidAt:            now,
        razorpayPaymentId,
        razorpaySignature,
      },
    })

    const feeRecord = await tx.feeRecord.findUnique({
      where:  { id: feeRecordId },
      select: {
        amount:   true,
        payments: { select: { status: true, amount: true } },
      },
    })

    if (feeRecord) {
      const { remainingBalance } = computeFeeBalance(feeRecord.amount, feeRecord.payments)
      await tx.feeRecord.update({
        where: { id: feeRecordId },
        data:  { status: remainingBalance.lte(0) ? FeeStatus.PAID : FeeStatus.PARTIAL },
      })
    }
  })

  await safeLog('PAYMENT_COMPLETED', {
    paymentId:        existingPayment.id,
    feeRecordId,
    razorpayOrderId,
    razorpayPaymentId,
  }, userId)

  // 5. Return full payment record for response
  const completed = await prisma.payment.findUnique({
    where:  { id: existingPayment.id },
    select: paymentSelect,
  })

  if (!completed) {
    throw Errors.NOT_FOUND('Payment')
  }

  // 6. Generate receipt — must never roll back or surface as payment error.
  //    A receipt is generated for every completed payment, partial or full.
  try {
    await createReceiptService(existingPayment.id)
  } catch (receiptError) {
    await safeLog('RECEIPT_CREATION_FAILED', {
      paymentId: existingPayment.id,
      feeRecordId,
      error: receiptError instanceof Error ? receiptError.message : 'Unknown error',
    }, userId)
    // Intentionally suppressed — payment is already completed
  }

  return mapPaymentRecord(completed)
}

// ── offlinePaymentService ───────────────────────────────────────────────────────
// Admin manually records a cash/offline payment.
// Supports PARTIAL payments — the admin may enter any amount from just above
// zero up to the current remaining balance. FeeRecord.status becomes PARTIAL
// if the payment doesn't fully settle the balance, PAID if it does.
//
// Flow:
//   1. Validate fee record exists and is payable
//   2. Compute remaining balance from existing COMPLETED payments
//   3. Validate 0 < amount <= remaining balance
//   4. Transaction: create Payment(COMPLETED) + recompute FeeRecord.status

export async function offlinePaymentService(
  input:       OfflinePaymentInput,
  adminUserId: number
): Promise<PaymentRecord> {

  const { feeRecordId, amount, notes } = input

  // 1. Fetch fee record + existing payments
  const feeRecord = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:       true,
      amount:   true,
      status:   true,
      dueDate:  true,
      payments: { select: { status: true, amount: true } },
    },
  })

  if (!feeRecord) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Guard: check payability (throws on PAID or WAIVED)
  resolveFeePayability(feeRecord.status, feeRecord.dueDate)

  // 3. Compute remaining balance from existing completed payments
  const { remainingBalance } = computeFeeBalance(feeRecord.amount, feeRecord.payments)

  if (remainingBalance.lte(0)) {
    throw Errors.DUPLICATE_PAYMENT()
  }

  // 4. Guard: amount must be > 0 and <= remaining balance — never equal to
  //    the fee's original total; the original exact-match restriction is
  //    gone entirely.
  const amountDecimal = new Prisma.Decimal(amount)

  if (amountDecimal.lte(0)) {
    throw Errors.VALIDATION_ERROR('Payment amount must be greater than zero')
  }

  if (amountDecimal.gt(remainingBalance)) {
    throw Errors.VALIDATION_ERROR(
      `Payment amount cannot exceed the remaining balance of ₹${remainingBalance.toString()}`
    )
  }

  // 5. Transaction: create Payment(COMPLETED) + recompute FeeRecord.status
  const now = new Date()
  let paymentId: number

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        feeRecordId,
        method: PaymentMethod.OFFLINE,
        status: PaymentStatus.COMPLETED,
        amount: amountDecimal,
        paidAt: now,
        notes:  notes ?? null,
      },
      select: { id: true },
    })

    paymentId = payment.id

    const newRemaining = remainingBalance.sub(amountDecimal)

    await tx.feeRecord.update({
      where: { id: feeRecordId },
      data:  { status: newRemaining.lte(0) ? FeeStatus.PAID : FeeStatus.PARTIAL },
    })
  })

  await safeLog('PAYMENT_OFFLINE_COMPLETED', {
    paymentId:   paymentId!,
    feeRecordId,
    amount,
  }, adminUserId)

  // 6. Return full payment record for response
  const completed = await prisma.payment.findUnique({
    where:  { id: paymentId! },
    select: paymentSelect,
  })

  if (!completed) {
    throw Errors.NOT_FOUND('Payment')
  }

  // 7. Generate receipt — must never roll back or surface as payment error.
  //    A receipt is generated for every completed payment, partial or full.
  try {
    await createReceiptService(paymentId!)
  } catch (receiptError) {
    await safeLog('RECEIPT_CREATION_FAILED', {
      paymentId: paymentId!,
      feeRecordId,
      error: receiptError instanceof Error ? receiptError.message : 'Unknown error',
    }, adminUserId)
    // Intentionally suppressed — payment is already completed
  }

  return mapPaymentRecord(completed)
}

// ── listPaymentsService ─────────────────────────────────────────────────────────
// Returns paginated payment records for admin view.
// Supports filtering by feeRecordId, studentId, sportId, batchId, search
// (student name/username/ID), method, and status.
// studentId/sportId/batchId/search all narrow through the SAME
// feeRecord.studentBatch relation — built incrementally into one object so
// they compose (AND semantics) instead of overwriting each other.

export async function listPaymentsService(
  input: ListPaymentsInput
): Promise<ListPaymentsResult> {

  const { page, limit, feeRecordId, studentId, sportId, batchId, search, method, status } = input
  const skip = (page - 1) * limit

  const where: Prisma.PaymentWhereInput = {}

  if (feeRecordId !== undefined) {
    where.feeRecordId = feeRecordId
  }

  const studentBatchWhere: Prisma.StudentBatchWhereInput = {}
  if (studentId !== undefined) studentBatchWhere.studentId = studentId
  if (batchId !== undefined) studentBatchWhere.batchId = batchId
  if (sportId !== undefined) studentBatchWhere.batch = { sportId }
  if (search) studentBatchWhere.student = buildStudentSearchFilter(search)

  if (Object.keys(studentBatchWhere).length > 0) {
    where.feeRecord = { studentBatch: studentBatchWhere }
  }

  if (method !== undefined) {
    where.method = method
  }

  if (status !== undefined) {
    where.status = status
  }

  const [rawPayments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      select: paymentSelect,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ])

  return {
    payments: rawPayments.map(mapPaymentRecord),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── paymentSelect ───────────────────────────────────────────────────────────────
// Shared Prisma select shape used by verifyPaymentService, offlinePaymentService,
// and listPaymentsService to ensure consistent response structure.
// razorpaySignature excluded — internal verification field, not exposed in API.
// feeRecord.payments is fetched here ONLY so mapPaymentRecord can compute
// totalPaid/remainingBalance — it is stripped out of the final returned shape,
// never exposed directly as a nested payments array under each payment.

const paymentSelect = {
  id:                true,
  feeRecordId:       true,
  method:            true,
  status:            true,
  amount:            true,
  razorpayOrderId:   true,
  razorpayPaymentId: true,
  paidAt:            true,
  notes:             true,
  createdAt:         true,
  updatedAt:         true,
  feeRecord: {
    select: {
      id:     true,
      month:  true,
      year:   true,
      amount: true,
      status: true,
      studentBatch: {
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
      },
      payments: {
        select: { status: true, amount: true },
      },
    },
  },
} satisfies Prisma.PaymentSelect

// ── safeLog ─────────────────────────────────────────────────────────────────────
// Logging failures must never break any payment operation.

async function safeLog(
  action:   string,
  details?: Record<string, unknown>,
  userId?:  number
): Promise<void> {
  try {
    await logger.payment(action, details, userId)
  } catch {
    // Intentionally swallowed.
  }
}