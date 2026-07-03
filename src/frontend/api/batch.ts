// src/frontend/api/batch.ts
//
// Minimal API layer scoped ONLY to populating the Transfer Batch dropdown
// in Student Management. Not a full Batch Management API layer — that
// arrives in Phase 5.4. Fetches a generous page and filters client-side
// (see useBatchOptions) rather than relying on the isActive query param,
// since listBatchesSchema's exact coercion behavior for that param hasn't
// been reviewed and guessing it wrong risks silently requesting the wrong
// batches (z.coerce.boolean() on query strings is a known footgun —
// any non-empty string, including "false", coerces to true).

import { get, post, put, patch } from './request';
import type { BatchOptionsResult } from '@/frontend/types/batch';

const TRANSFER_DROPDOWN_LIMIT = 100;

export async function listBatchOptions(): Promise<BatchOptionsResult> {
  return get<BatchOptionsResult>('/admin/batches', {
    params: { limit: TRANSFER_DROPDOWN_LIMIT },
  });
}

// ─────────────────────────────────────────────────────────────────────────
// Full Batch Management API layer — Phase 5.6.
//
// Mirrors src/frontend/api/coach.ts and src/frontend/api/sport.ts in shape
// and conventions — thin wrappers around the typed get/post/put/patch
// helpers in request.ts, no business logic here.
// ─────────────────────────────────────────────────────────────────────────

import type {
  BatchesListResult,
  BatchDetail,
  BatchUpdateResult,
  ListBatchesParams,
  CreateBatchInput,
  CreateBatchResult,
  UpdateBatchInput,
  BatchStatusUpdateInput,
  BatchStatusUpdateResult,
} from '@/frontend/types/batch';

/**
 * GET /api/admin/batches
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listBatches(params: ListBatchesParams): Promise<BatchesListResult> {
  return get<BatchesListResult>('/admin/batches', { params });
}

/**
 * GET /api/admin/batches/[id]
 */
export async function getBatch(id: number): Promise<BatchDetail> {
  return get<BatchDetail>(`/admin/batches/${id}`);
}

/**
 * POST /api/admin/batches
 * Throws (via the request layer) on 400 if the sport is inactive, or 404
 * if the sport/coach does not exist — surfaced through parseApiError()
 * same as every other mutation.
 */
export async function createBatch(input: CreateBatchInput): Promise<CreateBatchResult> {
  return post<CreateBatchResult>('/admin/batches', input);
}

/**
 * PUT /api/admin/batches/[id]
 * Only name, coachId, schedule, maxCapacity, monthlyFee are accepted —
 * sportId is locked at creation, currentCount and isActive are read-only
 * here (see updateBatchSchema).
 */
export async function updateBatch(id: number, input: UpdateBatchInput): Promise<BatchUpdateResult> {
  return put<BatchUpdateResult>(`/admin/batches/${id}`, input);
}

/**
 * PATCH /api/admin/batches/[id]/status
 * Activate/deactivate only — does NOT cascade to StudentBatch,
 * currentCount, or RegistrationRequests (see updateBatchStatusService).
 */
export async function updateBatchStatus(
  id: number,
  input: BatchStatusUpdateInput,
): Promise<BatchStatusUpdateResult> {
  return patch<BatchStatusUpdateResult>(`/admin/batches/${id}/status`, input);
}