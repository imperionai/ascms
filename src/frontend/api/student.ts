// src/frontend/api/student.ts
//
// API layer for admin Student Management. Mirrors src/frontend/api/auth.ts
// and report.ts in shape and conventions — thin wrappers around the typed
// get/put/patch helpers in request.ts, no business logic here.

import { get, put, patch } from './request';
import type {
  StudentsListResult,
  StudentDetail,
  StudentUpdateResult,
  ListStudentsParams,
  StudentUpdateInput,
  StudentStatusUpdateInput,
  StudentStatusUpdateResult,
  BatchTransferInput,
  BatchTransferResult,
  ResetStudentPasswordInput,
  ResetStudentPasswordResult,
} from '@/frontend/types/student';

/**
 * GET /api/admin/students
 * Undefined params are simply omitted from the query string by axios —
 * matches the route handler's `?? undefined` handling on each param.
 */
export async function listStudents(params: ListStudentsParams): Promise<StudentsListResult> {
  return get<StudentsListResult>('/admin/students', { params });
}

/**
 * GET /api/admin/students/[id]
 */
export async function getStudent(id: number): Promise<StudentDetail> {
  return get<StudentDetail>(`/admin/students/${id}`);
}

/**
 * PUT /api/admin/students/[id]
 * Only fullName, phone, address, guardianName, guardianPhone are accepted —
 * username and gender are locked at registration (see updateStudentSchema).
 */
export async function updateStudent(
  id: number,
  input: StudentUpdateInput,
): Promise<StudentUpdateResult> {
  return put<StudentUpdateResult>(`/admin/students/${id}`, input);
}

/**
 * PATCH /api/admin/students/[id]/status
 * Deactivate/reactivate only — SUSPENDED is not settable through this
 * endpoint (see StudentStatusUpdateInput).
 */
export async function updateStudentStatus(
  id: number,
  input: StudentStatusUpdateInput,
): Promise<StudentStatusUpdateResult> {
  return patch<StudentStatusUpdateResult>(`/admin/students/${id}/status`, input);
}

/**
 * PATCH /api/admin/students/[id]/batch
 * Transfers the student's active batch assignment. Backend validates
 * capacity, active status, and sport status — errors surface via
 * parseApiError() same as every other mutation.
 */
export async function transferStudentBatch(
  id: number,
  input: BatchTransferInput,
): Promise<BatchTransferResult> {
  return patch<BatchTransferResult>(`/admin/students/${id}/batch`, input);
}

/**
 * PATCH /api/admin/students/[id]/password
 * Never returns the password, old or new, on success or failure.
 */
export async function resetStudentPassword(
  id: number,
  input: ResetStudentPasswordInput,
): Promise<ResetStudentPasswordResult> {
  return patch<ResetStudentPasswordResult>(`/admin/students/${id}/password`, input);
}
