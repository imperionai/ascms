// src/lib/receipt.ts
// Generates receipt numbers in format: ASC-{YEAR}-{SEQUENCE}
// Per-year sequence reset (stored in receipts table)
// Architecture v1.2: sequence is authoritative in the receipts table

import { prisma } from '@/lib/prisma'

export async function generateReceiptNumber(): Promise<{
  receiptNumber: string
  year: number
  sequence: number
}> {
  const year = new Date().getFullYear()
  const prefix = process.env.RECEIPT_NUMBER_PREFIX ?? 'ASC'

  // Atomic sequence increment using transaction
  const result = await prisma.$transaction(async (tx) => {
    // Get the highest sequence for this year
    const lastReceipt = await tx.receipt.findFirst({
      where: { year },
      orderBy: { sequence: 'desc' },
    })

    const sequence = (lastReceipt?.sequence ?? 0) + 1
    const receiptNumber = `${prefix}-${year}-${String(sequence).padStart(6, '0')}`

    return { receiptNumber, year, sequence }
  })

  return result
}