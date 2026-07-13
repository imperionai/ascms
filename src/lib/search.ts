// src/lib/search.ts
// Shared identity search filters, reused by every admin list service that
// searches "by student", "by coach", or "by registration" (Fees, Payments,
// Receipts, Students, Coaches, Registrations, and any future module).
// buildStudentSearchFilter/buildCoachSearchFilter match full name,
// username, phone, and the entity's own numeric ID.
// buildRegistrationSearchFilter matches only full name/username, since a
// RegistrationRequest has no Student row (and therefore no student ID) to
// search until the registration is approved. Kept together in this one
// file per Phase 8.1 Batch 8c decision, rather than split across service
// files.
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
// RegistrationRequest stores fullName/username directly on itself — a
// pending or rejected registration has no Student row yet (that's only
// created on approval), so this cannot reach through a Student relation
// the way buildStudentSearchFilter does. No numeric-ID match is offered
// here, unlike the Student/Coach variants — there is no meaningful
// "Student ID" to search by before a Student row exists.
export function buildRegistrationSearchFilter(search: string): Prisma.RegistrationRequestWhereInput {
  const trimmed = search.trim()

  return {
    OR: [
      { fullName: { contains: trimmed, mode: 'insensitive' } },
      { username: { contains: trimmed, mode: 'insensitive' } },
    ],
  }
}