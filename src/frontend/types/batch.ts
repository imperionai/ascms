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