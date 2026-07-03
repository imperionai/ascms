// src/frontend/api/fee.ts
//
// API layer for admin Fee Management. Mirrors src/frontend/api/coach.ts
// and src/frontend/api/batch.ts in shape and conventions — thin wrappers
// around the typed get/patch/post helpers in request.ts, no business
// logic here.
//
// Only wraps the three fee routes confirmed via source:
//   GET   /api/admin/fees            (src/app/api/admin/fees/route.ts)
//   POST  /api/admin/fees/generate   (src/app/api/admin/fees/generate/route.ts)
//   PATCH /api/admin/fees/[id]/waive (src/app/api/admin/fees/[id]/waive/route.ts)
//
// GET /api/admin/fees/[id] is visible in the build output but has no
// consumer in this sub-phase (5.7A has no fee detail page per approved
// scope) — deliberately not wrapped here. Add it only when a real
// consumer needs it, backed by its actual route source.

import { get, post, patch } from './request';
import type {
  FeesListResult,
  ListFeesParams,
  GenerateFeesInput,
  GenerateFeesResult,
  WaiveFeeInput,
  WaiveFeeResult,
} from '@/frontend/types/fee';

/**
 * GET /api/admin/fees
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listFees(params: ListFeesParams): Promise<FeesListResult> {
  return get<FeesListResult>('/admin/fees', { params });
}

/**
 * POST /api/admin/fees/generate
 * Throws (via the request layer) on 404 if no eligible students are
 * found for the given month/year — surfaced through parseApiError()
 * same as every other mutation.
 */
export async function generateFees(input: GenerateFeesInput): Promise<GenerateFeesResult> {
  return post<GenerateFeesResult>('/admin/fees/generate', input);
}

/**
 * PATCH /api/admin/fees/[id]/waive
 * No request body — waiveFeeSchema is `{}`, id is the only input, taken
 * from the URL. Throws on 404 if the record doesn't exist, 409 if it's
 * already PAID or already WAIVED (see waiveFeeService's two distinct
 * 409 guards).
 */
export async function waiveFee(id: number): Promise<WaiveFeeResult> {
  return patch<WaiveFeeResult>(`/admin/fees/${id}/waive`, {} satisfies WaiveFeeInput);
}