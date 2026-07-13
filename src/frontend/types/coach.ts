// src/frontend/types/coach.ts
//
// Mirrors the JSON shapes returned by the Coach Management API exactly:
//   GET   /api/admin/coaches                (src/app/api/admin/coaches/route.ts)
//   POST  /api/admin/coaches                (src/app/api/admin/coaches/route.ts)
//   GET   /api/admin/coaches/[id]           (src/app/api/admin/coaches/[id]/route.ts)
//   PUT   /api/admin/coaches/[id]           (src/app/api/admin/coaches/[id]/route.ts)
//   PATCH /api/admin/coaches/[id]/status    (src/app/api/admin/coaches/[id]/status/route.ts)
//   PATCH /api/admin/coaches/[id]/password  (src/app/api/admin/coaches/[id]/password/route.ts)
//
// monthlyFee is a string — the route handler serializes Prisma.Decimal via
// .toString(), same caveat as dashboard.ts. Every other field matches the
// backend's JSON type directly, same as student.ts.

export type CoachStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface CoachUser {
  id: number;
  username: string;
  status: CoachStatus;
}

export interface CoachSport {
  id: number;
  name: string;
}

// -- List response --------------------------------------------------------

export interface CoachListItem {
  id: number;
  fullName: string;
  phone: string;
  specialization: string | null;
  joiningDate: string; // ISO date string
  user: CoachUser;
  activeBatchCount: number;
}

export interface CoachesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CoachesListResult {
  coaches: CoachListItem[];
  pagination: CoachesPagination;
}

// -- Detail response --------------------------------------------------------
// Note: batch entries here do NOT include createdAt — the GET/PUT route
// handlers deliberately omit it from the batches[] mapping even though
// coach.service.ts selects it. Don't add it here without checking the
// route handler first.

export interface CoachDetailBatch {
  id: number;
  name: string;
  schedule: string;
  monthlyFee: string;
  isActive: boolean;
  sport: CoachSport;
}

export interface CoachDetail {
  id: number;
  fullName: string;
  phone: string;
  specialization: string | null;
  joiningDate: string; // ISO date string
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  user: CoachUser;
  batches: CoachDetailBatch[];
}

/**
 * PUT /api/admin/coaches/[id] returns the exact same shape as GET — unlike
 * student.ts's StudentUpdateResult, no Omit is needed here since the route
 * handler includes batches in both responses.
 */
export type CoachUpdateResult = CoachDetail;

// -- Create ------------------------------------------------------------

export interface CreateCoachResult {
  id: number;
  userId: number;
  username: string;
}

/**
 * Mirrors createCoachSchema in src/lib/validators/coach.ts. username is
 * lowercased/trimmed server-side by the schema's .transform() — sent as
 * typed here, same as loginApi's client-side pre-lowercasing convention.
 */
export interface CreateCoachInput {
  fullName: string;
  phone: string;
  password: string;
  username: string;
  specialization?: string | null;
}

// -- Update ------------------------------------------------------------
// username, userId, joiningDate are never updatable — locked at creation
// per updateCoachSchema.

export interface UpdateCoachInput {
  fullName?: string;
  phone?: string;
  specialization?: string | null;
}

// -- Status ------------------------------------------------------------
// SUSPENDED intentionally excluded — coachStatusSchema only accepts
// ACTIVE or INACTIVE as a target, same convention as student status.

export interface CoachStatusUpdateInput {
  status: 'ACTIVE' | 'INACTIVE';
}

export interface CoachStatusUpdateResult {
  coachId: number;
  status: 'ACTIVE' | 'INACTIVE';
}

// -- Password reset ------------------------------------------------------
// Response never includes the password, old or new — see
// resetCoachPasswordService.

export interface ResetCoachPasswordInput {
  password: string;
}

export interface ResetCoachPasswordResult {
  coachId: number;
}

// -- List params ------------------------------------------------------
// Mirrors listCoachesSchema in src/lib/validators/coach.ts.

export interface ListCoachesParams {
  page?: number;
  limit?: number;
  status?: CoachStatus;
  search?: string;
  sportId?: number;
  batchId?: number;
}