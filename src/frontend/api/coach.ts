// src/frontend/api/coach.ts
//
// API layer for admin Coach Management. Mirrors src/frontend/api/student.ts
// in shape and conventions — thin wrappers around the typed get/post/put/
// patch helpers in request.ts, no business logic here.

import { get, post, put, patch } from './request';
import type {
  CoachesListResult,
  CoachDetail,
  CoachUpdateResult,
  ListCoachesParams,
  CreateCoachInput,
  CreateCoachResult,
  UpdateCoachInput,
  CoachStatusUpdateInput,
  CoachStatusUpdateResult,
  ResetCoachPasswordInput,
  ResetCoachPasswordResult,
} from '@/frontend/types/coach';

/**
 * GET /api/admin/coaches
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listCoaches(params: ListCoachesParams): Promise<CoachesListResult> {
  return get<CoachesListResult>('/admin/coaches', { params });
}

/**
 * GET /api/admin/coaches/[id]
 */
export async function getCoach(id: number): Promise<CoachDetail> {
  return get<CoachDetail>(`/admin/coaches/${id}`);
}

/**
 * POST /api/admin/coaches
 * Throws (via the request layer) on 409 if the username is already taken —
 * surfaced through parseApiError() same as every other mutation.
 */
export async function createCoach(input: CreateCoachInput): Promise<CreateCoachResult> {
  return post<CreateCoachResult>('/admin/coaches', input);
}

/**
 * PUT /api/admin/coaches/[id]
 * Only fullName, phone, specialization are accepted — username and
 * joiningDate are locked at creation (see updateCoachSchema).
 */
export async function updateCoach(id: number, input: UpdateCoachInput): Promise<CoachUpdateResult> {
  return put<CoachUpdateResult>(`/admin/coaches/${id}`, input);
}

/**
 * PATCH /api/admin/coaches/[id]/status
 * Deactivate/reactivate only — does NOT unassign batches (see
 * updateCoachStatusService).
 */
export async function updateCoachStatus(
  id: number,
  input: CoachStatusUpdateInput,
): Promise<CoachStatusUpdateResult> {
  return patch<CoachStatusUpdateResult>(`/admin/coaches/${id}/status`, input);
}

/**
 * PATCH /api/admin/coaches/[id]/password
 * Never returns the password, old or new, on success or failure.
 */
export async function resetCoachPassword(
  id: number,
  input: ResetCoachPasswordInput,
): Promise<ResetCoachPasswordResult> {
  return patch<ResetCoachPasswordResult>(`/admin/coaches/${id}/password`, input);
}