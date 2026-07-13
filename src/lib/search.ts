// src/lib/search.ts
// Shared identity search filters, reused by every admin list service that
// searches "by student" or "by coach" (Fees, Payments, Receipts, Students,
// Coaches, and any future module). Each matches full name, username,
// phone, and the entity's own numeric ID. Kept together in this one file
// per Phase 8.1 Batch 8c decision, rather than split across service files.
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

export function buildCoachSearchFilter(search: string): Prisma.CoachWhereInput {
  const trimmed = search.trim()

  const conditions: Prisma.CoachWhereInput[] = [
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
