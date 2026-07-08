// src/frontend/api/coachPortal.ts
//
// API layer for the Coach Portal (coach viewing their own assigned
// students, recording performance evaluations). Kept separate from
// src/frontend/api/coach.ts, which is ADMIN-side Coach Management —
// different actor, different route group.
//
// get<T>()/post<T>() already unwrap the { success, message, data } envelope
// via unwrap() in request.ts, so these return the real payload directly.

import { get, post } from './request';
import type { CoachStudentsResult } from '@/frontend/types/coachPortal';
import type {
  CoachPerformanceParams,
  ListPerformanceResult,
  CreatePerformanceInput,
  CreatePerformanceResult,
} from '@/frontend/types/performance';

/**
 * GET /api/coach/students
 * No params — always returns the full list of active students across
 * the authenticated coach's active batches. Coach identity is resolved
 * server-side from the JWT (x-user-id header), never sent by the client.
 */
export async function getCoachStudents(): Promise<CoachStudentsResult> {
  return get<CoachStudentsResult>('/coach/students');
}

/**
 * GET /api/coach/performance
 * Returns evaluations recorded by the authenticated coach, paginated.
 * Optional studentId narrows to one student — the backend verifies that
 * student is actually assigned to this coach (NOT_FOUND if the studentId
 * doesn't exist, FORBIDDEN if it exists but isn't one of this coach's
 * students) before returning anything, surfaced through parseApiError()
 * same as every other call.
 */
export async function getCoachPerformance(
  params?: CoachPerformanceParams
): Promise<ListPerformanceResult> {
  return get<ListPerformanceResult>('/coach/performance', { params });
}

/**
 * POST /api/coach/performance
 * Records one evaluation for a student. coachId is never sent — resolved
 * server-side from the JWT. Throws (via the request layer) on 404
 * (student does not exist), 403 (student not assigned to this coach), or
 * 409 (an evaluation for this student/coach/date already exists) —
 * surfaced through parseApiError() same as every other mutation.
 */
export async function createPerformance(
  input: CreatePerformanceInput
): Promise<CreatePerformanceResult> {
  return post<CreatePerformanceResult>('/coach/performance', input);
}