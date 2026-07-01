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

import { get } from './request';
import type { BatchOptionsResult } from '@/frontend/types/batch';

const TRANSFER_DROPDOWN_LIMIT = 100;

export async function listBatchOptions(): Promise<BatchOptionsResult> {
  return get<BatchOptionsResult>('/admin/batches', {
    params: { limit: TRANSFER_DROPDOWN_LIMIT },
  });
}