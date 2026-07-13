// src/lib/reports/report.service.ts
// Reports & Analytics business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern.
// logger.admin() used for all report events via safeLog().
// All Prisma.Decimal fields returned raw — route handlers serialize via .toString().
// Zero cross-service imports — all queries go directly to Prisma.
//
// OVERDUE is computed lazily: status=PENDING + dueDate < now().
// Consistent with fee.service.ts — OVERDUE is never stored in DB.
//
// Phase 8.1 (StudentBatch billing redesign): FeeRecord belongs to
// StudentBatch now, not Student directly. Every place that previously
// queried Student.feeRecords now joins through Student.studentBatches[].
// feeRecords instead, and sums pending fees across ALL of a student's sport
// enrollments, not just one.
//
// Phase 8.1 Batch 8a: getStudentReport no longer assumes a single active
// batch per student. StudentReportRow.batch/sport (singular, take: 1) is
// replaced by activeBatches: { batchName, sportName }[] — every active
// enrollment is represented, none silently dropped. pendingFees remains a
// single summed value (not duplicated per enrollment) and continues to
// include fees from now-inactive enrollments, since historical fees never
// change on deactivation — only the *display* list of active enrollments
// is filtered to isActive: true.

import { Prisma, PaymentStatus, PaymentMethod, FeeStatus } from '@prisma/client'
import { buildStudentSearchFilter } from '@/lib/search'
import { prisma }           from '@/lib/prisma'
import { logger }           from '@/lib/logger'
import { Errors }           from '@/lib/errors'
import type {
  FinancialReportInput,
  StudentReportInput,
  BatchReportInput,
  PaymentReportInput,
  ReceiptReportInput,
  ExportReportInput,
} from '@/lib/validators/report'

// ── Types ────────────────────────────────────────────────────────────────────────

export interface DashboardStats {
  students: {
    total:     number
    active:    number
    inactive:  number
    suspended: number
    newLast30Days: number
  }
  coaches: {
    total:    number
    active:   number
    inactive: number
  }
  sports: {
    total:  number
    active: number
  }
  batches: {
    total:    number
    active:   number
    inactive: number
  }
  fees: {
    totalPending:             Prisma.Decimal | null
    totalOverdue:             Prisma.Decimal | null
    totalCollectedThisMonth:  Prisma.Decimal | null
    totalCollectedAllTime:    Prisma.Decimal | null
  }
  payments: {
    totalOnline:  Prisma.Decimal | null
    totalOffline: Prisma.Decimal | null
    countOnline:  number
    countOffline: number
  }
  receipts: {
    total:           number
    whatsappSent:    number
    whatsappPending: number
    pdfGenerated:    number
  }
  revenueLast7Days:  RevenueDataPoint[]
  revenueLast30Days: RevenueDataPoint[]
  topLists: {
    topSportsByStudents:  TopSport[]
    topCoachesByStudents: TopCoach[]
    topBatchesByOccupancy: TopBatch[]
    topStudentsByPendingDues: TopStudentDue[]
  }
}

export interface RevenueDataPoint {
  date:   string           // YYYY-MM-DD
  amount: Prisma.Decimal
  count:  number
}

export interface TopSport {
  id:           number
  name:         string
  studentCount: number
}

export interface TopCoach {
  id:           number
  fullName:     string
  studentCount: number
}

export interface TopBatch {
  id:           number
  name:         string
  sport:        string
  currentCount: number
  maxCapacity:  number
  occupancy:    number     // percentage 0–100
}

export interface TopStudentDue {
  id:          number
  fullName:    string
  username:    string
  totalDue:    Prisma.Decimal | null
  pendingCount: number
}

export interface FinancialBreakdownItem {
  label:   string
  amount:  Prisma.Decimal
  count:   number
  online:  Prisma.Decimal
  offline: Prisma.Decimal
}

export interface FinancialReport {
  period:  string
  from:    string
  to:      string
  summary: { totalAmount: Prisma.Decimal; count: number }
  breakdown: FinancialBreakdownItem[]
}

// Phase 8.1 Batch 8a: replaces the old singular batch/sport (take: 1)
// fields — a student can have several active enrollments, and every one
// of them must be represented, not just the first.

export interface StudentReportActiveBatch {
  batchName: string
  sportName: string
}

export interface StudentReportRow {
  id:            number
  fullName:      string
  username:      string
  phone:         string
  joiningDate:   Date
  status:        string
  activeBatches: StudentReportActiveBatch[]
  pendingFees:   Prisma.Decimal | null
}

