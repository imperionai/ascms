// src/frontend/api/receipt.ts
//
// API layer for admin Receipt Management. Mirrors src/frontend/api/fee.ts
// and payment.ts in shape and conventions — a thin wrapper around the
// typed get helper in request.ts, no business logic here.
//
// Only wraps the one receipt route confirmed in scope:
//   GET /api/admin/receipts (src/app/api/admin/receipts/route.ts)
//
// Deliberately excluded, per confirmed 5.7C scope:
//   - GET /api/admin/receipts/[id] — admin receipt detail, out of scope
//     (5.7C has no detail page).
//   - GET /api/receipts/[id] — not evaluated in this phase.
//   - GET /api/student/receipts/[id] — student-facing, Phase 6.2.
// No PDF or WhatsApp APIs — those are Phase 7.1 integrations; the
// placeholder Download/Share buttons (Batch 5) will not call any API
// wrapped here.

import { get, post } from './request';
import type { ReceiptsListResult, ListReceiptsParams, ResendWhatsAppResult } from '@/frontend/types/receipt';

/**
 * GET /api/admin/receipts
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listReceipts(params: ListReceiptsParams): Promise<ReceiptsListResult> {
  return get<ReceiptsListResult>('/admin/receipts', { params });
}

/**
 * POST /api/admin/receipts/[id]/whatsapp
 * Manually resends an already-generated PDF receipt via WhatsApp.
 * Takes no request body -- receiptId is the only input, via the URL.
 */
export async function resendReceiptWhatsApp(receiptId: number): Promise<ResendWhatsAppResult> {
  return post<ResendWhatsAppResult>(`/admin/receipts/${receiptId}/whatsapp`);
}
