// src/frontend/api/registration.ts
//
// API layer for the public registration flow. Mirrors src/frontend/api/sport.ts
// in shape and conventions — thin wrappers around the typed get/post helpers
// in request.ts, no business logic here.

import { get, post } from './request'
import type {
  PublicSport,
  PublicBatch,
  SubmitRegistrationInput,
  SubmitRegistrationResult,
} from '@/frontend/types/registration'

/**
 * GET /api/public/sports
 * Public route (see proxy.ts PUBLIC_ROUTES). The request interceptor will
 * still attach a Bearer header if an access token happens to be present in
 * memory, but the route handler doesn't check for one either way.
 */
export async function listPublicSports(): Promise<PublicSport[]> {
  return get<PublicSport[]>('/public/sports')
}

/**
 * GET /api/public/batches?sportId=...
 * Public route. sportId is required by the route handler — returns 400
 * if missing or non-numeric (see src/app/api/public/batches/route.ts).
 */
export async function listPublicBatches(sportId: number): Promise<PublicBatch[]> {
  return get<PublicBatch[]>('/public/batches', { params: { sportId } })
}

/**
 * POST /api/registration/submit
 * Public route. Throws (via the request layer) on 404 (sport/batch not
 * found), 400 (inactive sport/batch, batch full, duplicate/missing
 * selections), or 409 (username taken) — surfaced through parseApiError()
 * same as every other mutation in the app.
 */
export async function submitRegistration(
  input: SubmitRegistrationInput,
): Promise<SubmitRegistrationResult> {
  return post<SubmitRegistrationResult>('/registration/submit', input)
}

// ─────────────────────────────────────────────────────────────────────────
// Admin Registration Approval API layer — Phase 5.9C, redesigned Phase 8.
// Mirrors src/frontend/api/sport.ts in shape and conventions.
// ─────────────────────────────────────────────────────────────────────────

import type {
  RegistrationsListResult,
  ListRegistrationsParams,
  ApproveRegistrationInput,
  ApproveRegistrationResult,
  RejectRegistrationInput,
  RejectRegistrationResult,
} from '@/frontend/types/registration'

/**
 * GET /api/admin/registrations
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listRegistrations(
  params: ListRegistrationsParams,
): Promise<RegistrationsListResult> {
  return get<RegistrationsListResult>('/admin/registrations', { params })
}

/**
 * POST /api/admin/registrations/[id]/approve
 * Admin user ID is taken from the x-user-id header, set by proxy.ts after
 * JWT verification — never sent in the body. The body itself is optional:
 * omit `input` (or its `batchSelections`) for the common case where every
 * originally-selected batch is still available. Pass `batchSelections`
 * only when retrying after a 409 whose response included
 * `unavailableBatches` — the complete resolved list, not a diff.
 * Throws (via the request layer) on 404 (not found), 400 (not pending, or
 * submitted selections don't match the originally requested sports), or
 * 409 (one or more batches still unavailable) — surfaced through
 * parseApiError() same as every other mutation.
 */
export async function approveRegistration(
  id: number,
  input?: ApproveRegistrationInput,
): Promise<ApproveRegistrationResult> {
  return post<ApproveRegistrationResult>(`/admin/registrations/${id}/approve`, input)
}

/**
 * POST /api/admin/registrations/[id]/reject
 * Throws on 404 (not found) or 400 (not pending, invalid rejectionReason).
 */
export async function rejectRegistration(
  id: number,
  input: RejectRegistrationInput,
): Promise<RejectRegistrationResult> {
  return post<RejectRegistrationResult>(`/admin/registrations/${id}/reject`, input)
}