export interface StudentReport {
  type:     string
  total:    number
  students: StudentReportRow[]
}

export interface BatchReportRow {
  id:           number
  name:         string
  sport:        string
  coach:        string
  maxCapacity:  number
  currentCount: number
  occupancy:    number
  monthlyFee:   Prisma.Decimal
  isActive:     boolean
}

export interface BatchReport {
  type:    string
  batches: BatchReportRow[]
}

export interface PaymentReport {
  type: string
  summary: {
    totalOnline:   Prisma.Decimal | null
    totalOffline:  Prisma.Decimal | null
    countOnline:   number
    countOffline:  number
    grandTotal:    Prisma.Decimal
  }
  trend: Array<{ label: string; amount: Prisma.Decimal; count: number }>
}

export interface ReceiptReport {
  type:            string
  total:           number
  pdfGenerated:    number
  pdfPending:      number
  whatsappSent:    number
  whatsappPending: number
}

// ── Helpers ──────────────────────────────────────────────────────────────────────

function toDateRange(from?: string, to?: string): { gte: Date; lte: Date } {
  const now = new Date()
  return {
    gte: from ? new Date(from + 'T00:00:00.000Z') : new Date(now.getFullYear(), 0, 1),
    lte: to   ? new Date(to   + 'T23:59:59.999Z') : now,
  }
}

function dateLabel(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function groupByDate<T extends { paidAt: Date | null; amount: Prisma.Decimal }>(
  rows: T[]
): FinancialBreakdownItem[] {
  const map = new Map<string, { amount: Prisma.Decimal; count: number; online: Prisma.Decimal; offline: Prisma.Decimal }>()

  for (const row of rows) {
    const label = dateLabel(row.paidAt ?? new Date())
    const existing = map.get(label) ?? {
      amount:  new Prisma.Decimal(0),
      count:   0,
      online:  new Prisma.Decimal(0),
      offline: new Prisma.Decimal(0),
    }
    existing.amount = existing.amount.add(row.amount)
    existing.count += 1
    // We don't have method here — use a separate grouper below
    map.set(label, existing)
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, v]) => ({ label, ...v }))
}

type PaymentWithMethodAndDate = {
  paidAt:  Date | null
  amount:  Prisma.Decimal
  method:  PaymentMethod
}

function groupPaymentsByLabel(
  payments: PaymentWithMethodAndDate[],
  labelFn: (date: Date) => string
): FinancialBreakdownItem[] {
  const map = new Map<string, { amount: Prisma.Decimal; count: number; online: Prisma.Decimal; offline: Prisma.Decimal }>()

  for (const p of payments) {
    const d = p.paidAt ?? new Date()
    const label = labelFn(d)
    const existing = map.get(label) ?? {
      amount:  new Prisma.Decimal(0),
      count:   0,
      online:  new Prisma.Decimal(0),
      offline: new Prisma.Decimal(0),
    }
    existing.amount = existing.amount.add(p.amount)
    existing.count += 1
    if (p.method === PaymentMethod.ONLINE) {
      existing.online = existing.online.add(p.amount)
    } else {
      existing.offline = existing.offline.add(p.amount)
    }
    map.set(label, existing)
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, v]) => ({ label, ...v }))
}

function weekLabel(date: Date): string {
  const start = new Date(date)
  start.setDate(date.getDate() - date.getDay())
  return `Week of ${start.toISOString().slice(0, 10)}`
}

function monthLabel(date: Date): string {
  return date.toLocaleString('en-IN', { month: 'long', year: 'numeric' })
}

function yearLabel(date: Date): string {
  return String(date.getFullYear())
}

// ── getDashboardStats ─────────────────────────────────────────────────────────────
// Returns all dashboard statistics including charts and top lists.
// All counts and aggregates fetched in parallel via Promise.all.

