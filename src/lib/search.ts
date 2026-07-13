// src/lib/search.ts
// Shared student-identity search filter, reused by every admin list
// service that searches "by student" (Fees, Payments, Receipts, Students,
// and any future module). Matches student full name, username, phone, and
// the student's own numeric ID (referred to in the UI as "Student ID").
// Phone is included per Phase 8.1 Batch 8c decision -- an enhancement to
// every module that already uses this helper, not a regression.
//
// Deliberately does NOT match Sport or Batch names — Sport/Batch already
// have dedicated dropdown filters, so search stays focused on student
// identity only (Phase 8.1 Batch 8b decision).

import type { Prisma } from '@prisma/client'

export function buildStudentSearchFilter(search: string): Prisma.StudentWhereInput {
  const trimmed = search.trim()

  const conditions: Prisma.StudentWhereInput[] = [
    { fullName: { contains: trimmed, mode: 'insensitive' } },
    { user: { username: { contains: trimmed, mode: 'insensitive' } } },
    { phone: { contains: trimmed } },
  ]

  const asId = Number(trimmed)
  if (Number.isInteger(asId) && asId > 0) {
    conditions.push({ id: asId })
  }

  return { OR: conditions }
}