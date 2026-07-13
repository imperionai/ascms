// src/frontend/types/performance.ts
//
// Types for the Performance Management domain — shared between the Coach
// Portal (recording evaluations) and Student Portal (viewing own history).
// Kept as one dedicated file rather than split per portal, since both
// GET /api/coach/performance and GET /api/student/performance return the
// identical { performances, pagination } shape (same performanceSelect in
// performance.service.ts backs both routes) — unlike e.g. student-receipt.ts,
// which exists separately from receipt.ts because the admin and student
// receipt shapes genuinely differ.
//
// Verified against: src/app/api/coach/performance/route.ts
//                    src/app/api/student/performance/route.ts
//                    src/lib/performance/performance.service.ts
//                    src/lib/validators/performance.ts
//
// evaluationDate/createdAt/updatedAt are typed as `string` (ISO date string),
// not `Date` — same convention as CoachPortalStudent.joiningDate in
// coachPortal.ts: the route handler performs no explicit serialization, so
// the Date is converted to an ISO 8601 string implicitly by
// NextResponse.json's JSON.stringify.
//
// Attendance is intentionally absent — deferred to a future standalone
// Attendance module, not part of this domain.

export interface PerformanceStudent {
  id: number;
  fullName: string;
}

export interface PerformanceCoach {
  id: number;
  fullName: string;
}

export type PerformanceRating = 1 | 2 | 3 | 4 | 5;

export interface PerformanceRecord {
  id: number;
  evaluationDate: string; // ISO date string
  punctuality: PerformanceRating;
  technique: PerformanceRating;
  fitness: PerformanceRating;
  discipline: PerformanceRating;
  remarks: string | null;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  student: PerformanceStudent;
  coach: PerformanceCoach;
}

export interface PerformancePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListPerformanceResult {
  performances: PerformanceRecord[];
  pagination: PerformancePagination;
}

// ── POST /api/coach/performance ──────────────────────────────────────────
// Mirrors createPerformanceSchema in src/lib/validators/performance.ts.
// coachId is never sent by the client — resolved server-side from the JWT.

export interface CreatePerformanceInput {
  studentId: number;
  evaluationDate: string; // ISO date string
  punctuality: PerformanceRating;
  technique: PerformanceRating;
  fitness: PerformanceRating;
  discipline: PerformanceRating;
  remarks?: string | null;
}

// POST /api/coach/performance returns the created row in the same shape
// as every other Performance record — no separate result shape needed.

export type CreatePerformanceResult = PerformanceRecord;

// ── GET /api/coach/performance (query params) ────────────────────────────
// Mirrors listPerformanceSchema in src/lib/validators/performance.ts.
// studentId is meaningful here — it narrows the coach's own recorded
// evaluations to one student (ownership-checked server-side).

export interface CoachPerformanceParams {
  page?: number;
  limit?: number;
  studentId?: number;
  search?: string;
}

// ── GET /api/student/performance (query params) ──────────────────────────
// Mirrors listPerformanceSchema in src/lib/validators/performance.ts, minus
// studentId — the backend ignores it on this route regardless (scope is
// always the authenticated student's own records), so it's omitted here
// entirely rather than typed-but-meaningless.

export interface StudentPerformanceParams {
  page?: number;
  limit?: number;
}