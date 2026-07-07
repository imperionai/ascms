// src/frontend/types/registration.ts
//
// Types for the public registration flow: submitting a new registration
// request, and the minimal sport/batch shapes returned by the new public
// endpoints (src/app/api/public/sports, src/app/api/public/batches).
// Distinct from BatchOption/BatchListItem in batch.ts — those are
// admin-facing shapes with different fields (isActive, coach, etc.) that
// don't apply to the public form.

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

export interface SubmitRegistrationInput {
  fullName: string;
  gender: Gender;
  phone: string;
  username: string;
  sportId: number;
  batchId: number;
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
// Admin Registration Approval — Phase 5.9C.
//
// Mirrors listRegistrationsService's Prisma select exactly (id, username,
// fullName, gender, phone, status, rejectionReason, createdAt, sport.name,
// batch.name). Deliberately narrow — sportId/batchId, address, and
// guardian fields are NOT selected by that query, so they're not in this
// type either.
// ─────────────────────────────────────────────────────────────────────────

export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface RegistrationListItemSport {
  name: string;
}

export interface RegistrationListItemBatch {
  name: string;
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
  sport: RegistrationListItemSport;
  batch: RegistrationListItemBatch;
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
}

// -- Approve ----------------------------------------------------------------

export interface ApproveRegistrationResult {
  registrationRequestId: number;
  userId: number;
  studentId: number;
  username: string;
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