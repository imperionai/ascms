// src/frontend/types/dashboard.ts
//
// Mirrors the JSON shape returned by GET /api/admin/reports
// (see src/app/api/admin/reports/route.ts).
//
// IMPORTANT: All monetary fields are strings here, not numbers.
// The backend serializes Prisma.Decimal -> string via .toString() in the
// route handler. Do not convert to number in this layer — formatting
// happens only at render time via the currency formatter (Batch 2).

export interface DashboardStudentStats {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  newLast30Days: number;
}

export interface DashboardCoachStats {
  total: number;
  active: number;
  inactive: number;
}

export interface DashboardSportStats {
  total: number;
  active: number;
}

export interface DashboardBatchStats {
  total: number;
  active: number;
  inactive: number;
}

export interface DashboardFeeStats {
  totalPending: string;
  totalOverdue: string;
  totalCollectedThisMonth: string;
  totalCollectedAllTime: string;
}

export interface DashboardPaymentStats {
  totalOnline: string;
  totalOffline: string;
  countOnline: number;
  countOffline: number;
}

export interface DashboardReceiptStats {
  total: number;
  whatsappSent: number;
  whatsappPending: number;
  pdfGenerated: number;
}

export interface RevenueDataPoint {
  date: string; // YYYY-MM-DD
  amount: string;
  count: number;
}

export interface TopSport {
  id: number;
  name: string;
  studentCount: number;
}

export interface TopCoach {
  id: number;
  fullName: string;
  studentCount: number;
}

export interface TopBatchOccupancy {
  id: number;
  name: string;
  sport: string;
  currentCount: number;
  maxCapacity: number;
  occupancy: number; // percentage, 0-100
}

export interface TopStudentDue {
  id: number;
  fullName: string;
  username: string;
  totalDue: string;
  pendingCount: number;
}

export interface DashboardTopLists {
  topSportsByStudents: TopSport[];
  topCoachesByStudents: TopCoach[];
  topBatchesByOccupancy: TopBatchOccupancy[];
  topStudentsByPendingDues: TopStudentDue[];
}

export interface DashboardStats {
  students: DashboardStudentStats;
  coaches: DashboardCoachStats;
  sports: DashboardSportStats;
  batches: DashboardBatchStats;
  fees: DashboardFeeStats;
  payments: DashboardPaymentStats;
  receipts: DashboardReceiptStats;
  revenueLast7Days: RevenueDataPoint[];
  revenueLast30Days: RevenueDataPoint[];
  topLists: DashboardTopLists;
}