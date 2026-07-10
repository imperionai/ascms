// src/lib/pdf/pdf.service.ts
// Generates a PDF buffer for a receipt using @react-pdf/renderer.
// Node.js runtime only — must NOT run in Edge Runtime.
// Fetches all required data (including batch + sport) via its own Prisma query.
// Does not reuse receiptDetailSelect — the PDF needs additional joins.
//
// TEMPORARY (Phase 8): FeeRecord has no batchId yet, so a receipt for a
// student with more than one active StudentBatch can't know which sport a
// specific payment was actually for. Rather than guess (or concatenate all
// sport names, which could mislead a parent into thinking a payment
// covered a sport it didn't), a neutral "Multiple Sports" placeholder is
// shown instead. Remove once per-batch billing ships and the receipt can
// resolve the payment's actual batch directly via FeeRecord.batchId.

import { renderToBuffer } from '@react-pdf/renderer'
import { Prisma }         from '@prisma/client'
import { prisma }         from '@/lib/prisma'
import { Errors }         from '@/lib/errors'
import { ReceiptPdf, ReceiptPdfData } from '@/lib/pdf/receipt-pdf'

// ── pdfDataSelect ────────────────────────────────────────────────────────────────
// Extended select for PDF generation — includes Batch and Sport which are not
// in receiptDetailSelect. This select is internal to pdf.service.ts only.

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
          student: {
            select: {
              fullName: true,
              phone:    true,
              studentBatches: {
                where:  { isActive: true },
                select: {
                  batch: {
                    select: {
                      name:  true,
                      sport: {
                        select: { name: true },
                      },
                    },
                  },
                },
                // TEMPORARY: take: 1 removed — need to know if the student
                // has more than one active batch, to show the placeholder
                // below rather than an arbitrarily-chosen single sport.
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
// Fetches receipt data (with Batch + Sport joins), builds ReceiptPdfData,
// renders the PDF component to a Buffer, and returns it.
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

  const { payment }   = receipt
  const { feeRecord } = payment
  const { student }   = feeRecord

  // TEMPORARY: see file header. Show a neutral placeholder for students
  // with more than one active batch rather than guessing or concatenating.
  const activeBatches = student.studentBatches.map((sb) => sb.batch)
  const isMultiBatch  = activeBatches.length > 1

  const batchName = isMultiBatch
    ? 'Multiple Sports'
    : (activeBatches[0]?.name ?? 'N/A')
  const sportName = isMultiBatch
    ? 'Multiple Sports'
    : (activeBatches[0]?.sport.name ?? 'N/A')

  // 2. Build ReceiptPdfData
  const data: ReceiptPdfData = {
    receiptNumber: receipt.receiptNumber,
    studentName:   student.fullName,
    studentPhone:  student.phone,
    batchName,
    sportName,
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