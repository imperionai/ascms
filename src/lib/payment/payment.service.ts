// src/lib/payment/payment.service.ts
// Payment management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no PaymentServiceError class.
// logger.payment() used for all payment audit events via safeLog().
// Services return raw Prisma types — route handlers handle serialization.
//
// Phase boundaries:
//   Phase 3.3 owns: Payment creation, verification, offline recording, FeeRecord → PAID
//   Phase 3.4 owns: Receipt generation — createReceiptService called here after completion
//   Phase 4.1 owns: WhatsApp delivery (not here)
//
// OVERDUE is checked lazily inline — no import from fee.service.ts.
// Partial payments are NOT supported in ASCMS v1.

import crypto                         from 'crypto'
import Razorpay                       from 'razorpay'
import { Prisma, FeeStatus,
         PaymentStatus, PaymentMethod } from '@prisma/client'
import { prisma }                     from '@/lib/prisma'
import { logger }                     from '@/lib/logger'
import { AppError, Errors }           from '@/lib/errors'
import type {
  CreateOrderInput,
  VerifyPaymentInput,
  OfflinePaymentInput,
  ListPaymentsInput,
} from '@/lib/validators/payment'
import { createReceiptService } from '@/lib/receipt/receipt.service'

// ── Types ───────────────────────────────────────────────────────────────────────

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
    id:     number
    month:  number
    year:   number
    amount: Prisma.Decimal
    status: FeeStatus
    student: {
      id:       number
      fullName: string
      user: {
        username: string
      }
    }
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
// Inline lazy OVERDUE check — no import from fee.service.ts.
// Returns the resolved status for guard purposes only.
// PENDING (not overdue) → payable
// OVERDUE (PENDING + dueDate < now) → payable (late payment accepted)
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

  // PENDING (on time) and OVERDUE (lazy) are both payable — no action needed
  void isOverdue
}

// ── createOrderService ──────────────────────────────────────────────────────────
// Creates a Razorpay order for an online payment.
// Creates a Payment row with status=PENDING to track the attempt.
// The frontend uses the returned orderId to open the Razorpay checkout.
//
// Flow:
//   1. Validate fee record exists and is payable
//   2. Create Razorpay order via SDK
//   3. Create Payment row (status=PENDING, method=ONLINE)
//   4. Return orderId + paymentId to frontend

export async function createOrderService(
  input:  CreateOrderInput,
  userId: number
): Promise<CreateOrderResult> {

  const { feeRecordId } = input

  // 1. Fetch fee record
  const feeRecord = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:      true,
      amount:  true,
      status:  true,
      dueDate: true,
      student: {
        select: {
          id: true,
          user: {
            select: { id: true },
          },
        },
      },
    },
  })

  if (!feeRecord) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Guard: only the fee record's student can initiate payment
  if (feeRecord.student.user.id !== userId) {
    throw Errors.FORBIDDEN()
  }

  // 3. Guard: check payability (throws on PAID or WAIVED)
  resolveFeePayability(feeRecord.status, feeRecord.dueDate)

  // 4. Create Razorpay order
  //    amount in paise (Razorpay requires smallest currency unit)
  const razorpay  = getRazorpayClient()
  const amountNum = Number(feeRecord.amount.toString())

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

  // 5. Create Payment row to track this attempt
  const payment = await prisma.payment.create({
    data: {
      feeRecordId,
      method:         PaymentMethod.ONLINE,
      status:         PaymentStatus.PENDING,
      amount:         feeRecord.amount,
      razorpayOrderId: order.id,
    },
    select: { id: true },
  })

  await safeLog('PAYMENT_ORDER_CREATED', {
    paymentId:   payment.id,
    feeRecordId,
    orderId:     order.id,
    amount:      feeRecord.amount.toString(),
  }, userId)

  return {
    orderId:     order.id,
    amount:      feeRecord.amount,
    currency:    'INR',
    feeRecordId,
    paymentId:   payment.id,
  }
}