export async function getDashboardStats(): Promise<DashboardStats> {
  const now   = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

  const thirtyDaysAgo = new Date(now)
  thirtyDaysAgo.setDate(now.getDate() - 30)

  const sevenDaysAgo = new Date(now)
  sevenDaysAgo.setDate(now.getDate() - 7)

  const [
    // Student counts
    totalStudents,
    activeStudents,
    inactiveStudents,
    suspendedStudents,
    newStudentsLast30Days,

    // Coach counts
    totalCoaches,
    activeCoaches,
    inactiveCoaches,

    // Sports
    totalSports,
    activeSports,

    // Batches
    totalBatches,
    activeBatches,
    inactiveBatches,

    // Fee aggregates
    pendingFeeSum,
    overdueFeeSum,
    thisMonthPayments,
    allTimePayments,

    // Payment mode
    onlinePayments,
    offlinePayments,

    // Receipts
    totalReceipts,
    whatsappSentReceipts,
    pdfGeneratedReceipts,

    // Revenue last 7 days
    last7DaysPayments,

    // Revenue last 30 days
    last30DaysPayments,

    // Top sports
    topSportsRaw,

    // Top coaches
    topCoachesRaw,

    // Top batches by occupancy
    topBatchesRaw,

    // Top students with pending dues
    topPendingStudents,

  ] = await Promise.all([
    // ── Students ──
    prisma.student.count(),
    prisma.student.count({ where: { user: { status: 'ACTIVE' } } }),
    prisma.student.count({ where: { user: { status: 'INACTIVE' } } }),
    prisma.student.count({ where: { user: { status: 'SUSPENDED' } } }),
    prisma.student.count({ where: { joiningDate: { gte: thirtyDaysAgo } } }),

    // ── Coaches ──
    prisma.coach.count(),
    prisma.coach.count({ where: { user: { status: 'ACTIVE' } } }),
    prisma.coach.count({ where: { user: { status: 'INACTIVE' } } }),

    // ── Sports ──
    prisma.sport.count(),
    prisma.sport.count({ where: { isActive: true } }),

    // ── Batches ──
    prisma.batch.count(),
    prisma.batch.count({ where: { isActive: true } }),
    prisma.batch.count({ where: { isActive: false } }),

    // ── Fee aggregates ──
    prisma.feeRecord.aggregate({
      _sum: { amount: true },
      where: { status: FeeStatus.PENDING, dueDate: { gte: now } },
    }),
    prisma.feeRecord.aggregate({
      _sum: { amount: true },
      where: { status: FeeStatus.PENDING, dueDate: { lt: now } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: PaymentStatus.COMPLETED, paidAt: { gte: today } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: PaymentStatus.COMPLETED },
    }),

    // ── Payment modes ──
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: { id: true },
      where: { status: PaymentStatus.COMPLETED, method: PaymentMethod.ONLINE },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: { id: true },
      where: { status: PaymentStatus.COMPLETED, method: PaymentMethod.OFFLINE },
    }),

    // ── Receipts ──
    prisma.receipt.count(),
    prisma.receipt.count({ where: { whatsappSent: true } }),
    prisma.receipt.count({ where: { pdfUrl: { not: null } } }),

    // ── Revenue last 7 days (daily) ──
    prisma.payment.findMany({
      where: {
        status: PaymentStatus.COMPLETED,
        paidAt: { gte: sevenDaysAgo },
      },
      select: { paidAt: true, amount: true },
      orderBy: { paidAt: 'asc' },
    }),

    // ── Revenue last 30 days (daily) ──
    prisma.payment.findMany({
      where: {
        status: PaymentStatus.COMPLETED,
        paidAt: { gte: thirtyDaysAgo },
      },
      select: { paidAt: true, amount: true },
      orderBy: { paidAt: 'asc' },
    }),

    // ── Top 5 sports by active student count ──
    prisma.sport.findMany({
      where: { isActive: true },
      select: {
        id:   true,
        name: true,
        batches: {
          where: { isActive: true },
          select: {
            studentBatches: {
              where: { isActive: true },
              select: { id: true },
            },
          },
        },
      },
    }),

    // ── Top 5 coaches by assigned active students ──
    prisma.coach.findMany({
      where: { user: { status: 'ACTIVE' } },
      select: {
        id:       true,
        fullName: true,
        batches: {
          where: { isActive: true },
          select: {
            studentBatches: {
              where: { isActive: true },
              select: { id: true },
            },
          },
        },
      },
    }),

    // ── Top 5 batches by occupancy ──
    prisma.batch.findMany({
      where: { isActive: true, maxCapacity: { gt: 0 } },
      select: {
        id:           true,
        name:         true,
        currentCount: true,
        maxCapacity:  true,
        sport:        { select: { name: true } },
      },
      orderBy: { currentCount: 'desc' },
      take:    10,   // fetch 10, sort by % in TypeScript
    }),

    // ── Top 10 students with highest pending dues ──
    // Phase 8.1: FeeRecord belongs to StudentBatch now, not Student
    // directly — joins through studentBatches. A student's total due is
    // summed across every one of their sport enrollments' pending fees,
    // not just one.
    prisma.student.findMany({
      where: {
        user: { status: 'ACTIVE' },
        studentBatches: {
          some: {
            feeRecords: { some: { status: FeeStatus.PENDING } },
          },
        },
      },
      select: {
        id:       true,
        fullName: true,
        user:     { select: { username: true } },
        studentBatches: {
          select: {
            feeRecords: {
              where:  { status: FeeStatus.PENDING },
              select: { amount: true },
            },
          },
        },
      },
    }),
  ])

  // ── Process revenue data points ──
  const buildDailyPoints = (
    payments: { paidAt: Date | null; amount: Prisma.Decimal }[]
  ): RevenueDataPoint[] => {
    const map = new Map<string, { amount: Prisma.Decimal; count: number }>()
    for (const p of payments) {
      const label = dateLabel(p.paidAt ?? new Date())
      const ex = map.get(label) ?? { amount: new Prisma.Decimal(0), count: 0 }
      ex.amount = ex.amount.add(p.amount)
      ex.count += 1
      map.set(label, ex)
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, ...v }))
  }

  // ── Process top sports ──
  const topSports: TopSport[] = topSportsRaw
    .map((s) => ({
      id:           s.id,
      name:         s.name,
      studentCount: s.batches.reduce((sum, b) => sum + b.studentBatches.length, 0),
    }))
    .sort((a, b) => b.studentCount - a.studentCount)
    .slice(0, 5)

  // ── Process top coaches ──
  const topCoaches: TopCoach[] = topCoachesRaw
    .map((c) => ({
      id:           c.id,
      fullName:     c.fullName,
      studentCount: c.batches.reduce((sum, b) => sum + b.studentBatches.length, 0),
    }))
    .sort((a, b) => b.studentCount - a.studentCount)
    .slice(0, 5)

  // ── Process top batches by occupancy % ──
  const topBatches: TopBatch[] = topBatchesRaw
    .map((b) => ({
      id:           b.id,
      name:         b.name,
      sport:        b.sport.name,
      currentCount: b.currentCount,
      maxCapacity:  b.maxCapacity,
      occupancy:    Math.round((b.currentCount / b.maxCapacity) * 100),
    }))
    .sort((a, b) => b.occupancy - a.occupancy)
    .slice(0, 5)

  // ── Process top students with pending dues ──
  // Sums pending fees across ALL of a student's sport enrollments — a
  // multi-sport student's total due reflects every active enrollment, not
  // just one.
  const topStudentsDue: TopStudentDue[] = topPendingStudents
    .map((s) => {
      const allPendingFees = s.studentBatches.flatMap((sb) => sb.feeRecords)
      const totalDue = allPendingFees.reduce(
        (sum, f) => sum.add(f.amount),
        new Prisma.Decimal(0)
      )
      return {
        id:           s.id,
        fullName:     s.fullName,
        username:     s.user.username,
        totalDue,
        pendingCount: allPendingFees.length,
      }
    })
    .sort((a, b) => b.totalDue.comparedTo(a.totalDue))
    .slice(0, 10)

  await safeLog('REPORT_GENERATED', { type: 'dashboard' })

  return {
    students: {
      total:         totalStudents,
      active:        activeStudents,
      inactive:      inactiveStudents,
      suspended:     suspendedStudents,
      newLast30Days: newStudentsLast30Days,
    },
    coaches: {
      total:    totalCoaches,
      active:   activeCoaches,
      inactive: inactiveCoaches,
    },
    sports: {
      total:  totalSports,
      active: activeSports,
    },
    batches: {
      total:    totalBatches,
      active:   activeBatches,
      inactive: inactiveBatches,
    },
    fees: {
      totalPending:            pendingFeeSum._sum.amount,
      totalOverdue:            overdueFeeSum._sum.amount,
      totalCollectedThisMonth: thisMonthPayments._sum.amount,
      totalCollectedAllTime:   allTimePayments._sum.amount,
    },
    payments: {
      totalOnline:  onlinePayments._sum.amount,
      totalOffline: offlinePayments._sum.amount,
      countOnline:  onlinePayments._count.id,
      countOffline: offlinePayments._count.id,
    },
    receipts: {
      total:           totalReceipts,
      whatsappSent:    whatsappSentReceipts,
      whatsappPending: totalReceipts - whatsappSentReceipts,
      pdfGenerated:    pdfGeneratedReceipts,
    },
    revenueLast7Days:  buildDailyPoints(last7DaysPayments),
    revenueLast30Days: buildDailyPoints(last30DaysPayments),
    topLists: {
      topSportsByStudents:      topSports,
      topCoachesByStudents:     topCoaches,
      topBatchesByOccupancy:    topBatches,
      topStudentsByPendingDues: topStudentsDue,
    },
  }
}

