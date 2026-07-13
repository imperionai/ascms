// src/frontend/types/registration.ts
//
// Types for the public registration flow: submitting a new registration
// request, and the minimal sport/batch shapes returned by the new public
// endpoints (src/app/api/public/sports, src/app/api/public/batches).
// Distinct from BatchOption/BatchListItem in batch.ts — those are
// admin-facing shapes with different fields (isActive, coach, etc.) that
// don't apply to the public form.
//
// Phase 8.1: a registration now selects one or more sports, each with
// exactly one batch (SportBatchSelection[]), instead of a singular
// sportId/batchId. Mirrors RegistrationBatchSelection in schema.prisma.
// Phase 8 refinement: approval supports a replacement-batch retry flow —
// see ApproveRegistrationInput / UnavailableBatchInfo below.

export type Gender = 'MALE' | 'FEMALE';

// -- Public sport/batch lookups (for registration form dropdowns) --------

export interface PublicSport {
  id: number;
  name: string;
}

export interface PublicBatch {
  id: number;
  name: string;
  schedule: string;
  monthlyFee: string; // Prisma.Decimal serialized via .toString() in the route handler
  maxCapacity: number;
  currentCount: number;
}

// -- Submit registration ---------------------------------------------------
// Mirrors registrationRequestSchema in src/lib/validators/registration.ts.
// address/guardianName/guardianPhone are optional().nullable() on the
// schema (nullable column, backend coalesces undefined -> null on write),
// but nothing in the project sends an explicit null from a form — the
// frontend simply omits the key when the field is left blank.

export interface SportBatchSelection {
  sportId: number;
  batchId: number;
}

export interface SubmitRegistrationInput {
  fullName: string;
  gender: Gender;
  phone: string;
  username: string;
  sportBatches: SportBatchSelection[];
  password: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
}

export interface SubmitRegistrationResult {
  id: number;
  username: string;
}

// ─────────────────────────────────────────────────────────────────────────
// Admin Registration Approval — Phase 5.9C, redesigned in Phase 8.
//
// Mirrors listRegistrationsService's Prisma select exactly (id, username,
// fullName, gender, phone, status, rejectionReason, createdAt,
// selectedBatches[].batch.{name, sport.name}). Deliberately narrow —
// address and guardian fields are NOT selected by that query, so they're
// not in this type either.
// ─────────────────────────────────────────────────────────────────────────

export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface RegistrationListItemSelectedBatch {
  batch: {
    id: number;
    name: string;
    sport: { id: number; name: string };
  };
}

export interface RegistrationListItem {
  id: number;
  username: string;
  fullName: string;
  gender: Gender;
  phone: string;
  status: RegistrationStatus;
  rejectionReason: string | null; // Prisma: rejectionReason String? (nullable)
  createdAt: string; // ISO date string
  selectedBatches: RegistrationListItemSelectedBatch[];
}

export interface RegistrationsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RegistrationsListResult {
  registrations: RegistrationListItem[];
  pagination: RegistrationsPagination;
}

/**
 * Mirrors listRegistrationsSchema in src/lib/validators/registration.ts.
 */
export interface ListRegistrationsParams {
  page?: number;
  limit?: number;
  status?: RegistrationStatus;
  search?: string;
  sportId?: number;
  batchId?: number;
}

// -- Approve ----------------------------------------------------------------
// Phase 8 refinement: approve now optionally accepts the admin's complete
// resolved batchSelections list, sent only when retrying after one or more
// originally-selected batches became unavailable. See
// approveRegistrationSchema in src/lib/validators/registration.ts and
// BatchUnavailableError in registration.service.ts.

export interface BatchSelectionInput {
  sportId: number;
  batchId: number;
}

export interface ApproveRegistrationInput {
  batchSelections?: BatchSelectionInput[];
}

export interface ApproveRegistrationResult {
  registrationRequestId: number;
  userId: number;
  studentId: number;
  username: string;
  feeRecordsCreated: number;
}

/**
 * Returned in the 409 response's `data` field when one or more originally
 * selected batches fail revalidation at approval time. The frontend uses
 * this to highlight only the affected rows and render a replacement batch
 * selector for each, per sport.
 */
export interface UnavailableBatchInfo {
  sportId: number;
  sportName: string;
  batchId: number;
  batchName: string;
  reason: string;
}

// -- Reject -------------------------------------------------------------
// Mirrors rejectRegistrationSchema in src/lib/validators/registration.ts
// (rejectionReason: min 5, max 500 characters).

export interface RejectRegistrationInput {
  rejectionReason: string;
}

export interface RejectRegistrationResult {
  registrationRequestId: number;
}