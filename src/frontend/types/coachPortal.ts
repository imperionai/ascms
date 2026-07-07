// src/frontend/types/coachPortal.ts
//
// Types for the Coach Portal (coach viewing their own assigned students),
// as distinct from src/frontend/types/coach.ts which covers ADMIN-side
// Coach Management (CRUD on Coach entities by an admin). Do not merge
// these — different actor, different API surface, different backend
// route group (/api/coach/* vs /api/admin/coaches/*).
//
// Mirrors the JSON shape returned by:
//   GET /api/coach/students  (src/app/api/coach/students/route.ts)
//   -> calls getCoachStudentsService in src/lib/coach/coach.service.ts
//
// joiningDate is a string here even though the Prisma service returns a
// raw Date — the route handler performs no explicit serialization, so
// the Date is converted to an ISO 8601 string implicitly by
// NextResponse.json's JSON.stringify. Same convention as CoachDetail in
// coach.ts.

export type CoachPortalStudentStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface CoachPortalStudentUser {
  username: string;
  status: CoachPortalStudentStatus;
}

export interface CoachPortalBatch {
  id: number;
  name: string;
}

export interface CoachPortalSport {
  id: number;
  name: string;
}

export interface CoachPortalStudent {
  id: number;
  fullName: string;
  gender: string;
  phone: string;
  joiningDate: string; // ISO date string
  user: CoachPortalStudentUser;
  batch: CoachPortalBatch;
  sport: CoachPortalSport;
}

export interface CoachStudentsResult {
  students: CoachPortalStudent[];
}