// src/frontend/api/sport.ts
//
// API layer for admin Sport Management. Mirrors src/frontend/api/coach.ts
// in shape and conventions — thin wrappers around the typed get/post/put/
// patch helpers in request.ts, no business logic here.

import { get, post, put, patch } from './request'
import type {
  SportsListResult,
  CreateSportInput,
  CreateSportResult,
  UpdateSportInput,
  UpdateSportResult,
  SportStatusUpdateInput,
  SportStatusUpdateResult,
  ListSportsParams,
} from '@/frontend/types/sport'

/**
 * GET /api/admin/sports
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listSports(params: ListSportsParams): Promise<SportsListResult> {
  return get<SportsListResult>('/admin/sports', { params })
}

/**
 * POST /api/admin/sports
 * Throws (via the request layer) on 409 if the sport name is already taken —
 * surfaced through parseApiError() same as every other mutation.
 */
export async function createSport(input: CreateSportInput): Promise<CreateSportResult> {
  return post<CreateSportResult>('/admin/sports', input)
}

/**
 * PUT /api/admin/sports/[id]
 * Only name and description are accepted — isActive is locked and managed
 * exclusively by the status route (see updateSportStatusSchema).
 */
export async function updateSport(
  id: number,
  input: UpdateSportInput,
): Promise<UpdateSportResult> {
  return put<UpdateSportResult>(`/admin/sports/${id}`, input)
}

/**
 * PATCH /api/admin/sports/[id]/status
 * Activate/deactivate only — does NOT cascade to Batch or RegistrationRequest
 * (see updateSportStatusService).
 */
export async function updateSportStatus(
  id: number,
  input: SportStatusUpdateInput,
): Promise<SportStatusUpdateResult> {
  return patch<SportStatusUpdateResult>(`/admin/sports/${id}/status`, input)
}