// ── getFinancialReport ───────────────────────────────────────────────────────────

export async function getFinancialReport(
  input: FinancialReportInput
): Promise<FinancialReport> {

  const { period, year, month, from, to } = input
  const now = new Date()

  let rangeFrom: Date
  let rangeTo:   Date
  let labelFn:   (d: Date) => string

  switch (period) {
    case 'daily': {
      const y = year  ?? now.getFullYear()
      const m = month ?? now.getMonth() + 1
      rangeFrom = new Date(Date.UTC(y, m - 1, 1))
      rangeTo   = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999))
      labelFn   = (d) => dateLabel(d)
      break
    }
    case 'weekly': {
      const y = year ?? now.getFullYear()
      rangeFrom = new Date(Date.UTC(y, 0, 1))
      rangeTo   = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999))
      labelFn   = weekLabel
      break
    }
    case 'monthly': {
      const y = year ?? now.getFullYear()
      rangeFrom = new Date(Date.UTC(y, 0, 1))
      rangeTo   = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999))
      labelFn   = monthLabel
      break
    }
    case 'yearly': {
      rangeFrom = new Date(Date.UTC(2024, 0, 1))
      rangeTo   = new Date(Date.UTC(now.getFullYear(), 11, 31, 23, 59, 59, 999))
      labelFn   = yearLabel
      break
    }
    case 'custom': {
      // refine() in schema guarantees from + to are present
      rangeFrom = new Date(from! + 'T00:00:00.000Z')
      rangeTo   = new Date(to!   + 'T23:59:59.999Z')
      labelFn   = (d) => dateLabel(d)
      break
    }
  }

  const payments = await prisma.payment.findMany({
    where: {
      status: PaymentStatus.COMPLETED,
      paidAt: { gte: rangeFrom, lte: rangeTo },
    },
    select: { paidAt: true, amount: true, method: true },
    orderBy: { paidAt: 'asc' },
  })

  const breakdown = groupPaymentsByLabel(payments, labelFn)

  const totalAmount = payments.reduce(
    (sum, p) => sum.add(p.amount),
    new Prisma.Decimal(0)
  )

  await safeLog('REPORT_GENERATED', { type: 'financial', period })

  return {
    period,
    from: dateLabel(rangeFrom),
    to:   dateLabel(rangeTo),
    summary: { totalAmount, count: payments.length },
    breakdown,
  }
}

