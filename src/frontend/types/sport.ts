// src/frontend/types/sport.ts
//
// Mirrors the JSON shapes returned by the Sport Management API exactly:
//   GET   /api/admin/sports                (src/app/api/admin/sports/route.ts)
//   POST  /api/admin/sports                (src/app/api/admin/sports/route.ts)
//   PUT   /api/admin/sports/[id]           (src/app/api/admin/sports/[id]/route.ts)
//   PATCH /api/admin/sports/[id]/status    (src/app/api/admin/sports/[id]/status/route.ts)
//
// All date fields are ISO 8601 strings (ISO UTC format).
// All monetary fields are strings (route serializes Prisma.Decimal via .toString()).
// Sports has no monetary fields — see batch.ts for monthlyFee pattern.

// ── List response ─────────────────────────────────────────────────────────────

export interface SportListItem {
  id: number
  name: string
  description: string | null
  isActive: boolean
  createdAt: string // ISO 8601 UTC date string
  batchCount: number
}

export interface SportsPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface SportsListResult {
  sports: SportListItem[]
  pagination: SportsPagination
}

// ── Create response ───────────────────────────────────────────────────────────

export interface CreateSportResult {
  id: number
  name: string
}

// ── Update response ───────────────────────────────────────────────────────────

export interface UpdateSportResult {
  id: number
  name: string
  description: string | null
  isActive: boolean
  updatedAt: string // ISO 8601 UTC date string
}

// ── Status update response ────────────────────────────────────────────────────

export interface SportStatusUpdateResult {
  sportId: number
  isActive: boolean
}

// ── Input types ───────────────────────────────────────────────────────────────

/**
 * Mirrors listSportsSchema in src/lib/validators/sport.ts.
 * page, limit have defaults on the server (1, 20) — omitted here means use defaults.
 * isActive and search are optional filters.
 * isActive is coerced "true"/"false" string by axios query serialization.
 */
export interface ListSportsParams {
  page?: number
  limit?: number
  isActive?: 'true' | 'false'
  search?: string
}

/**
 * Mirrors createSportSchema in src/lib/validators/sport.ts.
 * name is required, 2–100 chars, trimmed server-side.
 * description is optional, 0–500 chars, trimmed server-side.
 */
export interface CreateSportInput {
  name: string
  description?: string | null
}

/**
 * Mirrors updateSportSchema in src/lib/validators/sport.ts.
 * Both fields optional, but at least one must be provided (checked server-side).
 * isActive is NOT updatable — managed exclusively by the status route.
 */
export interface UpdateSportInput {
  name?: string
  description?: string | null
}

/**
 * Mirrors sportStatusSchema in src/lib/validators/sport.ts.
 * isActive is a boolean toggle — true or false only.
 */
export interface SportStatusUpdateInput {
  isActive: boolean
}