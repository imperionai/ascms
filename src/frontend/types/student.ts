// src/frontend/types/student.ts
//
// Mirrors the JSON shapes returned by the Student Management API exactly:
//   GET   /api/admin/students             (src/app/api/admin/students/route.ts)
//   GET   /api/admin/students/[id]        (src/app/api/admin/students/[id]/route.ts)
//   PUT   /api/admin/students/[id]        (src/app/api/admin/students/[id]/route.ts)
//   PATCH /api/admin/students/[id]/status (src/app/api/admin/students/[id]/status/route.ts)
//   PATCH /api/admin/students/[id]/batch  (src/app/api/admin/students/[id]/batch/route.ts)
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

/** Shape used in the list response's currentBatch/currentSport fields. */
export interface StudentListBatch {
  id: number;
  name: string;
  sport: StudentSport;
}

/** Shape used in the detail response's currentBatch field (adds joinedAt). */
export interface StudentCurrentBatch {
  id: number;
  name: string;
  joinedAt: string; // ISO date string
  sport: StudentSport;
}

/** One entry in the detail response's batchHistory array. */
export interface StudentBatchHistoryEntry {
  id: number;
  name: string;
  joinedAt: string; // ISO date string
  leftAt: string | null; // ISO date string
  sport: StudentSport;
}

// ── List response ──────────────────────────────────────────────────────

export interface StudentListItem {
  id: number;
  fullName: string;
  gender: Gender;
  phone: string;
  joiningDate: string; // ISO date string
  user: StudentUser;
  currentBatch: StudentListBatch | null;
  currentSport: StudentSport | null;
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
  currentBatch: StudentCurrentBatch | null;
  batchHistory: StudentBatchHistoryEntry[];
}

// ── Update response ────────────────────────────────────────────────────
// PUT /api/admin/students/[id] returns the same shape as StudentDetail
// minus batchHistory — the route handler only derives + returns currentBatch.

export type StudentUpdateResult = Omit<StudentDetail, 'batchHistory'>;

// ── Request inputs ─────────────────────────────────────────────────────
// Mirrors src/lib/validators/student.ts exactly — only fields the backend
// actually accepts.

export interface ListStudentsParams {
  page?: number;
  limit?: number;
  status?: StudentStatus;
  search?: string;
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

export interface BatchTransferInput {
  batchId: number;
}

export interface BatchTransferResult {
  studentId: number;
  newBatchId: number;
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