// ── getStudentReport ─────────────────────────────────────────────────────────────
// Phase 8.1 Batch 8a: every branch now returns activeBatches: { batchName,
// sportName }[] instead of singular batch/sport strings — a student with
// several active enrollments has every one of them represented, not just
// the first. pendingFees remains a single summed value (not duplicated per
// enrollment) and, in the pending_fees branch, continues to sum fees from
// now-inactive enrollments too — historical fees never change on
// deactivation. Only the displayed activeBatches list is filtered to
// isActive: true.

export async function getStudentReport(
  input: StudentReportInput
): Promise<StudentReport> {

  const { type, from, to, search, sportId, batchId } = input

  const activeBatchesSelect = {
    where:  { isActive: true },
    select: {
      batch: {
        select: {
          name:  true,
          sport: { select: { name: true } },
        },
      },
    },
  }

  // Phase 8.1 Batch 8c: shared sportId/batchId narrowing used by the
  // active/inactive/new_registrations branches below — joins through
  // studentBatches, restricted to isActive: true, so the filter reflects
  // a student's CURRENT enrollment, consistent with activeBatchesSelect
  // only displaying active enrollments. Returns null when neither is
  // supplied, so callers can skip adding a condition entirely.
  function sportOrBatchFilter(): Prisma.StudentWhereInput | null {
    if (sportId === undefined && batchId === undefined) return null
    const studentBatchWhere: Prisma.StudentBatchWhereInput = { isActive: true }
    if (batchId !== undefined) studentBatchWhere.batchId = batchId
    if (sportId !== undefined) studentBatchWhere.batch = { sportId }
    return { studentBatches: { some: studentBatchWhere } }
  }

  let students: StudentReportRow[] = []

  if (type === 'active' || type === 'inactive') {
    const status = type === 'active' ? 'ACTIVE' : 'INACTIVE'
    const conditions: Prisma.StudentWhereInput[] = [{ user: { status } }]
    if (search) conditions.push(buildStudentSearchFilter(search))
    const sportBatchCond = sportOrBatchFilter()
    if (sportBatchCond) conditions.push(sportBatchCond)

    const raw = await prisma.student.findMany({
      where: { AND: conditions },
      select: {
        id:          true,
        fullName:    true,
        phone:       true,
        joiningDate: true,
        user:        { select: { username: true, status: true } },
        studentBatches: activeBatchesSelect,
      },
      orderBy: { fullName: 'asc' },
    })
    students = raw.map((s) => ({
      id:           s.id,
      fullName:     s.fullName,
      username:     s.user.username,
      phone:        s.phone,
      joiningDate:  s.joiningDate,
      status:       s.user.status,
      activeBatches: s.studentBatches.map((sb) => ({
        batchName: sb.batch.name,
        sportName: sb.batch.sport.name,
      })),
      pendingFees:  null,
    }))

  } else if (type === 'new_registrations') {
    const { gte, lte } = toDateRange(from, to)
    const conditions: Prisma.StudentWhereInput[] = [{ joiningDate: { gte, lte } }]
    if (search) conditions.push(buildStudentSearchFilter(search))
    const sportBatchCond = sportOrBatchFilter()
    if (sportBatchCond) conditions.push(sportBatchCond)

    const raw = await prisma.student.findMany({
      where: { AND: conditions },
      select: {
        id:          true,
        fullName:    true,
        phone:       true,
        joiningDate: true,
        user:        { select: { username: true, status: true } },
        studentBatches: activeBatchesSelect,
      },
      orderBy: { joiningDate: 'desc' },
    })
    students = raw.map((s) => ({
      id:           s.id,
      fullName:     s.fullName,
      username:     s.user.username,
      phone:        s.phone,
      joiningDate:  s.joiningDate,
      status:       s.user.status,
      activeBatches: s.studentBatches.map((sb) => ({
        batchName: sb.batch.name,
        sportName: sb.batch.sport.name,
      })),
      pendingFees:  null,
    }))

  } else if (type === 'pending_fees') {
    // Phase 8.1 Batch 8c: sport/batch narrowing applies to the SAME
    // enrollment that has the pending fee — combined into one `some`
    // block below, not two independent conditions that could describe
    // different enrollments for a multi-sport student. isActive is only
    // enforced when a sport/batch filter is actually supplied, preserving
    // the existing default behavior (a pending fee from a now-inactive
    // enrollment still surfaces the student when no sport/batch filter
    // is applied).
    const studentBatchSome: Prisma.StudentBatchWhereInput = {
      feeRecords: { some: { status: FeeStatus.PENDING } },
    }
    if (sportId !== undefined || batchId !== undefined) {
      studentBatchSome.isActive = true
      if (batchId !== undefined) studentBatchSome.batchId = batchId
      if (sportId !== undefined) studentBatchSome.batch = { sportId }
    }

    const conditions: Prisma.StudentWhereInput[] = [
      { user: { status: 'ACTIVE' } },
      { studentBatches: { some: studentBatchSome } },
    ]
    if (search) conditions.push(buildStudentSearchFilter(search))

    const raw = await prisma.student.findMany({
      where: { AND: conditions },
      select: {
        id:          true,
        fullName:    true,
        phone:       true,
        joiningDate: true,
        user:        { select: { username: true, status: true } },
        studentBatches: {
          select: {
            isActive: true,
            batch: {
              select: {
                name:  true,
                sport: { select: { name: true } },
              },
            },
            feeRecords: {
              where:  { status: FeeStatus.PENDING },
              select: { amount: true },
            },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    })
    students = raw.map((s) => {
      // Pending fees sum across EVERY enrollment, active or not — a
      // pending fee from a now-deactivated sport is still owed and must
      // never disappear from the total just because the enrollment ended.
      const allPendingFees = s.studentBatches.flatMap((sb) => sb.feeRecords)
      const pendingFees = allPendingFees.reduce(
        (sum, f) => sum.add(f.amount),
        new Prisma.Decimal(0)
      )
      // The displayed Sport/Batch list, however, only shows CURRENTLY
      // active enrollments — consistent with the active/inactive/
      // new_registrations branches above.
      const activeBatches = s.studentBatches
        .filter((sb) => sb.isActive)
        .map((sb) => ({
          batchName: sb.batch.name,
          sportName: sb.batch.sport.name,
        }))
      return {
        id:          s.id,
        fullName:    s.fullName,
        username:    s.user.username,
        phone:       s.phone,
        joiningDate: s.joiningDate,
        status:      s.user.status,
        activeBatches,
        pendingFees,
      }
    })
  }

  await safeLog('REPORT_GENERATED', { type: `student_${type}` })

  return { type, total: students.length, students }
}

// ── getBatchReport ────────────────────────────────────────────────────────────────

export async function getBatchReport(
  input: BatchReportInput
): Promise<BatchReport> {

  const { type, sportId, coachId } = input

  const where: Prisma.BatchWhereInput = {}
  if (sportId !== undefined) where.sportId = sportId
  if (coachId !== undefined) where.coachId = coachId

  const raw = await prisma.batch.findMany({
    where,
    select: {
      id:           true,
      name:         true,
      currentCount: true,
      maxCapacity:  true,
      monthlyFee:   true,
      isActive:     true,
      sport:        { select: { name: true } },
      coach:        { select: { fullName: true } },
    },
    orderBy: type === 'occupancy'
      ? { currentCount: 'desc' }
      : type === 'coach'
      ? { coach: { fullName: 'asc' } }
      : { sport: { name: 'asc' } },
  })

  const batches: BatchReportRow[] = raw.map((b) => ({
    id:           b.id,
    name:         b.name,
    sport:        b.sport.name,
    coach:        b.coach.fullName,
    maxCapacity:  b.maxCapacity,
    currentCount: b.currentCount,
    occupancy:    b.maxCapacity > 0
      ? Math.round((b.currentCount / b.maxCapacity) * 100)
      : 0,
    monthlyFee: b.monthlyFee,
    isActive:   b.isActive,
  }))

  await safeLog('REPORT_GENERATED', { type: `batch_${type}` })

  return { type, batches }
}

// ── getPaymentReport ──────────────────────────────────────────────────────────────

export async function getPaymentReport(
  input: PaymentReportInput
): Promise<PaymentReport> {

  const { type, from, to, year } = input
  const now = new Date()
  const { gte, lte } = toDateRange(from, to)

  const [online, offline] = await Promise.all([
    prisma.payment.aggregate({
      _sum:   { amount: true },
      _count: { id: true },
      where:  {
        status: PaymentStatus.COMPLETED,
        method: PaymentMethod.ONLINE,
        paidAt: { gte, lte },
      },
    }),
    prisma.payment.aggregate({
      _sum:   { amount: true },
      _count: { id: true },
      where:  {
        status: PaymentStatus.COMPLETED,
        method: PaymentMethod.OFFLINE,
        paidAt: { gte, lte },
      },
    }),
  ])

  const grandTotal = (online._sum.amount ?? new Prisma.Decimal(0))
    .add(offline._sum.amount ?? new Prisma.Decimal(0))

  let trend: Array<{ label: string; amount: Prisma.Decimal; count: number }> = []

  if (type === 'revenue_trend' || type === 'monthly_comparison') {
    const y = year ?? now.getFullYear()
    const payments = await prisma.payment.findMany({
      where: {
        status: PaymentStatus.COMPLETED,
        paidAt: {
          gte: new Date(Date.UTC(y, 0, 1)),
          lte: new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999)),
        },
      },
      select: { paidAt: true, amount: true, method: true },
      orderBy: { paidAt: 'asc' },
    })

    const grouped = groupPaymentsByLabel(payments, monthLabel)
    trend = grouped.map((g) => ({ label: g.label, amount: g.amount, count: g.count }))
  }

  await safeLog('REPORT_GENERATED', { type: `payment_${type}` })

  return {
    type,
    summary: {
      totalOnline:   online._sum.amount,
      totalOffline:  offline._sum.amount,
      countOnline:   online._count.id,
      countOffline:  offline._count.id,
      grandTotal,
    },
    trend,
  }
}

// ── getReceiptReport ──────────────────────────────────────────────────────────────

export async function getReceiptReport(
  input: ReceiptReportInput
): Promise<ReceiptReport> {

  const { type, from, to } = input
  const { gte, lte } = toDateRange(from, to)

  const [total, pdfGenerated, whatsappSent] = await Promise.all([
    prisma.receipt.count({ where: { createdAt: { gte, lte } } }),
    prisma.receipt.count({ where: { createdAt: { gte, lte }, pdfUrl: { not: null } } }),
    prisma.receipt.count({ where: { createdAt: { gte, lte }, whatsappSent: true } }),
  ])

  await safeLog('REPORT_GENERATED', { type: `receipt_${type}` })

  return {
    type,
    total,
    pdfGenerated,
    pdfPending:      total - pdfGenerated,
    whatsappSent,
    whatsappPending: pdfGenerated - whatsappSent,
  }
}

// ── exportReportCsv ───────────────────────────────────────────────────────────────
// Returns a CSV string for the requested report type.
// Route handler sets Content-Type and Content-Disposition headers.

export async function exportReportCsv(
  input: ExportReportInput
): Promise<{ csv: string; filename: string }> {

  const { report } = input

  let csv      = ''
  let filename = `${report}_report.csv`

  if (report === 'financial') {
    const result = await getFinancialReport({
      period: (input.period as FinancialReportInput['period']) ?? 'monthly',
      from:   input.from,
      to:     input.to,
      year:   input.year,
      month:  input.month,
    })
    filename = `financial_${result.period}_${result.from}_${result.to}.csv`
    csv = toCsv(
      ['Period', 'Amount (INR)', 'Count', 'Online (INR)', 'Offline (INR)'],
      result.breakdown.map((b) => [
        b.label,
        b.amount.toString(),
        String(b.count),
        b.online.toString(),
        b.offline.toString(),
      ])
    )

  } else if (report === 'students') {
    const result = await getStudentReport({
      type: (input.type as StudentReportInput['type']) ?? 'active',
      from: input.from,
      to:   input.to,
    })
    filename = `students_${result.type}.csv`
    csv = toCsv(
      ['ID', 'Full Name', 'Username', 'Phone', 'Status', 'Sport / Batch', 'Joining Date', 'Pending Fees (INR)'],
      result.students.map((s) => [
        String(s.id),
        s.fullName,
        s.username,
        s.phone,
        s.status,
        s.activeBatches.map((ab) => `${ab.sportName} (${ab.batchName})`).join('; '),
        s.joiningDate.toISOString().slice(0, 10),
        s.pendingFees?.toString() ?? '',
      ])
    )

  } else if (report === 'batches') {
    const result = await getBatchReport({
      type:    (input.type as BatchReportInput['type']) ?? 'occupancy',
      sportId: input.sportId,
      coachId: input.coachId,
    })
    filename = `batches_${result.type}.csv`
    csv = toCsv(
      ['ID', 'Name', 'Sport', 'Coach', 'Capacity', 'Enrolled', 'Occupancy %', 'Monthly Fee (INR)', 'Active'],
      result.batches.map((b) => [
        String(b.id),
        b.name,
        b.sport,
        b.coach,
        String(b.maxCapacity),
        String(b.currentCount),
        String(b.occupancy),
        b.monthlyFee.toString(),
        b.isActive ? 'Yes' : 'No',
      ])
    )

  } else if (report === 'payments') {
    const result = await getPaymentReport({
      type: (input.type as PaymentReportInput['type']) ?? 'mode_summary',
      from: input.from,
      to:   input.to,
      year: input.year,
    })
    filename = `payments_${result.type}.csv`
    if (result.trend.length > 0) {
      csv = toCsv(
        ['Period', 'Amount (INR)', 'Count'],
        result.trend.map((t) => [t.label, t.amount.toString(), String(t.count)])
      )
    } else {
      csv = toCsv(
        ['Mode', 'Amount (INR)', 'Count'],
        [
          ['Online',  result.summary.totalOnline?.toString()  ?? '0', String(result.summary.countOnline)],
          ['Offline', result.summary.totalOffline?.toString() ?? '0', String(result.summary.countOffline)],
          ['Total',   result.summary.grandTotal.toString(),           String(result.summary.countOnline + result.summary.countOffline)],
        ]
      )
    }

  } else if (report === 'receipts') {
    const result = await getReceiptReport({
      type: (input.type as ReceiptReportInput['type']) ?? 'summary',
      from: input.from,
      to:   input.to,
    })
    filename = `receipts_${result.type}.csv`
    csv = toCsv(
      ['Metric', 'Value'],
      [
        ['Total Receipts',        String(result.total)],
        ['PDF Generated',         String(result.pdfGenerated)],
        ['PDF Pending',           String(result.pdfPending)],
        ['WhatsApp Sent',         String(result.whatsappSent)],
        ['WhatsApp Pending',      String(result.whatsappPending)],
      ]
    )
  } else {
    throw Errors.VALIDATION_ERROR('Invalid report type for export')
  }

  await safeLog('REPORT_EXPORTED', { report, filename })

  return { csv, filename }
}

// ── toCsv ─────────────────────────────────────────────────────────────────────────
// RFC 4180-compliant CSV generator. No external package required.

function toCsv(headers: string[], rows: string[][]): string {
  const escape = (v: string): string => `"${v.replace(/"/g, '""')}"`
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ]
  return lines.join('\r\n')
}

// ── safeLog ───────────────────────────────────────────────────────────────────────
// Logging failures must never break any report operation.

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