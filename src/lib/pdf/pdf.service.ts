// src/lib/pdf/pdf.service.ts
// Generates a PDF buffer for a receipt using @react-pdf/renderer.
// Node.js runtime only — must NOT run in Edge Runtime.
// Fetches all required data (including batch + sport + coach) via its own
// Prisma query. Does not reuse receiptDetailSelect — the PDF needs
// additional joins.
//
// Phase 8.1 (StudentBatch billing redesign): FeeRecord now belongs to
// StudentBatch directly, so the receipt's sport/batch/coach are resolved
// via a single, unambiguous relation chain — no "Multiple Sports"
// placeholder, no isMultiBatch branch, no guessing. That workaround is
// gone entirely, per the permanent architecture decision.

import { renderToBuffer } from '@react-pdf/renderer'
import { Prisma }         from '@prisma/client'
import { prisma }         from '@/lib/prisma'
import { Errors }         from '@/lib/errors'
import { ReceiptPdf, ReceiptPdfData } from '@/lib/pdf/receipt-pdf'

// ── pdfDataSelect ────────────────────────────────────────────────────────────────
// Extended select for PDF generation — includes Batch, Sport, and Coach,
// which are not in receiptDetailSelect. This select is internal to
// pdf.service.ts only.

const pdfDataSelect = {
  receiptNumber: true,
  payment: {
    select: {
      method: true,
      amount: true,
      paidAt: true,
      feeRecord: {
        select: {
          month: true,
          year:  true,
          studentBatch: {
            select: {
              student: {
                select: {
                  fullName: true,
                  phone:    true,
                },
              },
              batch: {
                select: {
                  name: true,
                  sport: {
                    select: { name: true },
                  },
                  coach: {
                    select: { fullName: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ReceiptSelect

// ── formatDate ───────────────────────────────────────────────────────────────────

function formatDate(date: Date | null): string {
  if (!date) return '—'
  return date.toLocaleDateString('en-IN', {
    day:   '2-digit',
    month: 'long',
    year:  'numeric',
  })
}

// ── generateReceiptPdf ───────────────────────────────────────────────────────────
// Fetches receipt data (with Batch + Sport + Coach joins), builds
// ReceiptPdfData, renders the PDF component to a Buffer, and returns it.
// Throws if receipt not found.

export async function generateReceiptPdf(receiptId: number): Promise<Buffer> {

  // 1. Fetch all data needed for the PDF
  const receipt = await prisma.receipt.findUnique({
    where:  { id: receiptId },
    select: pdfDataSelect,
  })

  if (!receipt) {
    throw Errors.NOT_FOUND('Receipt')
  }

  const { payment }     = receipt
  const { feeRecord }   = payment
  const { studentBatch } = feeRecord
  const { student, batch } = studentBatch

  // 2. Build ReceiptPdfData — sport/batch/coach resolved directly, no
  //    ambiguity, no placeholder.
  const data: ReceiptPdfData = {
    receiptNumber: receipt.receiptNumber,
    studentName:   student.fullName,
    studentPhone:  student.phone,
    batchName:     batch.name,
    sportName:     batch.sport.name,
    coachName:     batch.coach.fullName,
    feeMonth:      feeRecord.month,
    feeYear:       feeRecord.year,
    amountPaid:    payment.amount.toString(),
    paymentMethod: payment.method,
    paidAt:        formatDate(payment.paidAt),
  }

  // 3. Render PDF to buffer
  //    renderToBuffer expects ReactElement<DocumentProps>.
  //    ReceiptPdf() returns a Document element — we call it as a function and cast.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element = ReceiptPdf({ data }) as any
  const buffer  = await renderToBuffer(element)

  return Buffer.from(buffer)
}