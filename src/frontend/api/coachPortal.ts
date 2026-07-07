// src/frontend/api/coachPortal.ts
//
// API layer for the Coach Portal (coach viewing their own assigned
// students). Kept separate from src/frontend/api/coach.ts, which is
// ADMIN-side Coach Management — different actor, different route group.
//
// get<T>() already unwraps the { success, message, data } envelope via
// unwrap() in request.ts, so this returns CoachStudentsResult directly.

import { get } from './request';
import type { CoachStudentsResult } from '@/frontend/types/coachPortal';

/**
 * GET /api/coach/students
 * No params — always returns the full list of active students across
 * the authenticated coach's active batches. Coach identity is resolved
 * server-side from the JWT (x-user-id header), never sent by the client.
 */
export async function getCoachStudents(): Promise<CoachStudentsResult> {
  return get<CoachStudentsResult>('/coach/students');
}