// ── verifyPaymentService ────────────────────────────────────────────────────────
// Verifies Razorpay signature and completes the payment.
// Updates the existing PENDING Payment row — does NOT create a new row.
//
// Flow:
//   1. Verify HMAC-SHA256 signature
//   2. Find existing PENDING Payment row for this feeRecordId
//   3. On success: transaction → Payment=COMPLETED + FeeRecord=PAID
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
    select: { id: true },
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

  // 4. Signature valid — complete payment in a single transaction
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

    await tx.feeRecord.update({
      where: { id: feeRecordId },
      data:  { status: FeeStatus.PAID },
    })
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

  // 6. Generate receipt — must never roll back or surface as payment error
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

  return completed
}

// ── offlinePaymentService ───────────────────────────────────────────────────────
// Admin manually records a cash/offline payment.
// Creates a new Payment row and sets FeeRecord=PAID in a single transaction.
// amount must equal FeeRecord.amount exactly — no partial payments in v1.
//
// Flow:
//   1. Validate fee record exists and is payable
//   2. Validate amount matches FeeRecord.amount exactly
//   3. Transaction: create Payment(COMPLETED) + FeeRecord=PAID

export async function offlinePaymentService(
  input:       OfflinePaymentInput,
  adminUserId: number
): Promise<PaymentRecord> {

  const { feeRecordId, amount, notes } = input

  // 1. Fetch fee record
  const feeRecord = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:      true,
      amount:  true,
      status:  true,
      dueDate: true,
    },
  })

  if (!feeRecord) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Guard: check payability (throws on PAID or WAIVED)
  resolveFeePayability(feeRecord.status, feeRecord.dueDate)

  // 3. Guard: amount must equal FeeRecord.amount exactly (no partial payments)
  const expectedAmount = Number(feeRecord.amount.toString())
  if (Math.abs(amount - expectedAmount) > 0.001) {
    throw Errors.VALIDATION_ERROR(
      `Payment amount must equal the fee amount of ₹${expectedAmount}`
    )
  }

  // 4. Transaction: create Payment(COMPLETED) + update FeeRecord=PAID
  const now = new Date()
  let paymentId: number

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        feeRecordId,
        method: PaymentMethod.OFFLINE,
        status: PaymentStatus.COMPLETED,
        amount: new Prisma.Decimal(amount),
        paidAt: now,
        notes:  notes ?? null,
      },
      select: { id: true },
    })

    paymentId = payment.id

    await tx.feeRecord.update({
      where: { id: feeRecordId },
      data:  { status: FeeStatus.PAID },
    })
  })

  await safeLog('PAYMENT_OFFLINE_COMPLETED', {
    paymentId:   paymentId!,
    feeRecordId,
    amount,
  }, adminUserId)

  // 5. Return full payment record for response
  const completed = await prisma.payment.findUnique({
    where:  { id: paymentId! },
    select: paymentSelect,
  })

  if (!completed) {
    throw Errors.NOT_FOUND('Payment')
  }

  // 6. Generate receipt — must never roll back or surface as payment error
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

  return completed
}

// ── listPaymentsService ─────────────────────────────────────────────────────────
// Returns paginated payment records for admin view.
// Supports filtering by feeRecordId, studentId, method, and status.
// studentId filter joins through feeRecord → student.

export async function listPaymentsService(
  input: ListPaymentsInput
): Promise<ListPaymentsResult> {

  const { page, limit, feeRecordId, studentId, method, status } = input
  const skip = (page - 1) * limit

  const where: Prisma.PaymentWhereInput = {}

  if (feeRecordId !== undefined) {
    where.feeRecordId = feeRecordId
  }

  if (studentId !== undefined) {
    where.feeRecord = { studentId }
  }

  if (method !== undefined) {
    where.method = method
  }

  if (status !== undefined) {
    where.status = status
  }

  const [payments, total] = await prisma.$transaction([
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
    payments,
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
      student: {
        select: {
          id:       true,
          fullName: true,
          user: {
            select: {
              username: true,
            },
          },
        },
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