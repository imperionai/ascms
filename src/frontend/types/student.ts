// src/frontend/types/student.ts
//
// Mirrors the JSON shapes returned by the Student Management API exactly:
//   GET   /api/admin/students             (src/app/api/admin/students/route.ts)
//   GET   /api/admin/students/[id]        (src/app/api/admin/students/[id]/route.ts)
//   PUT   /api/admin/students/[id]        (src/app/api/admin/students/[id]/route.ts)
//   PATCH /api/admin/students/[id]/status (src/app/api/admin/students/[id]/status/route.ts)
//   PATCH /api/admin/students/[id]/batch  (src/app/api/admin/students/[id]/batch/route.ts)
//   POST  /api/admin/students/[id]/batches (src/app/api/admin/students/[id]/batches/route.ts)
//   PATCH /api/admin/students/[id]/batches/[batchId]/deactivate
//
// No monetary fields here, so no string/number caveat like dashboard.ts —
// every field below matches the backend's JSON type directly.

export type Gender = 'MALE' | 'FEMALE';

/**
 * Broader than frontend/types/auth.ts's UserStatus ('ACTIVE' | 'INACTIVE'
 * only, since only those users can hold an authenticated session). Students
 * can also be SUSPENDED (see enum UserStatus in prisma/schema.prisma), and
 * the list filter needs to select it even though the status-toggle action
 * does not expose it (see StudentStatusUpdateInput below).
 */
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface StudentUser {
  id: number;
  username: string;
  status: StudentStatus;
}

export interface StudentSport {
  id: number;
  name: string;
}

export interface StudentCoach {
  id: number;
  fullName: string;
}

/** Shape used in the list response's activeBatches array. */
export interface StudentActiveBatchSummary {
  id: number;
  name: string;
  sport: StudentSport;
}

/**
 * One entry in the detail response's activeBatches array. Phase 8.1: a
 * student can hold several of these at once (multi-sport), replacing the
 * old singular currentBatch field.
 */
export interface StudentActiveBatch {
  id: number; // StudentBatch row id
  joinedAt: string; // ISO date string
  batch: {
    id: number;
    name: string;
    sport: StudentSport;
    coach: StudentCoach;
  };
}

/** One entry in the detail response's batchHistory array. */
export interface StudentBatchHistoryEntry {
  id: number;
  joinedAt: string; // ISO date string
  leftAt: string | null; // ISO date string
  deactivationReason: string | null;
  deactivatedAt: string | null; // ISO date string
  batch: {
    id: number;
    name: string;
    sport: StudentSport;
    coach: StudentCoach;
  };
}

// ── List response ──────────────────────────────────────────────────────

export interface StudentListItem {
  id: number;
  fullName: string;
  gender: Gender;
  phone: string;
  joiningDate: string; // ISO date string
  user: StudentUser;
  activeBatches: StudentActiveBatchSummary[];
}

export interface StudentsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StudentsListResult {
  students: StudentListItem[];
  pagination: StudentsPagination;
}

// ── Detail response ────────────────────────────────────────────────────

export interface StudentDetail {
  id: number;
  fullName: string;
  gender: Gender;
  phone: string;
  address: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  joiningDate: string; // ISO date string
  updatedAt: string; // ISO date string
  user: StudentUser;
  activeBatches: StudentActiveBatch[];
  batchHistory: StudentBatchHistoryEntry[];
}

// ── Update response ────────────────────────────────────────────────────
// PUT /api/admin/students/[id] returns the same shape as StudentDetail
// minus batchHistory — the route handler only derives + returns activeBatches.

export type StudentUpdateResult = Omit<StudentDetail, 'batchHistory'>;

// ── Request inputs ─────────────────────────────────────────────────────
// Mirrors src/lib/validators/student.ts exactly — only fields the backend
// actually accepts.

export interface ListStudentsParams {
  page?: number;
  limit?: number;
  status?: StudentStatus;
  search?: string;
  sportId?: number;
  batchId?: number;
}

export interface StudentUpdateInput {
  fullName?: string;
  phone?: string;
  address?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
}

/**
 * SUSPENDED is intentionally excluded — studentStatusSchema on the backend
 * only accepts ACTIVE or INACTIVE for this endpoint (not a student
 * self-service action).
 */
export interface StudentStatusUpdateInput {
  status: 'ACTIVE' | 'INACTIVE';
}

export interface StudentStatusUpdateResult {
  studentId: number;
  status: 'ACTIVE' | 'INACTIVE';
}

// ── Batch transfer ──────────────────────────────────────────────────────
// Phase 8.1: transfers ONE specific active sport/batch assignment
// (fromBatchId) to a different batch (toBatchId) — a student can hold
// several active assignments at once, so the caller must say which one.

export interface BatchTransferInput {
  fromBatchId: number;
  toBatchId: number;
}

export interface BatchTransferResult {
  studentId: number;
  fromBatchId: number;
  toBatchId: number;
}

// ── Assign batch (Phase 8.1) ────────────────────────────────────────────
// Assigns a student to an ADDITIONAL sport/batch they are not currently
// enrolled in. Purely additive — does not affect any existing assignment.

export interface AssignBatchInput {
  batchId: number;
}

export interface AssignBatchResult {
  studentId: number;
  batchId: number;
}

// ── Deactivate sport (Phase 8.1) ────────────────────────────────────────
// Ends a student's assignment to ONE specific sport/batch. Historical
// payments, receipts, and performance remain untouched.

export interface DeactivateSportInput {
  reason?: string;
}

export interface DeactivateSportResult {
  studentId: number;
  batchId: number;
}

// ── Password reset ────────────────────────────────────────────────────
// Response never includes the password, old or new — see
// resetStudentPasswordService. Mirrors ResetCoachPasswordInput/Result
// in frontend/types/coach.ts exactly.

export interface ResetStudentPasswordInput {
  password: string;
}

export interface ResetStudentPasswordResult {
  studentId: number;
}