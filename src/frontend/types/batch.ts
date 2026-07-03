// src/frontend/types/batch.ts
//
// Minimal batch shape for the Transfer Batch dropdown only — NOT a full
// Batch Management type layer (that arrives in Phase 5.4). Deliberately
// narrow: only the fields the dropdown needs to display and to
// client-side filter candidates. Mirrors a subset of GET /api/admin/batches
// (src/app/api/admin/batches/route.ts) — monthlyFee, schedule, coach,
// createdAt are intentionally omitted since the dropdown doesn't use them.

export interface BatchOptionSport {
  id: number;
  name: string;
  isActive: boolean;
}

export interface BatchOption {
  id: number;
  name: string;
  isActive: boolean;
  currentCount: number;
  maxCapacity: number;
  sport: BatchOptionSport;
}

export interface BatchOptionsResult {
  batches: BatchOption[];
}

// ─────────────────────────────────────────────────────────────────────────
// Full Batch Management type layer — Phase 5.6.
//
// Mirrors the JSON shapes returned by the Batch Management API exactly:
//   GET   /api/admin/batches                (src/app/api/admin/batches/route.ts)
//   POST  /api/admin/batches                (src/app/api/admin/batches/route.ts)
//   GET   /api/admin/batches/[id]           (src/app/api/admin/batches/[id]/route.ts)
//   PUT   /api/admin/batches/[id]           (src/app/api/admin/batches/[id]/route.ts)
//   PATCH /api/admin/batches/[id]/status    (src/app/api/admin/batches/[id]/status/route.ts)
//
// monthlyFee is a string — the route handler serializes Prisma.Decimal via
// .toString(), same convention as coach.ts's batch entries. Every other
// field matches the backend's JSON type directly.
//
// List and detail responses nest different sport/coach shapes (list omits
// sport.isActive and coach.phone — see batch.service.ts's BatchSummary vs
// BatchDetail), so they are modeled as distinct interfaces rather than one
// shared shape with optional fields.
// ─────────────────────────────────────────────────────────────────────────

// -- List response --------------------------------------------------------

export interface BatchListItemSport {
  id: number;
  name: string;
}

export interface BatchListItemCoach {
  id: number;
  fullName: string;
}

export interface BatchListItem {
  id: number;
  name: string;
  schedule: string;
  maxCapacity: number;
  currentCount: number;
  monthlyFee: string;
  isActive: boolean;
  createdAt: string; // ISO date string
  sport: BatchListItemSport;
  coach: BatchListItemCoach;
}

export interface BatchesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BatchesListResult {
  batches: BatchListItem[];
  pagination: BatchesPagination;
}

// -- Detail response --------------------------------------------------------

export interface BatchDetailSport {
  id: number;
  name: string;
  isActive: boolean;
}

export interface BatchDetailCoach {
  id: number;
  fullName: string;
  phone: string;
}

export interface BatchEnrolledStudentUser {
  username: string;
  status: string;
}

export interface BatchEnrolledStudent {
  id: number;
  fullName: string;
  phone: string;
  joiningDate: string; // ISO date string
  user: BatchEnrolledStudentUser;
}

export interface BatchDetail {
  id: number;
  name: string;
  schedule: string;
  maxCapacity: number;
  currentCount: number;
  monthlyFee: string;
  isActive: boolean;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  sport: BatchDetailSport;
  coach: BatchDetailCoach;
  enrolledStudents: BatchEnrolledStudent[];
}

/**
 * PUT /api/admin/batches/[id] returns the exact same shape as GET — same
 * convention as coach.ts's CoachUpdateResult.
 */
export type BatchUpdateResult = BatchDetail;

// -- Create ------------------------------------------------------------

export interface CreateBatchResult {
  id: number;
  name: string;
}

/**
 * Mirrors createBatchSchema in src/lib/validators/batch.ts. All fields
 * required. currentCount is never accepted — set by Prisma default(0).
 */
export interface CreateBatchInput {
  name: string;
  sportId: number;
  coachId: number;
  schedule: string;
  maxCapacity: number;
  monthlyFee: number;
}

// -- Update ------------------------------------------------------------
// sportId, currentCount, isActive are never updatable through this input —
// sportId is locked at creation, currentCount is owned by registration/
// transfer flows, isActive is managed exclusively by the status route.

export interface UpdateBatchInput {
  name?: string;
  coachId?: number;
  schedule?: string;
  maxCapacity?: number;
  monthlyFee?: number;
}

// -- Status ------------------------------------------------------------
// Batch.isActive is a plain boolean flag — unlike CoachStatusUpdateInput,
// there is no ACTIVE/INACTIVE string enum here.

export interface BatchStatusUpdateInput {
  isActive: boolean;
}

export interface BatchStatusUpdateResult {
  batchId: number;
  isActive: boolean;
}

// -- List params ------------------------------------------------------
// Mirrors listBatchesSchema in src/lib/validators/batch.ts. isActive typed
// as the 'true' | 'false' string literal union, same convention as
// ListSportsParams in src/frontend/types/sport.ts.

export interface ListBatchesParams {
  page?: number;
  limit?: number;
  isActive?: 'true' | 'false';
  sportId?: number;
  search?: string;
}